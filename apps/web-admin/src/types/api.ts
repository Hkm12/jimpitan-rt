/** Tipe global respons API (docs/05-api-konvensi.md §3). */

export interface MetaPaginasi {
  halaman: number;
  per_halaman: number;
  total: number;
  total_halaman: number;
}

export interface Paginasi<T> {
  data: T[];
  meta: MetaPaginasi;
}

export interface RespData<T> {
  data: T;
}

/** Galat per field: { nama_field: ["pesan 1", ...] } */
export type DetailGalat = Record<string, string[]>;

export interface BodyGalat {
  error: {
    kode: string;
    pesan: string;
    detail?: DetailGalat;
  };
}

/** Parameter umum daftar berpaginasi. */
export interface ParamPaginasi {
  halaman?: number;
  per_halaman?: number;
}

/** Referensi ringkas yang sering muncul di respons. */
export interface RefPetugas {
  id: string;
  kode_petugas: string;
  nama: string | null;
}

export interface RefZona {
  id: string;
  nama: string;
}
