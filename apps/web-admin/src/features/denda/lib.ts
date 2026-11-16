import type { NadaBadge } from '@/components/ui/Badge';
import type { StatusDenda } from './types';

/** Label & warna status denda. */
export const STATUS_DENDA: Record<StatusDenda, [string, NadaBadge]> = {
  belum_dibayar: ['Belum dibayar', 'merah'],
  lunas: ['Lunas', 'hijau'],
  dibebaskan: ['Dibebaskan', 'abu'],
};
