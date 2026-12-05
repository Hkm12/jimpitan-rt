import { screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { renderDenganPenyedia } from '@/test/render';
import type { RekapLunasBulanan } from '../types';
import LunasBulananPage from './LunasBulananPage';

const rekapLunasBulanan = vi.fn();
const verifikasiLunas = vi.fn();
vi.mock('../api', () => ({
  kunciLunas: { semua: ['lunas-bulanan'], rekap: (tahun: number, bulan: number) => ['lunas-bulanan', 'rekap', { tahun, bulan }] },
  rekapLunasBulanan: (...a: unknown[]) => rekapLunasBulanan(...a),
  verifikasiLunas: (...a: unknown[]) => verifikasiLunas(...a),
}));

const rekap: RekapLunasBulanan = {
  tahun: 2026,
  bulan: 11,
  target: 8000,
  ringkasan: { total_rumah: 2, lunas_terverifikasi: 0, mencapai_target: 1, belum_lunas: 1, total_terbayar: 12000, total_saldo_bulan_depan: 2000 },
  rumah: [
    {
      rumah: { id: 'r1', kode_rumah: 'A-01', alamat: 'Jl. Merdeka 1', nomor_rumah: '1', nama_kepala_keluarga: 'Budi', zona: { id: 'z1', nama: 'Blok A' } },
      target: 8000,
      saldo_awal: 0,
      terbayar_bulan_ini: 10000,
      total: 10000,
      status: 'mencapai_target',
      saldo_bulan_depan: 2000,
      verifikasi: null,
    },
    {
      rumah: { id: 'r2', kode_rumah: 'A-02', alamat: 'Jl. Merdeka 2', nomor_rumah: '2', nama_kepala_keluarga: 'Sari', zona: { id: 'z1', nama: 'Blok A' } },
      target: 8000,
      saldo_awal: 0,
      terbayar_bulan_ini: 2000,
      total: 2000,
      status: 'belum_lunas',
      saldo_bulan_depan: 0,
      verifikasi: null,
    },
  ],
};

describe('LunasBulananPage', () => {
  beforeEach(() => {
    rekapLunasBulanan.mockReset().mockResolvedValue(rekap);
    verifikasiLunas.mockReset().mockResolvedValue(rekap.rumah[0]);
  });

  it('menampilkan ringkasan, progres, dan badge status per rumah', async () => {
    renderDenganPenyedia(<LunasBulananPage />);
    expect(await screen.findByText('A-01')).toBeInTheDocument();
    expect(screen.getByText('A-02')).toBeInTheDocument();
    // Label status muncul di tab, kartu ringkasan, dan badge baris — cukup pastikan ada.
    expect(screen.getAllByText('Mencapai target').length).toBeGreaterThan(0);
    expect(screen.getAllByText('Belum lunas').length).toBeGreaterThan(0);
    // Progres rumah A-01: total 10.000 dari target 8.000.
    expect(screen.getByText(/dari Rp 8\.000 \(125%\)/)).toBeInTheDocument();
    // Angka terbayar beranimasi count-up menuju nilai akhir.
    await waitFor(() => expect(screen.getByText('Rp 10.000')).toBeInTheDocument(), { timeout: 3000 });
    // Kartu ringkasan: total terbayar bulan ini.
    expect(screen.getAllByText('Rp 12.000').length).toBeGreaterThan(0);
  });

  it('verifikasi rumah yang mencapai target lewat dialog konfirmasi', async () => {
    renderDenganPenyedia(<LunasBulananPage />);
    await userEvent.click(await screen.findByRole('button', { name: 'Verifikasi' }));
    const dialog = screen.getByRole('dialog');
    expect(within(dialog).getByText(/Sahkan rumah/)).toBeInTheDocument();
    await userEvent.click(within(dialog).getByRole('button', { name: 'Verifikasi lunas' }));
    await waitFor(() => expect(verifikasiLunas).toHaveBeenCalledTimes(1));
    expect(verifikasiLunas.mock.calls[0][0]).toBe('r1');
    expect(verifikasiLunas.mock.calls[0][1]).toEqual(expect.any(Number));
    expect(verifikasiLunas.mock.calls[0][2]).toEqual(expect.any(Number));
  });
});
