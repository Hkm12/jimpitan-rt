import type { RefPetugas } from '@/types/api';
import type { Jadwal } from '@/features/jadwal/types';
import type { Pencatatan } from '@/features/jimpitan/types';
import type { Kas } from '@/features/kas/types';

export type StatusTugas = 'berlangsung' | 'diserahkan' | 'diverifikasi' | 'ditolak' | 'dibatalkan';

export interface Tugas {
  id: string;
  jadwal_id: string;
  periode_id: string;
  status: StatusTugas;
  tanggal_tugas?: string;
  petugas?: RefPetugas;
  jumlah_rumah: number | null;
  total_tercatat: number | null;
  uang_diserahkan: number | null;
  diserahkan_at: string | null;
  catatan_petugas: string | null;
  updated_at: string;
}

export interface RekapTugas {
  jumlah_rumah: number;
  per_status: Record<string, number>;
  total_tagihan: number;
  total_diterima: number;
  jumlah_input_manual: number;
  jumlah_konflik: number;
}

export interface Verifikasi {
  id: string;
  tugas_id: string;
  keputusan: 'disetujui' | 'ditolak';
  total_tercatat: number;
  uang_diserahkan: number | null;
  uang_diterima_admin: number | null;
  selisih: number | null;
  /** Terisi bila disetujui lewat setoran gabungan regu; selisih dicatat di setoran, bukan per tugas. */
  setoran_id?: string | null;
  catatan: string | null;
  admin?: string | null;
  created_at: string;
}

export interface DetailTugas {
  tugas: Tugas;
  jadwal: Jadwal;
  rekap: RekapTugas;
  pencatatan: Pencatatan[];
  verifikasi: Verifikasi[];
}

export interface HasilVerifikasi {
  tugas: Tugas;
  verifikasi: Verifikasi;
  kas: Kas | null;
}
