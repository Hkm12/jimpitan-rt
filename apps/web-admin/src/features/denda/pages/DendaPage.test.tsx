import { screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { renderDenganPenyedia } from '@/test/render';
import type { DaftarDenda, Denda } from '../types';
import DendaPage from './DendaPage';

const daftarDenda = vi.fn();
const bebaskanDenda = vi.fn();
const bayarDenda = vi.fn();
vi.mock('../api', () => ({
  kunciDenda: { semua: ['denda'], daftar: (f: object) => ['denda', 'daftar', f] },
  daftarDenda: (...a: unknown[]) => daftarDenda(...a),
  bebaskanDenda: (...a: unknown[]) => bebaskanDenda(...a),
  bayarDenda: (...a: unknown[]) => bayarDenda(...a),
  prosesDenda: vi.fn(),
}));
vi.mock('@/features/jimpitan/api', () => ({ usePilihanPeriode: () => ({ data: [] }) }));
vi.mock('@/features/petugas/api', () => ({ usePilihanPetugas: () => ({ data: [] }) }));
vi.mock('@/features/pengaturan/api', () => ({ usePengaturanNilai: () => 10000 }));

const denda: Denda = {
  id: 'd1', jadwal_id: 'j1', periode: { id: 'p1', kode: '2026-W47' }, petugas: { id: 'pt1', kode_petugas: 'P001', nama: 'Budi' }, zona: 'Blok A',
  tanggal_tugas: '2026-11-21', jenis: 'tidak_hadir', nominal: 10000, status: 'belum_dibayar', kas: null, dibayar_at: null, dibebaskan_at: null,
  dibebaskan_oleh: null, alasan_bebas: null, created_at: '2026-11-23T00:15:00+07:00',
};
const respons: DaftarDenda = {
  data: [denda],
  meta: { halaman: 1, per_halaman: 25, total: 1, total_halaman: 1, ringkasan: { jumlah_belum_dibayar: 3, total_belum_dibayar: 30000, total_lunas: 20000 } },
};

describe('DendaPage', () => {
  beforeEach(() => {
    daftarDenda.mockReset().mockResolvedValue(respons);
    bebaskanDenda.mockReset().mockResolvedValue({ ...denda, status: 'dibebaskan' });
    bayarDenda.mockReset();
  });

  it('menampilkan ringkasan denda dan aturan', async () => {
    renderDenganPenyedia(<DendaPage />);
    expect(await screen.findByText('Rp 30.000')).toBeInTheDocument();
    expect(screen.getByText('Rp 20.000')).toBeInTheDocument();
    expect(screen.getByText('Denda belum dibayar').nextElementSibling).toHaveTextContent('3');
    expect(screen.getByText(/H\+2/)).toBeInTheDocument();
    expect(await screen.findByText('Budi')).toBeInTheDocument();
    // Ringkasan diambil tanpa filter status.
    expect(daftarDenda).toHaveBeenCalledWith({ periode_id: '', petugas_id: '', per_halaman: 1 });
  });

  it('dialog Bebaskan mewajibkan alasan', async () => {
    renderDenganPenyedia(<DendaPage />);
    await userEvent.click(await screen.findByRole('button', { name: 'Bebaskan' }));
    const dialog = screen.getByRole('dialog');
    await userEvent.click(within(dialog).getByRole('button', { name: 'Bebaskan denda' }));
    expect(within(dialog).getByText('Alasan pembebasan wajib diisi.')).toBeInTheDocument();
    expect(bebaskanDenda).not.toHaveBeenCalled();
    await userEvent.type(within(dialog).getByLabelText(/Alasan pembebasan/), 'Sakit, ada surat dokter');
    await userEvent.click(within(dialog).getByRole('button', { name: 'Bebaskan denda' }));
    await waitFor(() => expect(bebaskanDenda).toHaveBeenCalledWith('d1', 'Sakit, ada surat dokter'));
  });

  it('Tandai lunas mengirim tanggal bayar dan menampilkan nomor kas', async () => {
    bayarDenda.mockResolvedValue({ ...denda, status: 'lunas', kas: { id: 'k1', nomor: 'KM-2026-000009' } });
    renderDenganPenyedia(<DendaPage />);
    await userEvent.click(await screen.findByRole('button', { name: 'Tandai lunas' }));
    const dialog = screen.getByRole('dialog');
    const tanggal = within(dialog).getByLabelText(/Tanggal bayar/) as HTMLInputElement;
    expect(tanggal.value).toMatch(/^\d{4}-\d{2}-\d{2}$/);
    await userEvent.click(within(dialog).getByRole('button', { name: 'Tandai lunas' }));
    await waitFor(() => expect(bayarDenda).toHaveBeenCalledWith('d1', tanggal.value));
    expect(await screen.findByText('KM-2026-000009')).toBeInTheDocument();
  });
});
