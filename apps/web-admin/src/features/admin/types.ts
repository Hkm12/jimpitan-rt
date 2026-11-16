export interface SuperAdmin {
  id: string;
  nama: string;
  username: string;
  email: string | null;
  aktif: boolean;
  wajib_ganti_password: boolean;
  login_terakhir_at: string | null;
  created_at: string;
}
