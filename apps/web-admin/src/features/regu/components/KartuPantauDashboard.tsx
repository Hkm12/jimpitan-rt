import { Link } from 'react-router';
import { AngkaAnimasi } from '@/components/ui/AngkaAnimasi';
import { Card } from '@/components/ui/Card';
import { StatusBadge } from '@/components/ui/StatusBadge';
import { formatHariPendek, formatRupiah } from '@/lib/format';
import { usePantau } from '../api';
import { ProgresRumah } from './KartuRegu';

/** Kartu Dashboard: ringkasan regu pada tanggal penarikan default + tautan ke halaman Pantau. */
export function KartuPantauDashboard() {
  const { data } = usePantau({}, false);
  const regu = data?.regu ?? [];
  return (
    <Card
      judul={<span>Penarikan per regu {data?.tanggal && <span className="font-normal text-slate-500">· {formatHariPendek(data.tanggal)}</span>}</span>}
      aksi={
        <Link to="/pantau" className="text-sm font-medium text-brand-700 hover:underline">
          Pantau penarikan ›
        </Link>
      }
    >
      {regu.length === 0 ? (
        <p className="p-4 text-sm text-slate-500">
          {data ? 'Belum ada regu terjadwal pada periode ini.' : 'Memuat…'} Buka <Link to="/pantau" className="font-medium text-brand-700 hover:underline">Pantau Penarikan</Link> untuk
          melihat rumah sudah/belum ditarik dan total uang tiap regu secara langsung.
        </p>
      ) : (
        <ul className="grid grid-cols-1 divide-y divide-slate-100 sm:grid-cols-2 sm:divide-y-0 xl:grid-cols-4">
          {regu.map((r) => (
            <li key={r.regu.zona?.id ?? 'tanpa-zona'} className="min-w-0 p-4">
              <div className="flex items-center justify-between gap-2">
                <p className="truncate text-sm font-medium text-slate-700">Regu {r.regu.nama}</p>
                <StatusBadge status={r.regu.status} />
              </div>
              <p className="mt-1 text-xl font-semibold tabular-nums">
                <AngkaAnimasi nilai={r.ringkasan.total_diterima} format={formatRupiah} />
              </p>
              <ProgresRumah sudah={r.ringkasan.sudah_ditarik} total={r.ringkasan.jumlah_rumah} className="mt-2" />
              <p className="mt-1 text-xs text-slate-500">
                {r.ringkasan.sudah_ditarik}/{r.ringkasan.jumlah_rumah} rumah · {r.ringkasan.anggota_total} petugas
              </p>
            </li>
          ))}
        </ul>
      )}
    </Card>
  );
}
