import { screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { renderDenganPenyedia } from '@/test/render';
import type { Zona } from '../types';
import { TabZona } from './TabZona';

const ubahKetuaZona = vi.fn();
const zona = {
  id: 'z1',
  nama: 'Gang Wetan',
  keterangan: null,
  urutan: 1,
  jumlah_rumah: 27,
  ketua: null,
} as Zona;

vi.mock('../api', () => ({
  kunciRumah: { semua: ['rumah'], zona: ['zona'] },
  useZona: () => ({ data: [zona], isPending: false, error: null, refetch: vi.fn() }),
  simpanZona: vi.fn(),
  hapusZona: vi.fn(),
  ubahKetuaZona: (...a: unknown[]) => ubahKetuaZona(...a),
}));

vi.mock('@/features/petugas/api', () => ({
  kunciPetugas: { semua: ['petugas'] },
  usePilihanPetugas: () => ({
    data: [
      { id: 'p1', kode_petugas: 'P001', nama: 'Budi Santoso', zona: { id: 'z1', nama: 'Gang Wetan' } },
      { id: 'p2', kode_petugas: 'P002', nama: 'Joko Prasetyo', zona: { id: 'z1', nama: 'Gang Wetan' } },
      { id: 'p9', kode_petugas: 'P009', nama: 'Petugas Kulon', zona: { id: 'z2', nama: 'Gang Kulon' } },
    ],
  }),
}));

describe('TabZona — ketua zona', () => {
  beforeEach(() => {
    ubahKetuaZona.mockReset();
    ubahKetuaZona.mockResolvedValue({ ...zona, ketua: { id: 'p1', kode_petugas: 'P001', nama: 'Budi Santoso' } });
  });

  it('(d) menampilkan "Belum ada ketua" dan pemilih hanya berisi petugas zona itu', () => {
    renderDenganPenyedia(<TabZona />);
    expect(screen.getByText('Belum ada ketua')).toBeInTheDocument();
    const pilih = screen.getByLabelText(/Pilih ketua Gang Wetan/);
    expect(screen.getByRole('option', { name: 'Budi Santoso (P001)' })).toBeInTheDocument();
    expect(screen.getByRole('option', { name: 'Joko Prasetyo (P002)' })).toBeInTheDocument();
    expect(screen.queryByRole('option', { name: /Petugas Kulon/ })).not.toBeInTheDocument();
    expect(pilih).toBeInTheDocument();
  });

  it('(d) memilih ketua memicu DialogAksi; PUT zona terkirim setelah konfirmasi', async () => {
    renderDenganPenyedia(<TabZona />);
    await userEvent.selectOptions(screen.getByLabelText(/Pilih ketua Gang Wetan/), 'p1');

    expect(await screen.findByText('Tetapkan ketua zona?')).toBeInTheDocument();
    expect(ubahKetuaZona).not.toHaveBeenCalled();

    await userEvent.click(screen.getByRole('button', { name: 'Tetapkan ketua' }));
    await waitFor(() => expect(ubahKetuaZona).toHaveBeenCalledWith('z1', 'p1'));
  });
});
