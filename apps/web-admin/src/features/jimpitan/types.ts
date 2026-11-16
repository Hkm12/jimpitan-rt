import type { RefPetugas } from '@/types/api';

export interface Periode {
  id: string;
  kode: string;
  tanggal_mulai: string;
  tanggal_selesai: string;
  status: 'dibuka' | 'ditutup';
  ditutup_at: string | null;
  ringkasan?: {
    jumlah_tercatat: number;
    total_diterima: number;
    jumlah_konflik: number;
  };
}

export type StatusPencatatan = 'terkumpul' | 'sebagian' | 'belum_bayar' | 'tidak_ada_penghuni';
export type StatusData = 'aktif' | 'konflik' | 'dibatalkan';
export type MetodeInput = 'scan_qr' | 'manual';

export interface Pencatatan {
  id: string;
  periode?: { id: string; kode: string };
  rumah?: { id: string; kode_rumah: string; alamat: string };
  petugas?: RefPetugas;
  tugas_id: string;
  nominal_tagihan: number;
  nominal_diterima: number;
  selisih: number;
  status: StatusPencatatan;
  metode_input: MetodeInput;
  catatan: string | null;
  dicatat_at_perangkat: string;
  diterima_server_at: string;
  versi: number;
  status_data: StatusData;
  dibatalkan_at: string | null;
  alasan_batal: string | null;
}

export type FilterPencatatan = {
  periode_id?: string;
  rumah_id?: string;
  petugas_id?: string;
  tugas_id?: string;
  status?: string;
  status_data?: string;
  metode_input?: string;
  halaman?: number;
  per_halaman?: number;
};

export const PILIHAN_STATUS_PENCATATAN: Array<{ nilai: StatusPencatatan; label: string }> = [
  { nilai: 'terkumpul', label: 'Terkumpul' },
  { nilai: 'sebagian', label: 'Sebagian' },
  { nilai: 'belum_bayar', label: 'Belum bayar' },
  { nilai: 'tidak_ada_penghuni', label: 'Tidak ada penghuni' },
];

export const LABEL_METODE: Record<MetodeInput, string> = { scan_qr: 'Scan QR', manual: 'Manual' };
