/**
 * Klien API mobile — port `DioJimpitanApi` aplikasi Android ke fetch:
 * - Header `X-Device-Id` di semua request; `Authorization: Bearer` bila ada token.
 * - Galat dipetakan dari format ApiResponse backend `{ error: { kode, pesan, detail } }`.
 * - 401 (selain login gagal) dan 403 WAJIB_GANTI_PASSWORD/AKUN_NONAKTIF memanggil
 *   penangan sesi yang didaftarkan App — tanpa menghapus outbox.
 */
import { isoWib } from './format';
import { bacaSesi, deviceId } from './store';
import type {
  BerandaData,
  DendaResponsData,
  HasilLogin,
  HasilPushBatch,
  ItemPush,
  ProfilPengguna,
  PullData,
  ReguResponsData,
  RekapRespons,
  RekapSayaData,
} from './types';

export class GalatJaringan extends Error {
  constructor(pesan = 'Tidak dapat terhubung ke server. Periksa koneksi internet.') {
    super(pesan);
    this.name = 'GalatJaringan';
  }
}

export class GalatServer extends Error {
  constructor(
    readonly status: number,
    readonly kode: string,
    pesan: string,
    readonly detail: Record<string, unknown> | null = null,
  ) {
    super(pesan);
    this.name = 'GalatServer';
  }

  /** Sesi tidak berlaku lagi — kembali ke login tanpa menghapus outbox. */
  get sesiBerakhir(): boolean {
    return this.status === 401 && this.kode !== 'LOGIN_GAGAL';
  }

  /** Akun harus ganti password dulu atau sudah dinonaktifkan. */
  get perluTindakanAkun(): boolean {
    return this.status === 403 && (this.kode === 'WAJIB_GANTI_PASSWORD' || this.kode === 'AKUN_NONAKTIF');
  }

  /** Galat sementara di sisi server (5xx / 429). */
  get sementara(): boolean {
    return this.status >= 500 || this.status === 429;
  }

  /** Pesan validasi pertama untuk sebuah field (galat 422). */
  galatField(field: string): string | null {
    const daftar = this.detail?.[field];
    return Array.isArray(daftar) && daftar.length > 0 ? String(daftar[0]) : null;
  }
}

const BASIS = (import.meta.env.VITE_API_BASE_URL ?? '/api/v1').replace(/\/+$/, '');
const BATAS_WAKTU_MS = 30_000;

let penanganSesi: ((galat: GalatServer) => void) | null = null;

/** Daftarkan reaksi App terhadap galat sesi (401 / wajib ganti password). */
export function tetapkanPenanganSesi(fn: (galat: GalatServer) => void): void {
  penanganSesi = fn;
}

interface OpsiMinta {
  metode?: string;
  body?: unknown;
  /** Jangan kirim token & jangan picu penangan sesi (untuk login). */
  tanpaToken?: boolean;
}

async function minta<T>(path: string, opsi: OpsiMinta = {}): Promise<T> {
  const headers: Record<string, string> = {
    Accept: 'application/json',
    'X-Device-Id': deviceId(),
  };
  const sesi = bacaSesi();
  if (sesi && !opsi.tanpaToken) headers['Authorization'] = `Bearer ${sesi.token}`;
  if (opsi.body !== undefined) headers['Content-Type'] = 'application/json';

  let respons: Response;
  const kontrol = new AbortController();
  const pengatur = setTimeout(() => kontrol.abort(), BATAS_WAKTU_MS);
  try {
    respons = await fetch(`${BASIS}/mobile/${path}`, {
      method: opsi.metode ?? 'GET',
      headers,
      body: opsi.body !== undefined ? JSON.stringify(opsi.body) : undefined,
      signal: kontrol.signal,
    });
  } catch {
    throw new GalatJaringan();
  } finally {
    clearTimeout(pengatur);
  }

  let body: unknown = null;
  try {
    body = await respons.json();
  } catch {
    body = null;
  }

  if (!respons.ok) {
    const err = (body as { error?: { kode?: unknown; pesan?: unknown; detail?: unknown } } | null)
      ?.error;
    const galat = new GalatServer(
      respons.status,
      typeof err?.kode === 'string' ? err.kode : `HTTP_${respons.status}`,
      typeof err?.pesan === 'string' ? err.pesan : `Server mengembalikan status ${respons.status}.`,
      err?.detail && typeof err.detail === 'object'
        ? (err.detail as Record<string, unknown>)
        : null,
    );
    if ((galat.sesiBerakhir || galat.perluTindakanAkun) && !opsi.tanpaToken) {
      penanganSesi?.(galat);
    }
    throw galat;
  }

  return (body as { data: T }).data;
}

/** Nama perangkat ringkas dari user agent, untuk kolom nama_perangkat di server. */
export function namaPerangkat(): string {
  const ua = navigator.userAgent;
  const os = /iphone|ipad|ipod/i.test(ua)
    ? 'iPhone/iPad'
    : /android/i.test(ua)
      ? 'Android'
      : /macintosh/i.test(ua)
        ? 'Mac'
        : /windows/i.test(ua)
          ? 'Windows'
          : 'Peramban';
  const peramban = /edg/i.test(ua)
    ? 'Edge'
    : /chrome|crios/i.test(ua)
      ? 'Chrome'
      : /safari/i.test(ua)
        ? 'Safari'
        : /firefox|fxios/i.test(ua)
          ? 'Firefox'
          : 'Web';
  return `PWA · ${os} ${peramban}`;
}

export const api = {
  login(username: string, password: string, paksa = false): Promise<HasilLogin> {
    return minta<HasilLogin>('auth/login', {
      metode: 'POST',
      tanpaToken: true,
      body: {
        username,
        password,
        device_id: deviceId(),
        nama_perangkat: namaPerangkat(),
        // versi_aplikasi sengaja tidak dikirim: gerbang versi minimum backend
        // ditujukan untuk aplikasi Android; mengirim versi PWA berisiko ditolak 426.
        ...(paksa ? { paksa: true } : {}),
      },
    });
  },

  logout(): Promise<unknown> {
    return minta('auth/logout', { metode: 'POST' });
  },

  saya(): Promise<ProfilPengguna> {
    return minta<ProfilPengguna>('auth/saya');
  },

  gantiPassword(passwordLama: string, passwordBaru: string): Promise<ProfilPengguna> {
    return minta<ProfilPengguna>('auth/password', {
      metode: 'PUT',
      body: {
        password_lama: passwordLama,
        password_baru: passwordBaru,
        password_baru_confirmation: passwordBaru,
      },
    });
  },

  beranda(): Promise<BerandaData> {
    return minta<BerandaData>('beranda');
  },

  /** Pull snapshot penuh (tanpa cursor) — jendela server 35 hari, cukup untuk PWA. */
  pull(): Promise<PullData> {
    return minta<PullData>('sync/pull');
  },

  push(batchId: string, items: ItemPush[]): Promise<HasilPushBatch> {
    return minta<HasilPushBatch>('sync/push', {
      metode: 'POST',
      body: { batch_id: batchId, dikirim_at_perangkat: isoWib(new Date()), items },
    });
  },

  absenMasuk(id: string, jadwalId: string): Promise<unknown> {
    return minta('absensi/masuk', {
      metode: 'POST',
      body: { id, jadwal_id: jadwalId, waktu_perangkat: isoWib(new Date()) },
    });
  },

  absenPulang(id: string, jadwalId: string): Promise<unknown> {
    return minta('absensi/pulang', {
      metode: 'POST',
      body: { id, jadwal_id: jadwalId, waktu_perangkat: isoWib(new Date()) },
    });
  },

  rekap(tugasId: string): Promise<RekapRespons> {
    return minta<RekapRespons>(`tugas/${tugasId}/rekap`);
  },

  serahkan(
    tugasId: string,
    isi: { uang_diserahkan: number; jumlah_pencatatan: number; catatan?: string | null },
  ): Promise<RekapRespons> {
    return minta<RekapRespons>(`tugas/${tugasId}/serahkan`, {
      metode: 'POST',
      body: {
        uang_diserahkan: isi.uang_diserahkan,
        jumlah_pencatatan: isi.jumlah_pencatatan,
        catatan: isi.catatan ?? null,
      },
    });
  },

  /** Rekap absensi & tunggakan denda milik sendiri (K-39) — online saja. */
  rekapSaya(): Promise<RekapSayaData> {
    return minta<RekapSayaData>('rekap-saya');
  },

  /** Daftar denda milik sendiri (maks 50 terakhir) — online saja. */
  denda(): Promise<DendaResponsData> {
    return minta<DendaResponsData>('denda');
  },

  /** Ringkasan regu untuk satu tugas (K-36) — online saja. */
  regu(tugasId: string): Promise<ReguResponsData> {
    return minta<ReguResponsData>(`tugas/${tugasId}/regu`);
  },
};
