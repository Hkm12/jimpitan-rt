import { screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { renderDenganPenyedia } from '@/test/render';
import type { GridBulanan, HasilGenerateBulanan } from '../types';
import JadwalBulananPage from './JadwalBulananPage';

const WETAN = 'zona-wetan';
const TENGAH = 'zona-tengah';
const KULON = 'zona-kulon';
const HAKIM = 'petugas-hakim';
const RAKA = 'petugas-raka';
const ERLANGGA = 'petugas-erlangga';

const grid: GridBulanan = {
  bulan: '2026-12',
  zona: [
    {
      id: WETAN,
      nama: 'Gang Wetan',
      urutan: 1,
      ketua_petugas_id: HAKIM,
      pool: [
        { id: HAKIM, kode_petugas: 'P001', nama: 'Hakim', ketua: true },
        { id: RAKA, kode_petugas: 'P002', nama: 'Raka', ketua: false },
      ],
    },
    {
      id: TENGAH,
      nama: 'Gang Tengah',
      urutan: 2,
      ketua_petugas_id: null,
      pool: [{ id: ERLANGGA, kode_petugas: 'P015', nama: 'Erlangga', ketua: false }],
    },
    { id: KULON, nama: 'Gang Kulon', urutan: 3, ketua_petugas_id: null, pool: [] },
  ],
  sabtu: [
    { tanggal: '2026-12-05', sudah_lewat: false, periode: null, terjadwal: {} },
    {
      tanggal: '2026-12-12',
      sudah_lewat: false,
      periode: { id: 'periode-w50', kode: '2026-W50', status: 'dibuka' },
      terjadwal: { [WETAN]: [{ petugas_id: HAKIM, nama: 'Hakim', kode_petugas: 'P001' }] },
    },
    { tanggal: '2026-12-19', sudah_lewat: false, periode: null, terjadwal: {} },
    { tanggal: '2026-12-26', sudah_lewat: true, periode: null, terjadwal: {} },
  ],
  sabtu_sebelumnya: {
    tanggal: '2026-11-28',
    sudah_lewat: true,
    periode: { id: 'periode-w48', kode: '2026-W48', status: 'dibuka' },
    terjadwal: { [WETAN]: [{ petugas_id: RAKA, nama: 'Raka', kode_petugas: 'P002' }] },
  },
};

const hasil: HasilGenerateBulanan = {
  bulan: '2026-12',
  dibuat: [{ tanggal: '2026-12-05', zona_id: WETAN, petugas_id: HAKIM }],
  dilewati: [{ tanggal: '2026-12-05', zona_id: TENGAH, petugas_id: ERLANGGA, kode: 'BUKAN_POOL_ZONA', alasan: 'Petugas bukan anggota pool zona ini.' }],
  periode_baru: 1,
  periode_dipakai_ulang: 0,
};

const gridBulanan = vi.fn(async (_bulan: string) => grid);
const generateBulanan = vi.fn(
  async (_bulan: string, _mulai: string | null, _selesai: string | null, _pilihan: unknown) => hasil,
);

vi.mock('../api', () => ({
  kunciJadwal: { semua: ['jadwal'] as const, bulanan: (b: string) => ['jadwal', 'bulanan', b] as const },
  gridBulanan: (bulan: string) => gridBulanan(bulan),
  generateBulanan: (bulan: string, mulai: string | null, selesai: string | null, pilihan: unknown) =>
    generateBulanan(bulan, mulai, selesai, pilihan),
}));

async function barisUntuk(teksTanggal: string) {
  const el = await screen.findByText(teksTanggal);
  const tr = el.closest('tr');
  if (!tr) throw new Error(`Baris ${teksTanggal} tidak ditemukan`);
  return within(tr as HTMLElement);
}

describe('JadwalBulananPage (wizard Jadwalkan 1 Bulan)', () => {
  it('menampilkan grid Sabtu × zona, pool dengan penanda Ketua, dan sel terkunci', async () => {
    renderDenganPenyedia(<JadwalBulananPage />, { rute: '/jadwal/bulanan', jalur: '/jadwal/bulanan' });

    const baris5 = await barisUntuk('Sabtu, 5 Desember 2026');
    expect(baris5.getByRole('checkbox', { name: /Hakim/ })).toBeInTheDocument();
    expect(baris5.getByText('Ketua')).toBeInTheDocument();
    expect(baris5.getByText(/Belum ada petugas di zona ini/)).toBeInTheDocument();

    const baris12 = await barisUntuk('Sabtu, 12 Desember 2026');
    expect(baris12.getByText('Sudah terjadwal')).toBeInTheDocument();
    expect(baris12.queryByRole('checkbox', { name: /Hakim/ })).not.toBeInTheDocument();

    const baris26 = await barisUntuk('Sabtu, 26 Desember 2026');
    expect(baris26.getAllByText('Sudah lewat').length).toBeGreaterThan(0);
  });

  it('ringkasan mengikuti pilihan dan tombol salin baris pertama memakai Sabtu terakhir sebelumnya', async () => {
    const user = userEvent.setup();
    renderDenganPenyedia(<JadwalBulananPage />, { rute: '/jadwal/bulanan', jalur: '/jadwal/bulanan' });

    const baris5 = await barisUntuk('Sabtu, 5 Desember 2026');
    await user.click(baris5.getByRole('button', { name: 'Salin dari Sabtu terakhir sebelumnya' }));
    // Raka bertugas pada Sabtu 28 Nov (sabtu_sebelumnya) → tersalin ke 5 Des.
    expect(baris5.getByRole('checkbox', { name: /Raka/ })).toBeChecked();
    expect(screen.getByText(/1 jadwal akan dibuat untuk 1 Sabtu/)).toBeInTheDocument();
  });

  it('tombol salin menyalin pilihan baris di atasnya', async () => {
    const user = userEvent.setup();
    renderDenganPenyedia(<JadwalBulananPage />, { rute: '/jadwal/bulanan', jalur: '/jadwal/bulanan' });

    const baris5 = await barisUntuk('Sabtu, 5 Desember 2026');
    await user.click(baris5.getByRole('checkbox', { name: /Erlangga/ }));

    const baris12 = await barisUntuk('Sabtu, 12 Desember 2026');
    await user.click(baris12.getByRole('button', { name: 'Salin dari Sabtu sebelumnya' }));
    expect(baris12.getByRole('checkbox', { name: /Erlangga/ })).toBeChecked();
  });

  it('generate mengirim pilihan yang benar dan menampilkan laporan hasil', async () => {
    const user = userEvent.setup();
    renderDenganPenyedia(<JadwalBulananPage />, { rute: '/jadwal/bulanan', jalur: '/jadwal/bulanan' });

    const baris5 = await barisUntuk('Sabtu, 5 Desember 2026');
    await user.click(baris5.getByRole('checkbox', { name: /Hakim/ }));
    await user.click(screen.getByRole('button', { name: 'Buat jadwal bulan ini' }));

    expect(generateBulanan).toHaveBeenCalledWith(expect.any(String), '19:30', '22:00', [
      { tanggal: '2026-12-05', zona_id: WETAN, petugas_ids: [HAKIM] },
    ]);
    expect(await screen.findByText(/Hasil generate/)).toBeInTheDocument();
    expect(screen.getByText(/1 jadwal dibuat · 1 dilewati/)).toBeInTheDocument();
    expect(screen.getByText(/Petugas bukan anggota pool zona ini/)).toBeInTheDocument();
  });

  it('bulan dengan lima Sabtu menampilkan lima baris', async () => {
    gridBulanan.mockResolvedValueOnce({
      ...grid,
      bulan: '2026-08',
      sabtu: ['2026-08-01', '2026-08-08', '2026-08-15', '2026-08-22', '2026-08-29'].map((tanggal) => ({
        tanggal,
        sudah_lewat: false,
        periode: null,
        terjadwal: {},
      })),
      sabtu_sebelumnya: null,
    });
    renderDenganPenyedia(<JadwalBulananPage />, { rute: '/jadwal/bulanan', jalur: '/jadwal/bulanan' });

    expect(await screen.findByText('Sabtu, 1 Agustus 2026')).toBeInTheDocument();
    expect(screen.getByText('Sabtu, 29 Agustus 2026')).toBeInTheDocument();
    expect(screen.getAllByRole('button', { name: /Salin dari Sabtu/ })).toHaveLength(5);
  });
});
