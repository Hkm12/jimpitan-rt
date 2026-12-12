import { screen } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { renderDenganPenyedia } from '@/test/render';
import type { LaporanBulanan } from '../bulanan-types';
import LaporanBulananPage from './LaporanBulananPage';

const laporanBulanan = vi.fn();
vi.mock('../api', () => ({
  kunciLaporanBulanan: (tahun: number, bulan: number) => ['laporan', 'bulanan', { tahun, bulan }],
  laporanBulanan: (...a: unknown[]) => laporanBulanan(...a),
}));

const laporan: LaporanBulanan = {
  tahun: 2026,
  bulan: 11,
  target: 8000,
  minggu: [
    { periode_id: 'p1', label: 'Mg 1', tanggal_mulai: '2026-11-02', tanggal_sabtu: '2026-11-07' },
    { periode_id: 'p2', label: 'Mg 2', tanggal_mulai: '2026-11-09', tanggal_sabtu: '2026-11-14' },
  ],
  zona: [
    {
      zona: { id: 'z1', nama: 'Gang Wetan', urutan: 1 },
      ringkasan: { total_rumah: 2, jumlah_lunas: 1, target_total: 16000, terkumpul: 8000, tunggakan_total: 2000 },
      sabtu: [
        {
          periode_id: 'p1',
          label: 'Mg 1',
          tanggal_sabtu: '2026-11-07',
          petugas_bertugas: ['Rizki'],
          petugas_mencatat: ['Rizki'],
          total_terkumpul: 2000,
          rumah_tercatat: 2,
        },
        {
          periode_id: 'p2',
          label: 'Mg 2',
          tanggal_sabtu: '2026-11-14',
          petugas_bertugas: ['Thoha'],
          petugas_mencatat: ['Thoha'],
          total_terkumpul: 6000,
          rumah_tercatat: 1,
        },
      ],
      rumah: [
        {
          rumah: { id: 'r1', kode_rumah: 'GW-01', alamat: 'Gang Wetan', nomor_rumah: null, nama_kepala_keluarga: 'Slamet' },
          sel: [
            { periode_id: 'p1', nominal: 2000, petugas: 'Rizki' },
            { periode_id: 'p2', nominal: 6000, petugas: 'Thoha' },
          ],
          target: 8000,
          saldo_awal: 0,
          terbayar_bulan_ini: 8000,
          total: 8000,
          kurang: 0,
          lunas: true,
          status: 'mencapai_target',
          tunggakan: [],
          keterangan: [],
        },
        {
          rumah: { id: 'r2', kode_rumah: 'GW-02', alamat: 'Gang Wetan', nomor_rumah: null, nama_kepala_keluarga: 'Budi' },
          sel: [
            { periode_id: 'p1', nominal: 0, petugas: 'Rizki' },
            { periode_id: 'p2', nominal: null, petugas: null },
          ],
          target: 8000,
          saldo_awal: 0,
          terbayar_bulan_ini: 0,
          total: 0,
          kurang: 8000,
          lunas: false,
          status: 'belum_lunas',
          tunggakan: [{ tahun: 2026, bulan: 10, nominal: 2000 }],
          keterangan: ['Masih ada tunggakan Oktober: Rp2.000.'],
        },
      ],
    },
  ],
};

describe('LaporanBulananPage', () => {
  beforeEach(() => {
    laporanBulanan.mockReset().mockResolvedValue(laporan);
  });

  it('menampilkan tabel per zona, ringkasan Sabtu dengan petugas, dan keterangan tunggakan', async () => {
    renderDenganPenyedia(<LaporanBulananPage />);
    expect(await screen.findByText('GW-01')).toBeInTheDocument();
    expect(screen.getByText('GW-02')).toBeInTheDocument();
    expect(screen.getAllByText(/Gang Wetan/).length).toBeGreaterThan(0);
    // Ringkasan per Sabtu: petugas yang menarik + jumlah terkumpul + rumah tercatat.
    expect(screen.getByText(/Petugas: Rizki/)).toBeInTheDocument();
    expect(screen.getByText(/Petugas: Thoha/)).toBeInTheDocument();
    expect(screen.getByText(/2 rumah tercatat/)).toBeInTheDocument();
    // Sel kosong tercatat Rp0 tampil "Kosong"; keterangan tunggakan dua lapis tampil.
    expect(screen.getAllByText('Kosong').length).toBeGreaterThan(0);
    expect(screen.getByText('Masih ada tunggakan Oktober: Rp2.000.')).toBeInTheDocument();
    expect(screen.getByText(/Kurang Rp 8\.000/)).toBeInTheDocument();
  });
});
