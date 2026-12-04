import { labelDariKode } from '@/lib/format';
import type { NadaBadge } from './Badge';

/** Label & warna untuk semua status yang dipakai API. */
export const STATUS: Record<string, [string, NadaBadge]> = {
  // Rumah
  dihuni: ['Dihuni', 'hijau'],
  kosong: ['Kosong', 'kuning'],
  tidak_aktif: ['Tidak aktif', 'abu'],
  // Periode
  dibuka: ['Dibuka', 'hijau'],
  ditutup: ['Ditutup', 'abu'],
  // Jadwal & tugas
  terjadwal: ['Terjadwal', 'biru'],
  berlangsung: ['Berlangsung', 'biru'],
  diserahkan: ['Diserahkan', 'kuning'],
  diverifikasi: ['Diverifikasi', 'hijau'],
  ditolak: ['Ditolak', 'merah'],
  dibatalkan: ['Dibatalkan', 'abu'],
  // Absensi
  masuk: ['Masuk', 'biru'],
  selesai: ['Selesai', 'hijau'],
  perlu_tinjauan: ['Perlu tinjauan', 'oranye'],
  // Pencatatan
  terkumpul: ['Terkumpul', 'hijau'],
  sebagian: ['Sebagian', 'kuning'],
  belum_bayar: ['Belum bayar', 'merah'],
  // Lunas bulanan
  belum_lunas: ['Belum lunas', 'merah'],
  mencapai_target: ['Mencapai target', 'kuning'],
  lunas_terverifikasi: ['Lunas terverifikasi', 'hijau'],
  tidak_ada_penghuni: ['Tidak ada penghuni', 'abu'],
  tidak_didatangi: ['Tidak didatangi', 'ungu'],
  aktif: ['Aktif', 'teal'],
  konflik: ['Konflik', 'oranye'],
  // Kas
  draft: ['Draft', 'kuning'],
  // QR
  dicabut: ['Dicabut', 'merah'],
  // Verifikasi
  disetujui: ['Disetujui', 'hijau'],
  // Regu (A-109)
  siap_disetor: ['Siap disetor', 'kuning'],
  sudah_disetor: ['Sudah disetor', 'hijau'],
  tanpa_anggota: ['Tanpa anggota', 'abu'],
};

export const LABEL_STATUS = (kode: string): string => STATUS[kode]?.[0] ?? labelDariKode(kode);
