import { labelDariKode } from '@/lib/format';
import { Badge, type NadaBadge } from './Badge';
import { STATUS } from './status';

export function StatusBadge({ status }: { status: string | null | undefined }) {
  if (!status) return <span className="text-slate-400">-</span>;
  const [label, nada] = STATUS[status] ?? [labelDariKode(status), 'abu' as NadaBadge];
  return <Badge nada={nada}>{label}</Badge>;
}

export function JenisKasBadge({ jenis }: { jenis: string }) {
  return <Badge nada={jenis === 'masuk' ? 'hijau' : 'merah'}>{jenis === 'masuk' ? 'Masuk' : 'Keluar'}</Badge>;
}

export function AktifBadge({ aktif }: { aktif: boolean }) {
  return <Badge nada={aktif ? 'hijau' : 'abu'}>{aktif ? 'Aktif' : 'Nonaktif'}</Badge>;
}
