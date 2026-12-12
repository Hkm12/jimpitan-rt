import type { RefZona } from '@/types/api';

export interface Perangkat {
  id: string;
  device_id: string;
  nama_perangkat: string | null;
  platform: string | null;
  versi_aplikasi: string | null;
  aktif: boolean;
  terakhir_sync_at: string | null;
  terakhir_dilihat_at: string | null;
  dicabut_at: string | null;
  created_at: string;
}

export interface Petugas {
  id: string;
  user_id: string;
  kode_petugas: string;
  nama: string;
  username: string;
  email: string | null;
  aktif: boolean;
  wajib_ganti_password: boolean;
  no_hp: string | null;
  rumah: { id: string; kode_rumah: string } | null;
  /** Zona penempatan permanen petugas (kunci pencatatan mengikuti zona ini). */
  zona: RefZona | null;
  /** Zona yang dipimpin petugas ini sebagai ketua zona, bila ia ketua. */
  ketua_zona: RefZona | null;
  catatan: string | null;
  login_terakhir_at: string | null;
  perangkat?: Perangkat[];
  created_at: string;
}
