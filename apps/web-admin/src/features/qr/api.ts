import { ambil, kirim } from '@/lib/http';
import type { DataLabel, QrRumah } from './types';

export const kunciQr = {
  semua: ['qr'] as const,
  riwayat: (rumahId: string) => ['qr', 'riwayat', rumahId] as const,
  label: (f: object) => ['qr', 'label', f] as const,
};

export const riwayatQr = (rumahId: string) => ambil<QrRumah[]>(`/rumah/${rumahId}/qr`);
/** Membuat QR baru untuk rumah; QR lama otomatis dicabut (A-51). */
export const buatQr = (rumahId: string, alasan: string | null) => kirim<QrRumah>('post', `/rumah/${rumahId}/qr`, { alasan });
export const cabutQr = (qrId: string, alasan: string) => kirim<QrRumah>('post', `/qr/${qrId}/cabut`, { alasan });
export const buatQrMassal = () => kirim<{ jumlah_dibuat: number; qr: QrRumah[] }>('post', '/qr/buat-massal');

export type FilterLabel = { zona_id?: string; rumah_id?: string[]; belum_dicetak?: boolean };
export const ambilLabel = (f: FilterLabel) => ambil<DataLabel>('/qr/label', { ...f });
export const tandaiDicetak = (qr_id: string[]) => kirim<{ jumlah: number }>('post', '/qr/tandai-dicetak', { qr_id });
