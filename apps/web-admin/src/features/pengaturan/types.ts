export type KunciPengaturan = 'rt.nama' | 'rt.alamat' | 'jimpitan.nominal_default' | 'mobile.versi_minimum';

export interface ItemPengaturan {
  kunci: KunciPengaturan;
  nilai: string | number | null;
  keterangan: string;
}
