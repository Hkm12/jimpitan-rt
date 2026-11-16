/**
 * HTTP client Web Admin.
 *
 * - Autentikasi cookie sesi Sanctum SPA (A-62): `GET /sanctum/csrf-cookie` lalu header
 *   `X-XSRF-TOKEN` diisi otomatis oleh axios dari cookie `XSRF-TOKEN`.
 * - Semua path relatif (disajikan dari domain yang sama dengan API).
 * - Galat dipetakan ke {@link ApiError} dari format `{ error: { kode, pesan, detail } }`.
 */
import axios, { AxiosError, type AxiosRequestConfig, type AxiosResponse, type InternalAxiosRequestConfig } from 'axios';
import type { BodyGalat, DetailGalat, Paginasi } from '@/types/api';

export const BASE_API = '/api/v1/admin';

export class ApiError extends Error {
  readonly status: number;
  readonly kode: string;
  readonly pesan: string;
  readonly detail: DetailGalat;
  /** Isi `data` bila server mengirim galat dalam bentuk `{ data }` (mis. impor CSV 422). */
  readonly data: unknown;

  constructor(status: number, kode: string, pesan: string, detail: DetailGalat = {}, data?: unknown) {
    super(pesan);
    this.name = 'ApiError';
    this.status = status;
    this.kode = kode;
    this.pesan = pesan;
    this.detail = detail;
    this.data = data;
  }

  /** Pesan galat pertama untuk sebuah field, bila ada. */
  galatField(field: string): string | undefined {
    return this.detail[field]?.[0];
  }
}

const PESAN_STATUS: Record<number, string> = {
  400: 'Permintaan tidak valid.',
  401: 'Sesi Anda berakhir. Silakan login kembali.',
  403: 'Anda tidak memiliki akses untuk tindakan ini.',
  404: 'Data tidak ditemukan.',
  409: 'Tindakan tidak dapat dilakukan pada kondisi data saat ini.',
  413: 'Berkas terlalu besar.',
  419: 'Sesi kedaluwarsa. Silakan login kembali.',
  422: 'Data yang dikirim tidak valid.',
  429: 'Terlalu banyak percobaan. Coba lagi sebentar lagi.',
  500: 'Terjadi kesalahan pada server.',
  502: 'Server tidak dapat dihubungi.',
  503: 'Layanan sedang tidak tersedia.',
};

function apakahBodyGalat(x: unknown): x is BodyGalat {
  return (
    typeof x === 'object' &&
    x !== null &&
    'error' in x &&
    typeof (x as BodyGalat).error === 'object' &&
    (x as BodyGalat).error !== null &&
    typeof (x as BodyGalat).error.kode === 'string'
  );
}

/** Mengubah galat apa pun (axios, jaringan, lainnya) menjadi {@link ApiError}. */
export function keApiError(err: unknown): ApiError {
  if (err instanceof ApiError) return err;

  if (axios.isAxiosError(err)) {
    const res = err.response;
    if (!res) {
      if (err.code === AxiosError.ERR_CANCELED) return new ApiError(0, 'DIBATALKAN', 'Permintaan dibatalkan.');
      return new ApiError(0, 'JARINGAN', 'Tidak dapat terhubung ke server. Periksa koneksi Anda.');
    }
    const body = res.data as unknown;
    if (apakahBodyGalat(body)) {
      return new ApiError(res.status, body.error.kode, body.error.pesan, body.error.detail ?? {});
    }
    const data = typeof body === 'object' && body !== null && 'data' in body ? (body as { data: unknown }).data : undefined;
    return new ApiError(res.status, `HTTP_${res.status}`, PESAN_STATUS[res.status] ?? `Kesalahan HTTP ${res.status}.`, {}, data);
  }

  if (err instanceof Error) return new ApiError(0, 'KESALAHAN_KLIEN', err.message);
  return new ApiError(0, 'KESALAHAN_KLIEN', 'Terjadi kesalahan yang tidak diketahui.');
}

/** Opsi tambahan per request. */
declare module 'axios' {
  interface AxiosRequestConfig {
    /** Jangan picu penanganan sesi global (401/419/wajib ganti password). Dipakai untuk login. */
    lewatiPenangananSesi?: boolean;
    /** Penanda internal: request sudah diulang setelah 419. */
    _diulang?: boolean;
  }
}

type PenanganSesi = {
  /** Dipanggil saat sesi tidak valid (401/419) — aplikasi kembali ke halaman login. */
  sesiBerakhir?: (galat: ApiError) => void;
  /** Dipanggil saat server menolak karena wajib ganti password (403 WAJIB_GANTI_PASSWORD). */
  wajibGantiPassword?: () => void;
};

const penangan: PenanganSesi = {};

export function aturPenanganSesi(p: PenanganSesi): void {
  penangan.sesiBerakhir = p.sesiBerakhir;
  penangan.wajibGantiPassword = p.wajibGantiPassword;
}

export const http = axios.create({
  baseURL: BASE_API,
  withCredentials: true,
  withXSRFToken: true,
  xsrfCookieName: 'XSRF-TOKEN',
  xsrfHeaderName: 'X-XSRF-TOKEN',
  headers: {
    Accept: 'application/json',
    'X-Requested-With': 'XMLHttpRequest',
  },
});

/** Mengambil cookie CSRF Sanctum. Wajib sebelum login. */
export async function ambilCookieCsrf(): Promise<void> {
  await axios.get('/sanctum/csrf-cookie', {
    withCredentials: true,
    headers: { Accept: 'application/json', 'X-Requested-With': 'XMLHttpRequest' },
  });
}

http.interceptors.response.use(
  (res) => res,
  async (err: unknown) => {
    // Respons galat untuk request `responseType: 'blob'` datang sebagai Blob JSON: baca dulu.
    if (axios.isAxiosError(err) && typeof Blob !== 'undefined' && err.response?.data instanceof Blob) {
      try {
        err.response.data = JSON.parse(await err.response.data.text()) as unknown;
      } catch {
        // biarkan apa adanya
      }
    }
    const galat = keApiError(err);
    const config = axios.isAxiosError(err) ? (err.config as InternalAxiosRequestConfig | undefined) : undefined;

    if (config && !config.lewatiPenangananSesi) {
      // 419: token CSRF kedaluwarsa → ambil ulang cookie lalu ulangi sekali.
      if (galat.status === 419 && !config._diulang) {
        try {
          await ambilCookieCsrf();
          return await http.request({ ...config, _diulang: true });
        } catch (ulang) {
          const galatUlang = keApiError(ulang);
          if (galatUlang.status === 401 || galatUlang.status === 419) penangan.sesiBerakhir?.(galatUlang);
          throw galatUlang;
        }
      }
      if (galat.status === 401 || galat.status === 419) {
        penangan.sesiBerakhir?.(galat);
      } else if (galat.status === 403 && galat.kode === 'WAJIB_GANTI_PASSWORD') {
        penangan.wajibGantiPassword?.();
      }
    }
    throw galat;
  },
);

type NilaiParam = string | number | boolean | null | undefined | Array<string | number>;

/** Membuang parameter kosong dan mengubah boolean menjadi 1/0 (aturan `boolean` Laravel). */
export function bersihkanParam(param: Record<string, NilaiParam> = {}): Record<string, string | number | Array<string | number>> {
  const hasil: Record<string, string | number | Array<string | number>> = {};
  for (const [k, v] of Object.entries(param)) {
    if (v === undefined || v === null || v === '') continue;
    if (Array.isArray(v)) {
      if (v.length > 0) hasil[k] = v;
      continue;
    }
    hasil[k] = typeof v === 'boolean' ? (v ? 1 : 0) : v;
  }
  return hasil;
}

export type ParamQuery = Record<string, NilaiParam>;

/** GET yang mengembalikan isi `data`. */
export async function ambil<T>(url: string, param?: ParamQuery, config?: AxiosRequestConfig): Promise<T> {
  const res = await http.get<{ data: T }>(url, { ...config, params: bersihkanParam(param) });
  return res.data.data;
}

/** GET daftar berpaginasi: `{ data, meta }`. */
export async function ambilPaginasi<T>(url: string, param?: ParamQuery): Promise<Paginasi<T>> {
  const res = await http.get<Paginasi<T>>(url, { params: bersihkanParam(param) });
  return res.data;
}

/** Mengambil semua halaman (maks. `batasHalaman`) dari endpoint berpaginasi. */
export async function ambilSemua<T>(url: string, param?: ParamQuery, batasHalaman = 20): Promise<T[]> {
  const hasil: T[] = [];
  for (let halaman = 1; halaman <= batasHalaman; halaman++) {
    const res = await ambilPaginasi<T>(url, { ...param, halaman, per_halaman: 100 });
    hasil.push(...res.data);
    if (halaman >= res.meta.total_halaman) break;
  }
  return hasil;
}

/** POST/PUT/DELETE yang mengembalikan isi `data` (null untuk 204). */
export async function kirim<T>(method: 'post' | 'put' | 'delete', url: string, body?: unknown): Promise<T> {
  const res: AxiosResponse<{ data: T } | null | ''> = await http.request({ method, url, data: body });
  if (res.status === 204 || !res.data) return null as T;
  return res.data.data;
}

/** Mengambil nama berkas dari header Content-Disposition. */
export function namaBerkasDariHeader(header: string | undefined, cadangan: string): string {
  if (!header) return cadangan;
  const utf = /filename\*=UTF-8''([^;]+)/i.exec(header);
  if (utf) return decodeURIComponent(utf[1].replace(/"/g, ''));
  const biasa = /filename="?([^";]+)"?/i.exec(header);
  return biasa ? biasa[1] : cadangan;
}

/** Memicu unduhan berkas di browser dari Blob. */
export function simpanBlob(blob: Blob, nama: string): void {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = nama;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

/** Mengunduh berkas dari API (mis. CSV laporan, lampiran kas) dengan cookie sesi. */
export async function unduhBerkas(url: string, param: ParamQuery | undefined, namaCadangan: string): Promise<void> {
  const res = await http.get<Blob>(url, { params: bersihkanParam(param), responseType: 'blob' });
  const nama = namaBerkasDariHeader(res.headers['content-disposition'] as string | undefined, namaCadangan);
  simpanBlob(res.data, nama);
}
