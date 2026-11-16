import { ambilPaginasi, kirim } from '@/lib/http';
import type { SuperAdmin } from './types';

export type FilterAdmin = { cari?: string; aktif?: string; halaman?: number; per_halaman?: number };

export const kunciAdmin = {
  semua: ['admin-pengguna'] as const,
  daftar: (f: FilterAdmin) => ['admin-pengguna', 'daftar', f] as const,
};

export const daftarAdmin = (f: FilterAdmin) => ambilPaginasi<SuperAdmin>('/admin-pengguna', { ...f });
export const buatAdmin = (data: { nama: string; username: string; email: string | null; password: string }) =>
  kirim<SuperAdmin>('post', '/admin-pengguna', data);
export const ubahAdmin = (id: string, data: { nama?: string; email?: string | null; aktif?: boolean }) =>
  kirim<SuperAdmin>('put', `/admin-pengguna/${id}`, data);
export const hapusAdmin = (id: string) => kirim<null>('delete', `/admin-pengguna/${id}`);
export const resetPasswordAdmin = (id: string, password_baru: string) =>
  kirim<SuperAdmin>('post', `/admin-pengguna/${id}/reset-password`, { password_baru });
