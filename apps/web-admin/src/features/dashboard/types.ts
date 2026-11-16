export interface DataDashboard {
  waktu_server: string;
  kas: {
    total_masuk: number;
    total_keluar: number;
    saldo: number;
    masuk_bulan_ini: number;
    keluar_bulan_ini: number;
  };
  /** Kas denda petugas, terpisah dari kas RT (K-38). */
  kas_denda?: { total_masuk: number; total_keluar: number; saldo: number };
  periode_berjalan: null | {
    periode: { id: string; kode: string; status: string };
    rumah_aktif: number;
    rumah_tercatat: number;
    total_diterima: number;
    per_status: Record<string, number>;
  };
  perlu_tindakan: {
    tugas_menunggu_verifikasi: number;
    absensi_perlu_tinjauan: number;
    pencatatan_konflik: number;
    kas_draft: number;
    denda_belum_dibayar?: number;
    total_denda_belum_dibayar?: number;
  };
  tren: Array<{ kode: string; rumah_tercatat: number; total_diterima: number }>;
}
