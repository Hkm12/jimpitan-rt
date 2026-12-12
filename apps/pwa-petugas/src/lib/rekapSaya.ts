/**
 * Label status untuk layar Rekap Saya — port `StatusKehadiran` dan
 * `StatusDenda` dari aplikasi Android (K-39).
 */

export const LABEL_STATUS_KEHADIRAN: Record<string, string> = {
  hadir: 'Hadir',
  tidak_hadir: 'Tidak hadir',
  dibatalkan: 'Jadwal dibatalkan',
  akan_datang: 'Akan datang',
};

export const LABEL_STATUS_DENDA: Record<string, string> = {
  belum_dibayar: 'Belum dibayar',
  lunas: 'Lunas',
  dibebaskan: 'Dibebaskan',
};

export function labelStatusKehadiran(status: string): string {
  return LABEL_STATUS_KEHADIRAN[status] ?? status;
}

export function labelStatusDenda(status: string): string {
  return LABEL_STATUS_DENDA[status] ?? status;
}
