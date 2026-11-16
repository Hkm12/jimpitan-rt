import { keApiError } from '@/lib/http';
import type { AnggotaRegu, FilterRumah, RumahRegu } from './types';

/** Persen bulat aman (0 bila penyebut 0). */
export function persen(bagian: number, total: number): number {
  return total > 0 ? Math.round((bagian / total) * 100) : 0;
}

/**
 * Apakah anggota dapat dimasukkan ke setoran regu, beserta alasannya bila tidak.
 * Syarat server: status tugas `diserahkan` dan tanpa pencatatan konflik.
 */
export function kelayakanSetor(a: AnggotaRegu): { bisa: boolean; alasan: string | null } {
  switch (a.status_tugas) {
    case 'diverifikasi':
      return { bisa: false, alasan: 'Sudah diverifikasi' };
    case 'ditolak':
      return { bisa: false, alasan: 'Ditolak, menunggu perbaikan petugas' };
    case 'berlangsung':
      return { bisa: false, alasan: a.absensi ? 'Belum menyerahkan uang' : 'Belum absen' };
    case 'dibatalkan':
      return { bisa: false, alasan: 'Tugas dibatalkan' };
    default:
      break;
  }
  if (a.jumlah_konflik > 0) return { bisa: false, alasan: `${a.jumlah_konflik} pencatatan konflik belum diselesaikan` };
  return { bisa: true, alasan: null };
}

export const anggotaSiapSetor = (anggota: AnggotaRegu[]) => anggota.filter((a) => kelayakanSetor(a).bisa);

/** Total tercatat gabungan anggota terpilih dan selisih terhadap uang yang dihitung bendahara. */
export function hitungSetoran(anggota: AnggotaRegu[], terpilih: ReadonlySet<string>, uang: number | null) {
  const dipilih = anggota.filter((a) => terpilih.has(a.tugas_id));
  const total = dipilih.reduce((s, a) => s + a.total_diterima, 0);
  const diserahkan = dipilih.reduce((s, a) => s + (a.uang_diserahkan ?? 0), 0);
  const selisih = uang === null || !Number.isFinite(uang) ? null : uang - total;
  return { jumlah: dipilih.length, total, diserahkan, selisih };
}

/** Penyaring daftar rumah regu: semua / belum ditarik / sudah ditarik, plus pencarian teks. */
export function saringRumah(rumah: RumahRegu[], filter: FilterRumah, cari = ''): RumahRegu[] {
  const kata = cari.trim().toLowerCase();
  return rumah.filter((r) => {
    if (filter === 'belum' && r.sudah_ditarik) return false;
    if (filter === 'sudah' && !r.sudah_ditarik) return false;
    if (!kata) return true;
    return [r.kode_rumah, r.alamat, r.nama_kepala_keluarga ?? '', r.pencatatan?.petugas.nama ?? ''].some((t) => t.toLowerCase().includes(kata));
  });
}

/**
 * Memetakan galat setoran regu ke anggota. Untuk `TUGAS_BELUM_DISERAHKAN`, `MASIH_ADA_KONFLIK`, dan
 * `TUGAS_BUKAN_ANGGOTA_REGU`, server mengirim `error.detail.tugas_ids`; tiap id diberi pesan per anggota.
 */
export function petakanGalatSetoran(err: unknown): { pesan: string; perTugas: Record<string, string>; galatCatatan?: string; galatUang?: string } {
  const g = keApiError(err);
  const ids: unknown = g.detail.tugas_ids;
  const daftarId = Array.isArray(ids) ? ids.filter((x): x is string => typeof x === 'string') : [];
  const label: Record<string, string> = {
    TUGAS_BELUM_DISERAHKAN: 'Belum diserahkan atau sudah diverifikasi',
    MASIH_ADA_KONFLIK: 'Masih ada pencatatan konflik',
    TUGAS_BUKAN_ANGGOTA_REGU: 'Bukan anggota regu ini',
  };
  const perTugas: Record<string, string> = {};
  if (label[g.kode]) for (const id of daftarId) perTugas[id] = label[g.kode];
  return {
    pesan: g.pesan,
    perTugas,
    galatCatatan: g.galatField('catatan'),
    galatUang: g.galatField('uang_diterima_admin'),
  };
}
