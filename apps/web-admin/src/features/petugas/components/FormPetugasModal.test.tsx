import { screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { renderDenganPenyedia } from '@/test/render';
import type { Petugas } from '../types';
import { FormPetugasModal } from './FormPetugasModal';

const ubahPetugas = vi.fn();
vi.mock('../api', () => ({
  kunciPetugas: { semua: ['petugas'] },
  buatPetugas: vi.fn(),
  ubahPetugas: (...a: unknown[]) => ubahPetugas(...a),
}));

vi.mock('@/features/rumah/api', () => ({
  useZona: () => ({
    data: [
      { id: 'z1', nama: 'Gang Wetan', keterangan: null, urutan: 1, ketua: null },
      { id: 'z2', nama: 'Gang Kulon', keterangan: null, urutan: 2, ketua: null },
    ],
  }),
}));

const petugas = {
  id: 'p1',
  user_id: 'u1',
  kode_petugas: 'P001',
  nama: 'Budi Santoso',
  username: 'budi',
  email: null,
  aktif: true,
  wajib_ganti_password: false,
  no_hp: null,
  rumah: null,
  zona: { id: 'z1', nama: 'Gang Wetan' },
  ketua_zona: null,
  catatan: null,
  login_terakhir_at: null,
  created_at: '',
} as Petugas;

describe('FormPetugasModal — zona penempatan', () => {
  beforeEach(() => {
    ubahPetugas.mockReset();
    ubahPetugas.mockResolvedValue(petugas);
  });

  it('(a) dropdown zona dirender dengan nilai awal zona petugas', () => {
    renderDenganPenyedia(<FormPetugasModal terbuka petugas={petugas} onTutup={() => {}} />);
    const pilih = screen.getByLabelText(/Zona penempatan/);
    expect(pilih).toHaveValue('z1');
    expect(screen.getByRole('option', { name: 'Belum ditempatkan' })).toBeInTheDocument();
    expect(screen.getByRole('option', { name: 'Gang Kulon' })).toBeInTheDocument();
  });

  it('(b) mengubah zona memicu DialogAksi; PUT baru terkirim setelah konfirmasi dengan zona_id baru', async () => {
    renderDenganPenyedia(<FormPetugasModal terbuka petugas={petugas} onTutup={() => {}} />);
    await userEvent.selectOptions(screen.getByLabelText(/Zona penempatan/), 'z2');
    await userEvent.click(screen.getByRole('button', { name: 'Simpan' }));

    expect(await screen.findByText('Pindahkan zona petugas?')).toBeInTheDocument();
    expect(screen.getByText(/Kunci pencatatan petugas akan mengikuti zona baru/)).toBeInTheDocument();
    expect(ubahPetugas).not.toHaveBeenCalled();

    await userEvent.click(screen.getByRole('button', { name: 'Pindahkan zona' }));
    await waitFor(() => expect(ubahPetugas).toHaveBeenCalledWith('p1', expect.objectContaining({ zona_id: 'z2' })));
  });

  it('(b2) membatalkan dialog zona kembali ke form tanpa menyimpan', async () => {
    renderDenganPenyedia(<FormPetugasModal terbuka petugas={petugas} onTutup={() => {}} />);
    await userEvent.selectOptions(screen.getByLabelText(/Zona penempatan/), 'z2');
    await userEvent.click(screen.getByRole('button', { name: 'Simpan' }));
    expect(await screen.findByText('Pindahkan zona petugas?')).toBeInTheDocument();

    // Tombol Batal di dalam dialog konfirmasi (yang terakhir dirender).
    const tombolBatal = screen.getAllByRole('button', { name: 'Batal' });
    await userEvent.click(tombolBatal[tombolBatal.length - 1]);
    await waitFor(() => expect(screen.queryByText('Pindahkan zona petugas?')).not.toBeInTheDocument());
    expect(ubahPetugas).not.toHaveBeenCalled();
    // Form masih terbuka dengan pilihan zona yang belum tersimpan.
    expect(screen.getByLabelText(/Zona penempatan/)).toHaveValue('z2');
  });

  it('(c) tanpa perubahan zona, simpan langsung tanpa dialog dan zona_id tetap terkirim', async () => {
    renderDenganPenyedia(<FormPetugasModal terbuka petugas={petugas} onTutup={() => {}} />);
    const nama = screen.getByLabelText(/Nama lengkap/);
    await userEvent.clear(nama);
    await userEvent.type(nama, 'Budi S.');
    await userEvent.click(screen.getByRole('button', { name: 'Simpan' }));

    await waitFor(() => expect(ubahPetugas).toHaveBeenCalledWith('p1', expect.objectContaining({ nama: 'Budi S.', zona_id: 'z1' })));
    expect(screen.queryByText('Pindahkan zona petugas?')).not.toBeInTheDocument();
  });
});
