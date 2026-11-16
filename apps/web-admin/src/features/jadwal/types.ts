import type { RefPetugas, RefZona } from '@/types/api';

export interface Jadwal {
  id: string;
  periode_id: string;
  tanggal_tugas: string;
  jam_mulai: string | null;
  jam_selesai: string | null;
  status: 'terjadwal' | 'dibatalkan';
  catatan: string | null;
  petugas?: RefPetugas;
  zona?: RefZona | null;
  tugas?: { id: string; status: string } | null;
  absensi?: { id: string; status: string; waktu_masuk: string | null; waktu_pulang: string | null } | null;
}
