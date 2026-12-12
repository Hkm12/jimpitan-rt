/**
 * Penyimpanan lokal PWA:
 * - localStorage: sesi (token Sanctum, profil, id perangkat) & device_id tetap.
 * - IndexedDB (idb-keyval): snapshot pull terakhir dan outbox pencatatan,
 *   agar data lapangan tetap dapat dilihat & dicatat saat offline.
 *
 * Perubahan data diberitahukan lewat penomoran versi sederhana agar komponen
 * React dapat menggambar ulang (useSyncExternalStore).
 */
import { createStore, get, set, del } from 'idb-keyval';
import { useSyncExternalStore } from 'react';
import type { EntriOutbox, ProfilPengguna, PullData } from './types';

const KUNCI = {
  deviceId: 'nextara-pwa:device-id',
  token: 'nextara-pwa:token',
  profil: 'nextara-pwa:profil',
  perangkatId: 'nextara-pwa:perangkat-id',
  kedaluwarsa: 'nextara-pwa:kedaluwarsa-at',
  pemilik: 'nextara-pwa:pemilik-user-id',
} as const;

export function buatUuid(): string {
  if (typeof crypto !== 'undefined' && 'randomUUID' in crypto) return crypto.randomUUID();
  // Cadangan UUID v4 manual untuk konteks lama.
  return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, (c) => {
    const r = (Math.random() * 16) | 0;
    const v = c === 'x' ? r : (r & 0x3) | 0x8;
    return v.toString(16);
  });
}

/** device_id tetap per pemasangan browser (dikirim di header & payload login). */
export function deviceId(): string {
  let id = localStorage.getItem(KUNCI.deviceId);
  if (!id) {
    id = buatUuid();
    localStorage.setItem(KUNCI.deviceId, id);
  }
  return id;
}

export interface Sesi {
  token: string;
  profil: ProfilPengguna;
  perangkatId: string | null;
}

export function bacaSesi(): Sesi | null {
  const token = localStorage.getItem(KUNCI.token);
  const profilMentah = localStorage.getItem(KUNCI.profil);
  if (!token || !profilMentah) return null;
  try {
    return {
      token,
      profil: JSON.parse(profilMentah) as ProfilPengguna,
      perangkatId: localStorage.getItem(KUNCI.perangkatId),
    };
  } catch {
    return null;
  }
}

export function simpanSesi(token: string, profil: ProfilPengguna, perangkatId: string | null): void {
  localStorage.setItem(KUNCI.token, token);
  localStorage.setItem(KUNCI.profil, JSON.stringify(profil));
  if (perangkatId) localStorage.setItem(KUNCI.perangkatId, perangkatId);
  localStorage.setItem(KUNCI.pemilik, profil.id);
}

export function simpanProfil(profil: ProfilPengguna): void {
  localStorage.setItem(KUNCI.profil, JSON.stringify(profil));
}

/** Profil terakhir yang tersimpan (tetap ada setelah logout, untuk isi awal username). */
export function profilTersimpan(): ProfilPengguna | null {
  const mentah = localStorage.getItem(KUNCI.profil);
  if (!mentah) return null;
  try {
    return JSON.parse(mentah) as ProfilPengguna;
  } catch {
    return null;
  }
}

/** Hapus token saja (sesi berakhir / logout) — outbox TIDAK ikut dihapus. */
export function hapusToken(): void {
  localStorage.removeItem(KUNCI.token);
  localStorage.removeItem(KUNCI.perangkatId);
}

export function pemilikUserId(): string | null {
  return localStorage.getItem(KUNCI.pemilik);
}

/* ------------------------------------------------------------------ */
/* IndexedDB: snapshot pull + outbox                                   */
/* ------------------------------------------------------------------ */

const idbStore = createStore('nextara-pwa-petugas', 'data');

type Pendengar = () => void;
const pendengar = new Set<Pendengar>();
let versi = 0;

function beritahu(): void {
  versi++;
  for (const fn of pendengar) fn();
}

export function berlangganan(fn: Pendengar): () => void {
  pendengar.add(fn);
  return () => pendengar.delete(fn);
}

/** Hook: komponen menggambar ulang setiap data lokal berubah. */
export function useVersiData(): number {
  return useSyncExternalStore(
    (cb) => berlangganan(cb),
    () => versi,
    () => versi,
  );
}

class DataLokal {
  pull: PullData | null = null;
  pullAt: string | null = null;
  outbox: EntriOutbox[] = [];
  siap = false;

  async muat(): Promise<void> {
    const [pull, pullAt, outbox] = await Promise.all([
      get<PullData>('pull', idbStore),
      get<string>('pull-at', idbStore),
      get<EntriOutbox[]>('outbox', idbStore),
    ]);
    this.pull = pull ?? null;
    this.pullAt = pullAt ?? null;
    this.outbox = outbox ?? [];
    this.siap = true;
    beritahu();
  }

  async simpanPull(data: PullData): Promise<void> {
    this.pull = data;
    this.pullAt = new Date().toISOString();
    await Promise.all([set('pull', data, idbStore), set('pull-at', this.pullAt, idbStore)]);
    beritahu();
  }

  async simpanOutbox(entri: EntriOutbox[]): Promise<void> {
    this.outbox = entri;
    await set('outbox', entri, idbStore);
    beritahu();
  }

  /** Kosongkan data lapangan (ganti pengguna tanpa sisa outbox). */
  async kosongkan(): Promise<void> {
    this.pull = null;
    this.pullAt = null;
    this.outbox = [];
    await Promise.all([del('pull', idbStore), del('pull-at', idbStore), del('outbox', idbStore)]);
    beritahu();
  }
}

export const dataLokal = new DataLokal();
