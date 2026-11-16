export interface QrRumah {
  id: string;
  rumah_id: string;
  versi: number;
  status: 'aktif' | 'dicabut';
  /** Isi QR (`JRT1:<token>`) hanya ada untuk QR aktif. */
  isi_qr: string | null;
  dicetak_at: string | null;
  dicabut_at: string | null;
  alasan_cabut: string | null;
  created_at: string;
}

export interface LabelQr {
  qr_id: string;
  rumah_id: string;
  kode_rumah: string;
  alamat: string;
  zona: string | null;
  versi: number;
  isi_qr: string;
  dicetak_at: string | null;
}

export interface DataLabel {
  rt: string;
  label: LabelQr[];
}
