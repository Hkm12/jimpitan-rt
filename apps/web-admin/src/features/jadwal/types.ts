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

/** Wizard "Jadwalkan 1 Bulan" (2026-12-10): bentuk data GET/POST /jadwal/bulanan. */
export interface PoolPetugas {
  id: string;
  kode_petugas: string;
  nama: string | null;
  ketua: boolean;
}

export interface ZonaWizard {
  id: string;
  nama: string;
  urutan: number;
  ketua_petugas_id: string | null;
  pool: PoolPetugas[];
}

export interface TerjadwalSel {
  petugas_id: string;
  nama: string | null;
  kode_petugas: string | null;
}

export interface BarisSabtu {
  tanggal: string;
  sudah_lewat: boolean;
  periode: { id: string; kode: string; status: string } | null;
  terjadwal: Record<string, TerjadwalSel[]>;
}

export interface GridBulanan {
  bulan: string;
  zona: ZonaWizard[];
  sabtu: BarisSabtu[];
  sabtu_sebelumnya: BarisSabtu | null;
}

export interface ItemGenerate {
  tanggal: string;
  zona_id: string | null;
  petugas_id: string | null;
}

export interface ItemDilewati extends ItemGenerate {
  kode: string;
  alasan: string;
}

export interface HasilGenerateBulanan {
  bulan: string;
  dibuat: ItemGenerate[];
  dilewati: ItemDilewati[];
  periode_baru: number;
  periode_dipakai_ulang: number;
}

export interface PilihanSel {
  tanggal: string;
  zona_id: string;
  petugas_ids: string[];
}
