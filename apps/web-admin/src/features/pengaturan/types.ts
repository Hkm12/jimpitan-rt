export type KunciPengaturan =
  | 'rt.nama'
  | 'rt.alamat'
  | 'jimpitan.nominal_default'
  | 'denda.tidak_hadir'
  | 'denda.berlaku_mulai'
  | 'mobile.versi_minimum';

export interface ItemPengaturan {
  kunci: KunciPengaturan;
  nilai: string | number | null;
  keterangan: string;
}
