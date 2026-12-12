import type { StatusLunasBulanan, TunggakanBulanan } from '@/features/lunas/types';

export interface MingguLaporan {
  periode_id: string;
  label: string;
  tanggal_mulai: string;
  tanggal_sabtu: string;
}

export interface SabtuZona {
  periode_id: string;
  label: string;
  tanggal_sabtu: string;
  petugas_bertugas: string[];
  petugas_mencatat: string[];
  total_terkumpul: number;
  rumah_tercatat: number;
}

export interface BarisRumahBulanan {
  rumah: {
    id: string;
    kode_rumah: string;
    alamat: string;
    nomor_rumah: string | null;
    nama_kepala_keluarga: string | null;
  };
  sel: Array<{ periode_id: string; nominal: number | null; petugas: string | null }>;
  target: number;
  saldo_awal: number;
  terbayar_bulan_ini: number;
  total: number;
  kurang: number;
  lunas: boolean;
  status: StatusLunasBulanan;
  tunggakan: TunggakanBulanan[];
  keterangan: string[];
}

export interface ZonaLaporanBulanan {
  zona: { id: string; nama: string; urutan: number };
  ringkasan: {
    total_rumah: number;
    jumlah_lunas: number;
    target_total: number;
    terkumpul: number;
    tunggakan_total: number;
  };
  sabtu: SabtuZona[];
  rumah: BarisRumahBulanan[];
}

export interface LaporanBulanan {
  tahun: number;
  bulan: number;
  target: number;
  minggu: MingguLaporan[];
  zona: ZonaLaporanBulanan[];
}
