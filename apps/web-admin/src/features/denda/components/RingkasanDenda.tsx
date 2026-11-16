import { Link } from 'react-router';
import { KartuStatistik } from '@/components/ui/Card';
import { formatAngka, formatRupiah } from '@/lib/format';
import type { RingkasanDenda as Ringkasan } from '../types';

/** Ringkasan denda: jumlah & total belum dibayar, total lunas. */
export function RingkasanDenda({ data }: { data: Ringkasan | undefined }) {
  return (
    <div className="mb-5 grid grid-cols-1 gap-3 sm:grid-cols-3">
      <KartuStatistik label="Denda belum dibayar" nilai={data ? formatAngka(data.jumlah_belum_dibayar) : '-'} keterangan="Jumlah denda yang masih ditagih" />
      <KartuStatistik label="Total belum dibayar" nilai={formatRupiah(data?.total_belum_dibayar)} nada={data?.total_belum_dibayar ? 'negatif' : 'netral'} />
      <KartuStatistik label="Total lunas" nilai={formatRupiah(data?.total_lunas)} nada="positif" keterangan={<Link to="/kas?buku=denda" className="text-brand-700 hover:underline">Sudah masuk Kas Denda ›</Link>} />
    </div>
  );
}
