import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { ApiError } from '@/lib/http';
import { DialogAksi } from './DialogAksi';

describe('DialogAksi', () => {
  it('mewajibkan alasan sebelum memanggil aksi', async () => {
    const aksi = vi.fn().mockResolvedValue(null);
    render(<DialogAksi terbuka onTutup={() => {}} judul="Batalkan" labelAlasan="Alasan" onKonfirmasi={aksi} labelKonfirmasi="Lanjut" />);
    await userEvent.click(screen.getByRole('button', { name: 'Lanjut' }));
    expect(screen.getByText('Alasan wajib diisi.')).toBeInTheDocument();
    expect(aksi).not.toHaveBeenCalled();
  });

  it('menampilkan pesan galat aturan bisnis dari server dan tetap terbuka', async () => {
    const onTutup = vi.fn();
    const aksi = vi.fn().mockRejectedValue(new ApiError(422, 'SUPER_ADMIN_TERAKHIR', 'Minimal harus ada satu Super Admin aktif.'));
    render(<DialogAksi terbuka onTutup={onTutup} judul="Nonaktifkan" onKonfirmasi={aksi} labelKonfirmasi="Nonaktifkan" />);
    await userEvent.click(screen.getByRole('button', { name: 'Nonaktifkan' }));
    expect(await screen.findByText('Minimal harus ada satu Super Admin aktif.')).toBeInTheDocument();
    expect(onTutup).not.toHaveBeenCalled();
  });

  it('memetakan galat field alasan dari error.detail', async () => {
    const aksi = vi.fn().mockRejectedValue(new ApiError(422, 'VALIDASI_GAGAL', 'Data yang dikirim tidak valid.', { alasan: ['Alasan maksimal 200 karakter.'] }));
    render(<DialogAksi terbuka onTutup={() => {}} judul="Balik" labelAlasan="Alasan" onKonfirmasi={aksi} labelKonfirmasi="Balik" />);
    await userEvent.type(screen.getByLabelText(/Alasan/), 'x');
    await userEvent.click(screen.getByRole('button', { name: 'Balik' }));
    expect(await screen.findByText('Alasan maksimal 200 karakter.')).toBeInTheDocument();
  });

  it('menutup dialog setelah aksi berhasil dengan alasan yang di-trim', async () => {
    const onTutup = vi.fn();
    const aksi = vi.fn().mockResolvedValue(null);
    render(<DialogAksi terbuka onTutup={onTutup} judul="Cabut" labelAlasan="Alasan" onKonfirmasi={aksi} labelKonfirmasi="Cabut" />);
    await userEvent.type(screen.getByLabelText(/Alasan/), '  Stiker rusak  ');
    await userEvent.click(screen.getByRole('button', { name: 'Cabut' }));
    expect(aksi).toHaveBeenCalledWith('Stiker rusak');
    expect(onTutup).toHaveBeenCalled();
  });
});
