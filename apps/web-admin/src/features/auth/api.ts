import { ambilCookieCsrf, http, keApiError } from '@/lib/http';
import type { Profil } from './types';
import type { NilaiGantiPassword, NilaiLogin } from './schemas';

export const kunciAuth = {
  saya: ['auth', 'saya'] as const,
};

/** Login sesi SPA: ambil cookie CSRF dulu, lalu kirim kredensial (A-62). */
export async function login(nilai: NilaiLogin): Promise<Profil> {
  await ambilCookieCsrf();
  const res = await http.post<{ data: Profil }>('/auth/login', nilai, { lewatiPenangananSesi: true });
  return res.data.data;
}

/** Profil akun yang sedang login, atau null bila belum login. */
export async function ambilSaya(): Promise<Profil | null> {
  try {
    const res = await http.get<{ data: Profil }>('/auth/saya', { lewatiPenangananSesi: true });
    return res.data.data;
  } catch (err) {
    const g = keApiError(err);
    if (g.status === 401 || g.status === 419) return null;
    throw g;
  }
}

export async function logout(): Promise<void> {
  try {
    await http.post('/auth/logout', null, { lewatiPenangananSesi: true });
  } catch {
    // Sesi mungkin sudah berakhir; tetap anggap keluar.
  }
}

export async function gantiPassword(nilai: NilaiGantiPassword): Promise<Profil> {
  const res = await http.put<{ data: Profil }>('/auth/password', nilai);
  return res.data.data;
}
