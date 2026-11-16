import { screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { ApiError } from '@/lib/http';
import { renderDenganPenyedia } from '@/test/render';
import LoginPage from './LoginPage';

const login = vi.fn();
vi.mock('../api', () => ({
  kunciAuth: { saya: ['auth', 'saya'] },
  login: (...a: unknown[]) => login(...a),
}));

describe('LoginPage', () => {
  beforeEach(() => {
    login.mockReset();
  });

  it('menampilkan galat validasi saat isian kosong', async () => {
    renderDenganPenyedia(<LoginPage />, { rute: '/login', jalur: '/login' });
    await userEvent.click(screen.getByRole('button', { name: 'Masuk' }));
    expect(await screen.findByText('Username atau email wajib diisi.')).toBeInTheDocument();
    expect(screen.getByText('Password wajib diisi.')).toBeInTheDocument();
    expect(login).not.toHaveBeenCalled();
  });

  it('menampilkan error.pesan dari server (mis. PERAN_TIDAK_SESUAI)', async () => {
    login.mockImplementation(async () => {
      throw new ApiError(403, 'PERAN_TIDAK_SESUAI', 'Akun petugas hanya dapat login dari aplikasi Android.');
    });
    renderDenganPenyedia(<LoginPage />, { rute: '/login', jalur: '/login' });
    await userEvent.type(screen.getByLabelText('Username atau email'), 'petugas1');
    await userEvent.type(screen.getByLabelText('Password'), 'petugas123');
    await userEvent.click(screen.getByRole('button', { name: 'Masuk' }));
    expect(await screen.findByText('Akun petugas hanya dapat login dari aplikasi Android.')).toBeInTheDocument();
    expect(login).toHaveBeenCalledWith({ username: 'petugas1', password: 'petugas123' });
    expect(screen.getByLabelText('Password')).toHaveValue('');
  });

  it('mengarahkan ke ganti password bila wajib_ganti_password', async () => {
    login.mockResolvedValue({ id: '1', nama: 'Admin', username: 'admin', email: null, peran: 'super_admin', wajib_ganti_password: true, login_terakhir_at: null });
    renderDenganPenyedia(<LoginPage />, { rute: '/login', jalur: '/login' });
    await userEvent.type(screen.getByLabelText('Username atau email'), 'admin');
    await userEvent.type(screen.getByLabelText('Password'), 'admin12345');
    await userEvent.click(screen.getByRole('button', { name: 'Masuk' }));
    await waitFor(() => expect(screen.getByText('Halaman ganti password')).toBeInTheDocument());
  });
});
