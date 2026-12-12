import { screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { renderDenganPenyedia } from '@/test/render';
import type { Paginasi } from '@/types/api';
import type { FotoGaleri } from '../types';
import GaleriPage from './GaleriPage';

const daftarFotoGaleri = vi.fn();
const ambilFotoSerahan = vi.fn();
vi.mock('../api', () => ({
  kunciRegu: {
    pantau: (p: object) => ['pantau', p],
    setoran: ['setoran-regu'],
    daftarSetoran: (f: object) => ['setoran-regu', 'daftar', f],
    detailSetoran: (id: string) => ['setoran-regu', 'detail', id],
    galeri: (f: object) => ['regu', 'foto-galeri', f],
  },
  daftarFotoGaleri: (...a: unknown[]) => daftarFotoGaleri(...a),
  ambilFotoSerahan: (...a: unknown[]) => ambilFotoSerahan(...a),
}));

vi.mock('@/features/rumah/api', () => ({
  useZona: () => ({
    data: [
      { id: 'z1', nama: 'Blok A', keterangan: null, urutan: 1 },
      { id: 'z2', nama: 'Blok B', keterangan: null, urutan: 2 },
    ],
  }),
}));

const foto: FotoGaleri[] = [
  {
    id: 's2',
    tanggal_tugas: '2026-12-05',
    periode: { id: 'p2', kode: '2026-W49' },
    regu: 'Blok B',
    zona_id: 'z2',
    diserahkan_oleh: { kode_petugas: 'P008', nama: 'Siti' },
    jumlah_tugas: 2,
    total_tercatat: 4000,
    foto_url: '/api/v1/admin/regu/serahan/s2/foto',
    dibuat_at: '2026-12-05T13:05:00+07:00',
  },
  {
    id: 's1',
    tanggal_tugas: '2026-11-21',
    periode: { id: 'p1', kode: '2026-W47' },
    regu: 'Blok A',
    zona_id: 'z1',
    diserahkan_oleh: { kode_petugas: 'P001', nama: 'Budi' },
    jumlah_tugas: 2,
    total_tercatat: 4000,
    foto_url: '/api/v1/admin/regu/serahan/s1/foto',
    dibuat_at: '2026-11-21T13:02:00+07:00',
  },
];

const halaman = (data: FotoGaleri[]): Paginasi<FotoGaleri> => ({
  data,
  meta: { halaman: 1, per_halaman: 24, total: data.length, total_halaman: 1 },
});

describe('GaleriPage', () => {
  beforeEach(() => {
    daftarFotoGaleri.mockReset().mockResolvedValue(halaman(foto));
    ambilFotoSerahan.mockReset().mockResolvedValue(new Blob(['isi-foto'], { type: 'image/jpeg' }));
    URL.createObjectURL = vi.fn(() => 'blob:foto-uji');
    URL.revokeObjectURL = vi.fn();
  });

  it('menampilkan ubin foto berlabel tanggal dan regu', async () => {
    renderDenganPenyedia(<GaleriPage />);
    expect(await screen.findByText('5 Des 2026')).toBeInTheDocument();
    expect(screen.getByText('21 Nov 2026')).toBeInTheDocument();
    expect(screen.getByText(/Blok B · diserahkan oleh Siti/)).toBeInTheDocument();
    expect(screen.getByText(/Blok A · diserahkan oleh Budi/)).toBeInTheDocument();
    // Gambar ubin dimuat dari foto serahan masing-masing.
    await waitFor(() => expect(ambilFotoSerahan).toHaveBeenCalledWith('s2'));
    expect(ambilFotoSerahan).toHaveBeenCalledWith('s1');
    expect(screen.getAllByRole('img')).toHaveLength(2);
  });

  it('keadaan kosong menjelaskan foto bersifat opsional, bukan kesalahan', async () => {
    daftarFotoGaleri.mockResolvedValue(halaman([]));
    renderDenganPenyedia(<GaleriPage />);
    expect(await screen.findByText('Belum ada foto pada pilihan ini')).toBeInTheDocument();
    expect(screen.getByText(/bersifat opsional bagi petugas/)).toBeInTheDocument();
  });

  it('klik ubin membuka penampil foto dengan tombol unduh', async () => {
    renderDenganPenyedia(<GaleriPage />);
    await userEvent.click(await screen.findByRole('button', { name: /Foto penyerahan Blok B/ }));
    const dialog = await screen.findByRole('dialog');
    expect(dialog).toBeInTheDocument();
    expect(await screen.findByRole('button', { name: 'Unduh foto' })).toBeInTheDocument();
  });
});
