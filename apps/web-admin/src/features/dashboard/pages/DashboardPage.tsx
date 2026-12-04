import type { ReactNode } from 'react';
import { Link } from 'react-router';
import { AngkaAnimasi } from '@/components/ui/AngkaAnimasi';
import { Card, KartuStatistik } from '@/components/ui/Card';
import { PageHeader } from '@/components/ui/PageHeader';
import { Memuat } from '@/components/ui/Spinner';
import { KeadaanGalat } from '@/components/ui/States';
import { StatusBadge } from '@/components/ui/StatusBadge';
import { LABEL_STATUS } from '@/components/ui/status';
import { cn } from '@/lib/cn';
import { formatAngka, formatRupiah, formatWaktu } from '@/lib/format';
import { KartuPantauDashboard } from '@/features/regu/components/KartuPantauDashboard';
import { useDashboard } from '../api';
import { GrafikTren } from '../components/GrafikTren';
import type { DataDashboard } from '../types';

const WARNA_STATUS: Record<string, string> = {
  terkumpul: 'bg-emerald-600',
  sebagian: 'bg-amber-500',
  belum_bayar: 'bg-red-600',
  tidak_ada_penghuni: 'bg-slate-400',
};

function ProgresPeriode({ p }: { p: NonNullable<DataDashboard['periode_berjalan']> }) {
  const persen = p.rumah_aktif > 0 ? Math.round((p.rumah_tercatat / p.rumah_aktif) * 100) : 0;
  const total = Object.values(p.per_status).reduce((a, b) => a + b, 0);
  return (
    <div className="space-y-4 p-4">
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <p className="text-sm text-slate-600">
          <span className="text-2xl font-semibold text-slate-900 tabular-nums">
            <AngkaAnimasi nilai={p.rumah_tercatat} />
          </span>{' '}
          / {formatAngka(p.rumah_aktif)} rumah tercatat
        </p>
        <p className="text-sm text-slate-600">
          Terkumpul{' '}
          <span className="font-semibold text-slate-900">
            <AngkaAnimasi nilai={p.total_diterima} format={formatRupiah} />
          </span>
        </p>
      </div>
      <div>
        <div className="h-2.5 w-full overflow-hidden rounded-full bg-slate-100" role="progressbar" aria-valuenow={persen} aria-valuemin={0} aria-valuemax={100} aria-label="Progres pencatatan">
          <div className="h-full rounded-full bg-brand-600 transition-[width] duration-700 ease-out" style={{ width: `${Math.min(persen, 100)}%` }} />
        </div>
        <p className="mt-1 text-xs text-slate-500">{persen}% rumah aktif sudah dicatat</p>
      </div>
      <div>
        <p className="mb-2 text-xs font-medium text-slate-500 uppercase">Sebaran status</p>
        {total > 0 && (
          <div className="mb-3 flex h-2.5 w-full gap-0.5 overflow-hidden rounded-full">
            {Object.entries(p.per_status)
              .filter(([, n]) => n > 0)
              .map(([s, n]) => (
                <div key={s} className={cn('h-full transition-[width] duration-500 ease-out', WARNA_STATUS[s] ?? 'bg-slate-300')} style={{ width: `${(n / total) * 100}%` }} title={`${LABEL_STATUS(s)}: ${n}`} />
              ))}
          </div>
        )}
        <ul className="grid grid-cols-2 gap-2 text-sm">
          {Object.entries(p.per_status).map(([s, n]) => (
            <li key={s} className="flex items-center justify-between gap-2 rounded-md bg-slate-50 px-3 py-2">
              <span className="flex items-center gap-2 text-slate-600">
                <span className={cn('h-2.5 w-2.5 rounded-full', WARNA_STATUS[s] ?? 'bg-slate-300')} aria-hidden="true" />
                {LABEL_STATUS(s)}
              </span>
              <span className="font-semibold tabular-nums">{formatAngka(n)}</span>
            </li>
          ))}
        </ul>
      </div>
      <Link to={`/jimpitan/${p.periode.id}`} className="inline-block text-sm font-medium text-brand-700 hover:underline">
        Lihat detail periode ›
      </Link>
    </div>
  );
}

function KartuTindakan({ label, jumlah, ke, keterangan }: { label: string; jumlah: number; ke: string; keterangan: ReactNode }) {
  const ada = jumlah > 0;
  return (
    <Link
      to={ke}
      className={cn(
        'group flex items-center justify-between gap-3 rounded-lg border p-4 transition-colors',
        ada ? 'border-amber-300 bg-amber-50 hover:bg-amber-100' : 'border-slate-200 bg-white hover:bg-slate-50',
      )}
    >
      <div className="min-w-0">
        <p className={cn('text-sm font-medium', ada ? 'text-amber-900' : 'text-slate-700')}>{label}</p>
        <p className="text-xs text-slate-500">{keterangan}</p>
      </div>
      <span className={cn('text-2xl font-semibold tabular-nums', ada ? 'text-amber-700' : 'text-slate-400')}>
        <AngkaAnimasi nilai={jumlah} />
      </span>
    </Link>
  );
}

export default function DashboardPage() {
  const { data, isPending, error, refetch } = useDashboard();

  if (isPending) return <Memuat />;
  if (error) return <KeadaanGalat galat={error} onUlang={() => void refetch()} />;

  const t = data.perlu_tindakan;
  const p = data.periode_berjalan;
  const kaitanKonflik = p ? `/jimpitan/${p.periode.id}?status_data=konflik` : '/jimpitan';

  return (
    <>
      <PageHeader judul="Dashboard" deskripsi={`Diperbarui ${formatWaktu(data.waktu_server)}`} />

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <KartuStatistik label="Saldo kas RT" nilai={formatRupiah(data.kas.saldo)} angka={data.kas.saldo} formatNilai={formatRupiah} keterangan="Dari transaksi terverifikasi" nada={data.kas.saldo < 0 ? 'negatif' : 'netral'} />
        <KartuStatistik label="Kas masuk bulan ini" nilai={formatRupiah(data.kas.masuk_bulan_ini)} angka={data.kas.masuk_bulan_ini} formatNilai={formatRupiah} nada="positif" />
        <KartuStatistik label="Kas keluar bulan ini" nilai={formatRupiah(data.kas.keluar_bulan_ini)} angka={data.kas.keluar_bulan_ini} formatNilai={formatRupiah} nada="negatif" />
        <Link to="/kas?buku=denda" className="block rounded-lg transition-shadow hover:shadow-md" aria-label="Kas Denda">
          <KartuStatistik
            label="Saldo kas denda"
            nilai={formatRupiah(data.kas_denda?.saldo ?? 0)}
            angka={data.kas_denda?.saldo ?? 0}
            formatNilai={formatRupiah}
            keterangan={`Terpisah dari kas RT · masuk ${formatRupiah(data.kas_denda?.total_masuk ?? 0)}`}
            nada={(data.kas_denda?.saldo ?? 0) < 0 ? 'negatif' : 'netral'}
          />
        </Link>
      </div>

      <div className="mt-6">
        <KartuPantauDashboard />
      </div>

      <h2 className="mt-8 mb-3 text-sm font-semibold text-slate-700">Perlu tindakan</h2>
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-5">
        <KartuTindakan label="Tugas menunggu verifikasi" keterangan="Setujui atau tolak hasil petugas" jumlah={t.tugas_menunggu_verifikasi} ke="/verifikasi" />
        <KartuTindakan label="Absensi perlu tinjauan" keterangan="Absensi offline belum dikonfirmasi" jumlah={t.absensi_perlu_tinjauan} ke="/absensi?status=perlu_tinjauan" />
        <KartuTindakan label="Pencatatan konflik" keterangan="Rumah dicatat lebih dari sekali" jumlah={t.pencatatan_konflik} ke={kaitanKonflik} />
        <KartuTindakan label="Kas draft" keterangan="Transaksi manual belum diverifikasi" jumlah={t.kas_draft} ke="/kas?status=draft" />
        <KartuTindakan
          label="Denda belum dibayar"
          keterangan={t.total_denda_belum_dibayar ? `Total ${formatRupiah(t.total_denda_belum_dibayar)} dari petugas tidak hadir` : 'Petugas tidak hadir pada jadwalnya'}
          jumlah={t.denda_belum_dibayar ?? 0}
          ke="/denda"
        />
      </div>

      <div className="mt-8 grid grid-cols-1 gap-4 lg:grid-cols-5">
        <Card
          className="lg:col-span-2"
          judul={
            <span className="flex items-center gap-2">
              Periode berjalan {p && <span className="font-normal text-slate-500">{p.periode.kode}</span>} {p && <StatusBadge status={p.periode.status} />}
            </span>
          }
        >
          {p ? (
            <ProgresPeriode p={p} />
          ) : (
            <div className="p-4 text-sm text-slate-500">
              Belum ada periode untuk minggu ini.{' '}
              <Link to="/jimpitan" className="font-medium text-brand-700 hover:underline">
                Buat periode
              </Link>
            </div>
          )}
        </Card>
        <Card className="lg:col-span-3" judul="Tren jimpitan terkumpul (8 periode)">
          <div className="p-4">
            <GrafikTren data={data.tren} />
          </div>
        </Card>
      </div>
    </>
  );
}
