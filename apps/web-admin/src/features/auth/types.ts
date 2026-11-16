export interface Profil {
  id: string;
  nama: string;
  username: string;
  email: string | null;
  peran: 'super_admin' | 'petugas';
  wajib_ganti_password: boolean;
  login_terakhir_at: string | null;
}
