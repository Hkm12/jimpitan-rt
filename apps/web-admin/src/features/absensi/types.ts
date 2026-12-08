import type { RefPetugas } from '@/types/api';

export interface Absensi {
  id: string;
  jadwal_id: string;
  tanggal_tugas?: string;
  petugas?: RefPetugas;
  waktu_masuk: string | null;
  waktu_pulang: string | null;
  waktu_masuk_perangkat: string | null;
  waktu_pulang_perangkat: string | null;
  sumber_masuk: 'online' | 'offline';
  sumber_pulang: 'online' | 'offline' | null;
  status: 'masuk' | 'selesai' | 'perlu_tinjauan';
  ditinjau_at: string | null;
  ditinjau_oleh?: string | null;
  catatan: string | null;
  /** Aturan kehadiran 2026-12-08: jumlah rumah ditarik malam itu & apakah dihitung hadir. */
  jumlah_penarikan?: number | null;
  dihitung_hadir?: boolean | null;
  konfirmasi_manual?: { at: string; oleh?: string | null; catatan: string | null } | null;
}
