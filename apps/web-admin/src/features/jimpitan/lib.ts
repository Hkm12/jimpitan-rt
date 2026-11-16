import { formatTanggal } from '@/lib/format';
import type { Periode } from './types';

export function labelPeriode(p: Periode): string {
  return `${p.kode} (${formatTanggal(p.tanggal_mulai)} – ${formatTanggal(p.tanggal_selesai)})${p.status === 'ditutup' ? ' · ditutup' : ''}`;
}
