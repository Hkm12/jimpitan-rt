/**
 * Orkestrasi sinkronisasi: dorong outbox lalu tarik snapshot pull.
 * Dipicu saat aplikasi dibuka, saat kembali online, saat tab terlihat lagi,
 * dan segera setelah petugas menyimpan pencatatan.
 */
import { useSyncExternalStore } from 'react';
import { api, GalatJaringan, GalatServer } from './api';
import { entriSiapKirim, susunPayloadPush, terapkanHasilPush } from './outbox';
import { bacaSesi, buatUuid, dataLokal } from './store';

export interface StatusSinkron {
  sedang: boolean;
  daring: boolean;
  terakhirAt: string | null;
  pesan: string | null;
  /** Pesan galat putaran sinkron terakhir (null bila berhasil) — penanda gagal indikator. */
  galat: string | null;
}

let status: StatusSinkron = {
  sedang: false,
  daring: typeof navigator === 'undefined' ? true : navigator.onLine,
  terakhirAt: null,
  pesan: null,
  galat: null,
};

const pendengar = new Set<() => void>();
function ubahStatus(ubah: Partial<StatusSinkron>): void {
  status = { ...status, ...ubah };
  for (const fn of pendengar) fn();
}

/** Baca status sinkron saat ini tanpa berlangganan (mis. tepat setelah sinkron manual). */
export function bacaStatusSinkron(): StatusSinkron {
  return status;
}

export function useStatusSinkron(): StatusSinkron {
  return useSyncExternalStore(
    (cb) => {
      pendengar.add(cb);
      return () => pendengar.delete(cb);
    },
    () => status,
    () => status,
  );
}

let berjalan: Promise<void> | null = null;

/** Jalankan satu putaran sinkronisasi (aman dipanggil bersamaan — digabung). */
export function sinkronSekarang(): Promise<void> {
  if (berjalan) return berjalan;
  if (!bacaSesi()) return Promise.resolve();
  berjalan = jalankan().finally(() => {
    berjalan = null;
  });
  return berjalan;
}

async function jalankan(): Promise<void> {
  ubahStatus({ sedang: true });
  try {
    await dorongOutbox();
    const pull = await api.pull();
    await dataLokal.simpanPull(pull);
    ubahStatus({ terakhirAt: new Date().toISOString(), pesan: null, galat: null, daring: true });
  } catch (e) {
    if (e instanceof GalatJaringan) {
      ubahStatus({ daring: navigator.onLine, pesan: 'Offline — data tersimpan di perangkat.' });
    } else if (e instanceof GalatServer) {
      // 401/galat sesi sudah ditangani penangan sesi di lapisan API.
      ubahStatus({
        pesan: e.sesiBerakhir ? null : `Sinkron gagal: ${e.message}`,
        galat: e.sesiBerakhir ? null : e.message,
      });
    } else {
      ubahStatus({ pesan: 'Sinkron gagal. Coba lagi.', galat: 'Sinkron gagal. Coba lagi.' });
    }
  } finally {
    ubahStatus({ sedang: false });
  }
}

/** Kirim semua entri tertunda dalam batch (maks 200 item per batch, batas server). */
async function dorongOutbox(): Promise<void> {
  for (;;) {
    const siap = entriSiapKirim(dataLokal.outbox).slice(0, 200);
    if (siap.length === 0) return;
    const payload = susunPayloadPush(siap, buatUuid(), new Date());
    const hasil = await api.push(payload.batch_id, payload.items);
    const terapan = terapkanHasilPush(siap, hasil.hasil, new Date());
    const idTerkirim = new Set(siap.map((e) => e.id));
    const pengganti = new Map(terapan.tersisa.map((e) => [e.id, e]));
    const baru = dataLokal.outbox
      .filter((e) => !idTerkirim.has(e.id) || pengganti.has(e.id))
      .map((e) => pengganti.get(e.id) ?? e);
    await dataLokal.simpanOutbox(baru);
    // Bila semua item hanya "tunda", berhenti agar tidak berputar tanpa henti.
    if (terapan.ringkasan.tunda === siap.length) return;
  }
}

let pemantauTerpasang = false;

/** Pasang pemicu otomatis: kembali online + tab terlihat lagi. */
export function pasangPemicuSinkron(): void {
  if (pemantauTerpasang || typeof window === 'undefined') return;
  pemantauTerpasang = true;
  window.addEventListener('online', () => {
    ubahStatus({ daring: true });
    void sinkronSekarang();
  });
  window.addEventListener('offline', () => ubahStatus({ daring: false }));
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'visible') void sinkronSekarang();
  });
}
