import type { RefPetugas, RefZona } from '@/types/api';
import type { QrRumah } from '@/features/qr/types';

export type StatusHunian = 'dihuni' | 'kosong' | 'tidak_aktif';

export const PILIHAN_STATUS_HUNIAN: Array<{ nilai: StatusHunian; label: string }> = [
  { nilai: 'dihuni', label: 'Dihuni' },
  { nilai: 'kosong', label: 'Kosong' },
  { nilai: 'tidak_aktif', label: 'Tidak aktif' },
];

export interface Rumah {
  id: string;
  kode_rumah: string;
  zona: RefZona | null;
  alamat: string;
  nomor_rumah: string | null;
  nama_kepala_keluarga: string | null;
  no_hp: string | null;
  nominal_default: number;
  status_hunian: StatusHunian;
  catatan: string | null;
  qr_aktif?: QrRumah | null;
  created_at: string;
  updated_at: string;
}

export interface Zona {
  id: string;
  nama: string;
  keterangan: string | null;
  urutan: number;
  jumlah_rumah?: number;
  /** Ketua zona saat ini (petugas ber-zona zona ini), atau null bila belum ditetapkan. */
  ketua: RefPetugas | null;
}

export interface RiwayatNominal {
  id: string;
  nominal_lama: number | null;
  nominal_baru: number;
  berlaku_mulai: string;
  alasan: string | null;
  diubah_oleh: string | null;
  created_at: string;
}

export interface HasilImpor {
  pratinjau: boolean;
  dibuat: number;
  dilewati: Array<{ baris: number; kode_rumah: string }>;
  galat: Array<{ baris: number; pesan: string }>;
  zona_baru: string[];
}

export interface FilterRumah {
  cari?: string;
  zona_id?: string;
  status_hunian?: string;
  punya_qr?: boolean;
  halaman?: number;
  per_halaman?: number;
}
