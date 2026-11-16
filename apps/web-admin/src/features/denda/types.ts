import type { RefPetugas } from '@/types/api';

export type StatusDenda = 'belum_dibayar' | 'lunas' | 'dibebaskan';

/** Denda petugas tidak hadir (K-37). */
export interface Denda {
  id: string;
  jadwal_id: string;
  periode?: { id: string; kode: string };
  petugas?: RefPetugas;
  zona?: string | null;
  tanggal_tugas: string;
  jenis: string;
  nominal: number;
  status: StatusDenda;
  kas?: { id: string; nomor: string } | null;
  dibayar_at: string | null;
  dibebaskan_at: string | null;
  dibebaskan_oleh?: string | null;
  alasan_bebas: string | null;
  created_at: string;
}

export interface RingkasanDenda {
  jumlah_belum_dibayar: number;
  total_belum_dibayar: number;
  total_lunas: number;
}

export interface DaftarDenda {
  data: Denda[];
  meta: { halaman: number; per_halaman: number; total: number; total_halaman: number; ringkasan: RingkasanDenda };
}

export type FilterDenda = { status?: string; periode_id?: string; petugas_id?: string; halaman?: number; per_halaman?: number };

export interface HasilProsesDenda {
  diterbitkan: number;
  /** Nominal per denda menurut pengaturan saat diproses (0 = denda nonaktif). */
  nominal: number;
}
