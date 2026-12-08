/**
 * Outbox pencatatan: pembentukan item push dan penerapan hasil push.
 * Fungsi-fungsi murni (tanpa penyimpanan) agar mudah diuji — penyimpanan
 * IndexedDB ada di `store.ts`, orkestrasi jaringan di `sync.ts`.
 *
 * Kontrak push PERSIS backend `ProsesPushAction` + `payloadPush` Android:
 * item `{ jenis: 'pencatatan', id, versi, data: {...} }`, dan hasil per item
 * diterapkan seperti `PemrosesHasilPush` Android:
 *   diterima/duplikat → selesai, hapus dari outbox
 *   konflik/ditolak   → selesai, tetap ditampilkan dengan tanda + pesan
 *   tunda/tanpa hasil → tetap antre, coba lagi nanti
 */
import { isoWib } from './format';
import type {
  DataBatalkanPush,
  DataPencatatanPush,
  EntriOutbox,
  HasilPushItem,
  ItemPush,
  PencatatanSayaPull,
} from './types';

export interface DrafPencatatan {
  id: string;
  tugasId: string;
  rumahId: string;
  qrToken: string | null;
  nominalTagihan: number;
  nominalDiterima: number;
  status: string;
  metodeInput: string; // scan_qr | manual
  catatan: string | null;
  dicatatAt: Date;
  versi: number;
}

/** Item push dari draf pencatatan (kunci & urutan nilai mengikuti Android). */
export function buatItemPush(draf: DrafPencatatan): ItemPush {
  return {
    jenis: 'pencatatan',
    id: draf.id,
    versi: draf.versi,
    data: {
      tugas_id: draf.tugasId,
      rumah_id: draf.rumahId,
      qr_token: draf.metodeInput === 'scan_qr' ? draf.qrToken : null,
      nominal_tagihan: draf.nominalTagihan,
      nominal_diterima: draf.nominalDiterima,
      status: draf.status,
      metode_input: draf.metodeInput,
      catatan: bersihkanCatatan(draf.catatan),
      dicatat_at_perangkat: isoWib(draf.dicatatAt),
    },
  };
}

export function bersihkanCatatan(catatan: string | null | undefined): string | null {
  const t = (catatan ?? '').trim();
  return t === '' ? null : t;
}

/* ------------------------------------------------------------------ */
/* Pembatalan oleh petugas sendiri (desain 2026-12-08, paritas Android) */
/* ------------------------------------------------------------------ */

/** Apakah item push ini item pembatalan (`aksi: 'batalkan'`)? */
export function adalahItemBatalkan(item: ItemPush): boolean {
  return (item.data as DataBatalkanPush).aksi === 'batalkan';
}

/** Data pencatatan sebuah item push; null bila item itu item pembatalan. */
export function dataPencatatan(item: ItemPush): DataPencatatanPush | null {
  return adalahItemBatalkan(item) ? null : (item.data as DataPencatatanPush);
}

/** Item push pembatalan — PERSIS kontrak `ProsesPushAction` untuk aksi batalkan. */
export function buatItemBatalkan(id: string, versi: number, tugasId: string): ItemPush {
  return { jenis: 'pencatatan', id, versi, data: { tugas_id: tugasId, aksi: 'batalkan' } };
}

/**
 * Entri outbox pembatalan untuk pencatatan yang SUDAH ada di server: versi naik
 * satu dari versi server agar server menerimanya sebagai perubahan terbaru.
 */
export function buatEntriBatalkan(pencatatan: PencatatanSayaPull, sekarang: Date): EntriOutbox {
  const iso = sekarang.toISOString();
  return {
    id: pencatatan.id,
    item: buatItemBatalkan(pencatatan.id, pencatatan.versi + 1, pencatatan.tugas_id ?? ''),
    statusSync: 'tertunda',
    kodeSync: null,
    pesanSync: null,
    percobaan: 0,
    dibuatAt: iso,
    diubahAt: iso,
  };
}

/**
 * Ubah entri pencatatan yang belum tuntas menjadi entri pembatalan (dipakai bila
 * catatan sudah pernah sampai ke server — mis. berstatus konflik/ditolak atau
 * sudah terkonfirmasi ada di data pull). Versi naik satu.
 */
export function ubahJadiBatalkan(entri: EntriOutbox, sekarang: Date): EntriOutbox {
  return {
    ...entri,
    item: buatItemBatalkan(entri.id, entri.item.versi + 1, entri.item.data.tugas_id),
    statusSync: 'tertunda',
    kodeSync: null,
    pesanSync: null,
    diubahAt: sekarang.toISOString(),
  };
}

/** Entri outbox baru berstatus tertunda dari sebuah draf. */
export function buatEntri(draf: DrafPencatatan, sekarang: Date): EntriOutbox {
  const iso = sekarang.toISOString();
  return {
    id: draf.id,
    item: buatItemPush(draf),
    statusSync: 'tertunda',
    kodeSync: null,
    pesanSync: null,
    percobaan: 0,
    dibuatAt: iso,
    diubahAt: iso,
  };
}

/**
 * Terapkan perubahan (edit) pada entri yang sudah ada: payload diganti dan
 * versi selalu naik agar server mengenali perubahan (A-27 di Android).
 */
export function ubahEntri(entri: EntriOutbox, draf: DrafPencatatan, sekarang: Date): EntriOutbox {
  return {
    ...entri,
    item: buatItemPush({ ...draf, id: entri.id, versi: entri.item.versi + 1 }),
    statusSync: 'tertunda',
    kodeSync: null,
    pesanSync: null,
    diubahAt: sekarang.toISOString(),
  };
}

export interface RingkasanPush {
  diterima: number;
  duplikat: number;
  konflik: number;
  ditolak: number;
  tunda: number;
}

export interface PenerapanHasil {
  /** Entri yang masih harus disimpan (antre / bertanda konflik / ditolak). */
  tersisa: EntriOutbox[];
  /** Id entri yang tuntas diterima server (diterima/duplikat). */
  selesaiIds: string[];
  ringkasan: RingkasanPush;
}

/**
 * Terapkan hasil push satu batch ke daftar entri yang terkirim.
 * Entri yang tidak ikut terkirim tidak disentuh (dikembalikan apa adanya
 * lewat parameter `semua` bila diberikan oleh pemanggil).
 */
export function terapkanHasilPush(
  terkirim: EntriOutbox[],
  hasil: HasilPushItem[],
  sekarang: Date,
): PenerapanHasil {
  const perId = new Map(hasil.map((h) => [h.id, h]));
  const tersisa: EntriOutbox[] = [];
  const selesaiIds: string[] = [];
  const ringkasan: RingkasanPush = { diterima: 0, duplikat: 0, konflik: 0, ditolak: 0, tunda: 0 };
  const iso = sekarang.toISOString();

  for (const entri of terkirim) {
    const h = perId.get(entri.id);
    switch (h?.hasil) {
      case 'diterima':
        ringkasan.diterima++;
        selesaiIds.push(entri.id);
        break;
      case 'duplikat':
        ringkasan.duplikat++;
        selesaiIds.push(entri.id);
        break;
      case 'konflik':
        ringkasan.konflik++;
        tersisa.push({
          ...entri,
          statusSync: 'konflik',
          kodeSync: h.kode ?? 'RUMAH_SUDAH_DICATAT',
          pesanSync: h.pesan ?? 'Rumah sudah dicatat. Admin akan memilih data yang berlaku.',
          diubahAt: iso,
        });
        break;
      case 'ditolak':
        // Pembatalan yang ditolak karena catatan memang tidak ada di server:
        // tujuan petugas (catatan hilang) sudah tercapai — entri selesai.
        if (adalahItemBatalkan(entri.item) && h.kode === 'PENCATATAN_TIDAK_DITEMUKAN') {
          ringkasan.duplikat++;
          selesaiIds.push(entri.id);
          break;
        }
        ringkasan.ditolak++;
        tersisa.push({
          ...entri,
          statusSync: 'ditolak',
          kodeSync: h.kode ?? null,
          pesanSync: h.pesan ?? 'Ditolak server.',
          diubahAt: iso,
        });
        break;
      default:
        // 'tunda' atau tidak ada hasil: tetap antre untuk dikirim ulang.
        ringkasan.tunda++;
        tersisa.push({
          ...entri,
          statusSync: 'tertunda',
          pesanSync: h?.pesan ?? 'Server belum memberi hasil untuk item ini.',
          percobaan: entri.percobaan + 1,
          diubahAt: iso,
        });
        break;
    }
  }

  return { tersisa, selesaiIds, ringkasan };
}

/** Entri yang boleh dikirim pada push berikutnya (hanya yang tertunda). */
export function entriSiapKirim(entri: EntriOutbox[]): EntriOutbox[] {
  return entri.filter((e) => e.statusSync === 'tertunda');
}

/** Susun payload body POST /mobile/sync/push dari entri siap kirim. */
export function susunPayloadPush(
  entri: EntriOutbox[],
  batchId: string,
  sekarang: Date,
): { batch_id: string; dikirim_at_perangkat: string; items: ItemPush[] } {
  return {
    batch_id: batchId,
    dikirim_at_perangkat: isoWib(sekarang),
    items: entri.map((e) => e.item),
  };
}
