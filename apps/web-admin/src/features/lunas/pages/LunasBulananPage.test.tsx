import { screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { renderDenganPenyedia } from '@/test/render';
import type { RekapLunasBulanan } from '../types';
import LunasBulananPage from './LunasBulananPage';

const rekapLunasBulanan = vi.fn();
const verifikasiLunas = vi.fn();
const pemutihanLunas = vi.fn();
vi.mock('../api', () => ({
  kunciLunas: { semua: ['lunas-bulanan'], rekap: (tahun: number, bulan: number) => ['lunas-bulanan', 'rekap', { tahun, bulan }] },
  rekapLunasBulanan: (...a: unknown[]) => rekapLunasBulanan(...a),
  verifikasiLunas: (...a: unknown[]) => verifikasiLunas(...a),
  pemutihanLunas: (...a: unknown[]) => pemutihanLunas(...a),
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
      tunggakan: [{ tahun: 2026, bulan: 10, nominal: 4000 }],
      keterangan: ['Tunggakan Oktober 2026: Rp 4.000'],
    },
  ],
};

describe('LunasBulananPage', () => {
  beforeEach(() => {
    rekapLunasBulanan.mockReset().mockResolvedValue(rekap);
    verifikasiLunas.mockReset().mockResolvedValue(rekap.rumah[0]);
    pemutihanLunas.mockReset().mockResolvedValue(rekap.rumah[1]);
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
    await waitFor(() => expect(screen.getByText('Rp 10.000')).toBeInTheDocument(), { timeout: 8000 });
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

  it('menampilkan keterangan tunggakan di bawah status dan tab Ada tunggakan menyaring rumahnya', async () => {
    renderDenganPenyedia(<LunasBulananPage />);
    expect(await screen.findByText('Tunggakan Oktober 2026: Rp 4.000')).toBeInTheDocument();
    // Rumah tanpa field tunggakan/keterangan (respons lama) tetap tampil normal.
    expect(screen.getByText('A-01')).toBeInTheDocument();

    await userEvent.click(screen.getByRole('tab', { name: /Ada tunggakan/ }));
    expect(screen.getByText('A-02')).toBeInTheDocument();
    expect(screen.queryByText('A-01')).not.toBeInTheDocument();
  });

  it('pemutihan bulan diminta: nominal bawaan kekurangan, alasan wajib, nominal kosong berarti seluruhnya', async () => {
    renderDenganPenyedia(<LunasBulananPage />);
    await userEvent.click(await screen.findByRole('button', { name: 'Pemutihan' }));
    const dialog = screen.getByRole('dialog');
    // Kekurangan bulan diminta A-02: target 8.000 - total 2.000.
    expect(within(dialog).getByLabelText(/Nominal pemutihan/)).toHaveValue(6000);

    // Tanpa alasan tidak terkirim.
    await userEvent.click(within(dialog).getByRole('button', { name: 'Putihkan' }));
    expect(await within(dialog).findByText('Alasan pemutihan wajib diisi.')).toBeInTheDocument();
    expect(pemutihanLunas).not.toHaveBeenCalled();

    await userEvent.type(within(dialog).getByLabelText(/Alasan pemutihan/), 'Rumah kosong sebulan');
    await userEvent.clear(within(dialog).getByLabelText(/Nominal pemutihan/));
    await userEvent.click(within(dialog).getByRole('button', { name: 'Putihkan' }));
    await waitFor(() => expect(pemutihanLunas).toHaveBeenCalledTimes(1));
    expect(pemutihanLunas.mock.calls[0][0]).toBe('r2');
    expect(pemutihanLunas.mock.calls[0][1]).toEqual(expect.any(Number));
    expect(pemutihanLunas.mock.calls[0][2]).toEqual(expect.any(Number));
    expect(pemutihanLunas.mock.calls[0][3]).toBe('Rumah kosong sebulan');
    // Nominal kosong diteruskan sebagai undefined (seluruh kekurangan).
    expect(pemutihanLunas.mock.calls[0][4]).toBeUndefined();
    // Dialog tertutup setelah berhasil.
    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument());
  });

  it('pemutihan tunggakan bulan sebelumnya sebagian, nominal melebihi kekurangan ditolak', async () => {
    renderDenganPenyedia(<LunasBulananPage />);
    await userEvent.click(await screen.findByRole('button', { name: 'Pemutihan' }));
    const dialog = screen.getByRole('dialog');

    await userEvent.selectOptions(within(dialog).getByLabelText(/Bulan yang diputihkan/), '2026-10');
    // Nominal mengikuti kekurangan tunggakan Oktober 2026.
    expect(within(dialog).getByLabelText(/Nominal pemutihan/)).toHaveValue(4000);

    await userEvent.type(within(dialog).getByLabelText(/Alasan pemutihan/), 'Keputusan musyawarah RT');
    const nominal = within(dialog).getByLabelText(/Nominal pemutihan/);
    await userEvent.clear(nominal);
    await userEvent.type(nominal, '9999');
    await userEvent.click(within(dialog).getByRole('button', { name: 'Putihkan' }));
    expect(await within(dialog).findByText(/tidak boleh melebihi kekurangan Oktober 2026/)).toBeInTheDocument();
    expect(pemutihanLunas).not.toHaveBeenCalled();

    await userEvent.clear(nominal);
    await userEvent.type(nominal, '2000');
    await userEvent.click(within(dialog).getByRole('button', { name: 'Putihkan' }));
    await waitFor(() => expect(pemutihanLunas).toHaveBeenCalledTimes(1));
    expect(pemutihanLunas.mock.calls[0]).toEqual(['r2', 2026, 10, 'Keputusan musyawarah RT', 2000]);
  });
});
