import { screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { renderDenganPenyedia } from '@/test/render';
import KasPage from './KasPage';

const ambilSaldo = vi.fn();
const daftarKas = vi.fn();
const buatKas = vi.fn();
vi.mock('../api', () => ({
  kunciKas: { semua: ['kas'], saldo: (b: string) => ['kas', 'saldo', b], daftar: (f: object) => ['kas', 'daftar', f], kategori: ['kas', 'kategori'] },
  ambilSaldo: (...a: unknown[]) => ambilSaldo(...a),
  daftarKas: (...a: unknown[]) => daftarKas(...a),
  buatKas: (...a: unknown[]) => buatKas(...a),
  ubahKas: vi.fn(),
  useKategoriKas: () => ({ data: [{ id: 'kt1', nama: 'Konsumsi ronda', jenis: 'keluar', kode_sistem: null, sistem: false, aktif: true }] }),
  balikKas: vi.fn(),
  batalkanKas: vi.fn(),
  hapusKas: vi.fn(),
  verifikasiKas: vi.fn(),
  unduhLampiran: vi.fn(),
}));

const kasDenda = {
  id: 'k1', nomor: 'DM-2026-000001', buku: 'denda', tanggal: '2026-11-16', jenis: 'masuk', kategori: { id: 'kd', nama: 'Denda petugas' }, nominal: 10000,
  keterangan: 'Denda tidak hadir — Budi', sumber: 'denda', tugas_id: null, membalik_transaksi_id: null, status: 'diverifikasi', ada_lampiran: false,
  diverifikasi_at: null, dibatalkan_at: null, alasan_batal: null, created_at: '',
};

describe('KasPage pemilih buku', () => {
  beforeEach(() => {
    ambilSaldo.mockReset().mockImplementation(async (b: string) => ({ total_masuk: 0, total_keluar: 0, saldo: b === 'denda' ? 10000 : 250000 }));
    daftarKas.mockReset().mockImplementation(async (f: { buku: string }) => ({
      data: f.buku === 'denda' ? [kasDenda] : [],
      meta: { halaman: 1, per_halaman: 25, total: f.buku === 'denda' ? 1 : 0, total_halaman: 1 },
    }));
    buatKas.mockReset().mockResolvedValue({ nomor: 'DK-2026-000001' });
  });

  it('saldo & daftar mengikuti buku terpilih, draft baru memakai buku aktif', async () => {
    renderDenganPenyedia(<KasPage />, { rute: '/uji', jalur: '/uji' });
    expect(await screen.findByText('Rp 250.000')).toBeInTheDocument();
    expect(daftarKas).toHaveBeenCalledWith(expect.objectContaining({ buku: 'kas_rt' }));
    expect(screen.getByRole('radio', { name: 'Kas RT' })).toHaveAttribute('aria-checked', 'true');

    await userEvent.click(screen.getByRole('radio', { name: 'Kas Denda' }));
    expect(await screen.findByText('Rp 10.000', { selector: 'p' })).toBeInTheDocument();
    expect(ambilSaldo).toHaveBeenLastCalledWith('denda');
    expect(daftarKas).toHaveBeenLastCalledWith(expect.objectContaining({ buku: 'denda' }));
    expect(screen.getByText('Saldo Kas Denda')).toBeInTheDocument();
    const baris = (await screen.findByText('DM-2026-000001')).closest('tr')!;
    expect(within(baris).getByText('Kas Denda')).toBeInTheDocument();

    await userEvent.click(screen.getByRole('button', { name: '+ Transaksi manual' }));
    const dialog = screen.getByRole('dialog');
    expect(within(dialog).getByRole('radio', { name: /Kas Denda/ })).toBeChecked();
    await userEvent.selectOptions(within(dialog).getByLabelText(/Kategori/), 'kt1');
    await userEvent.type(within(dialog).getByLabelText(/Nominal/), '5000');
    await userEvent.type(within(dialog).getByLabelText(/Keterangan/), 'Kopi ronda dari uang denda');
    await userEvent.click(within(dialog).getByRole('button', { name: 'Simpan draft' }));
    await waitFor(() => expect(buatKas).toHaveBeenCalledWith(expect.objectContaining({ nominal: 5000, kategori_id: 'kt1' }), null, 'denda'));
  });
});
