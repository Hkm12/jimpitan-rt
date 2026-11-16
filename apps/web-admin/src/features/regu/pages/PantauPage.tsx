import { useState } from 'react';
import { Link } from 'react-router';
import { Ikon } from '@/components/Ikon';
import { Alert } from '@/components/ui/Alert';
import { Button, TombolLink } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { PageHeader } from '@/components/ui/PageHeader';
import { Memuat, Spinner } from '@/components/ui/Spinner';
import { BarFilter, ItemFilter, KeadaanGalat, KeadaanKosong } from '@/components/ui/States';
import { StatusBadge } from '@/components/ui/StatusBadge';
import { useFilterUrl } from '@/hooks/useFilterUrl';
import { cn } from '@/lib/cn';
import { keApiError } from '@/lib/http';
import { formatJamDetik, formatRupiah, formatTanggalPanjang } from '@/lib/format';
import { usePilihanPeriode } from '@/features/jimpitan/api';
import { PilihPeriode } from '@/features/jimpitan/components/PilihPeriode';
import { SELANG_PANTAU_MS, usePantau } from '../api';
import { DialogSetorRegu } from '../components/DialogSetorRegu';
import { PilihTanggalRegu } from '../components/PilihTanggalRegu';
import { KartuRegu } from '../components/KartuRegu';
import type { Regu } from '../types';

/** Ringkasan total semua regu: pegangan cepat bendahara saat penyetoran. */
function RingkasTotal({ regu }: { regu: Regu[] }) {
  const total = regu.reduce((s, r) => s + r.ringkasan.total_diterima, 0);
  return (
    <div className="mb-4 grid grid-cols-2 gap-3 md:grid-cols-4">
      {regu.map((r) => (
        <a
          key={r.regu.zona?.id ?? 'tanpa-zona'}
          href={`#judul-${r.regu.zona?.id ?? 'tanpa-zona'}`}
          className="min-w-0 rounded-lg border border-slate-200 bg-white p-3 shadow-xs hover:border-brand-300"
        >
          <p className="truncate text-xs font-medium text-slate-500">Regu {r.regu.nama}</p>
          <p className="text-lg font-bold text-slate-900 tabular-nums sm:text-xl">{formatRupiah(r.ringkasan.total_diterima)}</p>
          <div className="mt-1 flex flex-wrap items-center gap-1">
            <StatusBadge status={r.regu.status} />
            <span className="text-xs text-slate-500 tabular-nums">
              {r.ringkasan.sudah_ditarik}/{r.ringkasan.jumlah_rumah}
            </span>
          </div>
        </a>
      ))}
      <div className="min-w-0 rounded-lg border border-brand-200 bg-brand-50 p-3">
        <p className="text-xs font-medium text-brand-800">Total semua regu</p>
        <p className="text-lg font-bold text-brand-900 tabular-nums sm:text-xl" data-testid="total-semua-regu">
          {formatRupiah(total)}
        </p>
        <p className="mt-1 text-xs text-brand-800">{regu.length} regu</p>
      </div>
    </div>
  );
}

export default function PantauPage() {
  const { filter, atur } = useFilterUrl({ periode_id: '', tanggal: '' });
  const periode = usePilihanPeriode();
  const param = { periode_id: filter.periode_id || undefined, tanggal: filter.tanggal || undefined };
  const { data, isPending, error, refetch, isFetching, dataUpdatedAt, isRefetchError } = usePantau(param);
  const [setor, setSetor] = useState<Regu | null>(null);

  // Regu di dialog selalu memakai data terbaru dari pembaruan berkala.
  const reguDialog = setor ? (data?.regu.find((r) => (r.regu.zona?.id ?? null) === (setor.regu.zona?.id ?? null)) ?? setor) : null;
  const periodeId = filter.periode_id || data?.periode?.id || '';
  const tanggal = filter.tanggal || data?.tanggal || '';
  const tautanCetak = `/pantau/cetak?${new URLSearchParams({ periode_id: periodeId, tanggal }).toString()}`;

  return (
    <>
      <PageHeader
        judul="Pantau Penarikan"
        deskripsi="Pantau tiap regu secara langsung: rumah sudah/belum ditarik, siapa penariknya, dan total uang regu untuk dicocokkan saat setor ke bendahara."
        aksi={
          <>
            <span className="flex items-center gap-1.5 text-xs text-slate-500" aria-live="polite">
              {isFetching ? <Spinner className="h-3.5 w-3.5" /> : <span className="h-2 w-2 rounded-full bg-emerald-500" aria-hidden="true" />}
              Diperbarui {formatJamDetik(dataUpdatedAt)}
            </span>
            <Button varian="secondary" ukuran="sm" onClick={() => void refetch()} disabled={isFetching} ikon={<Ikon nama="segarkan" className="h-4 w-4" />}>
              Segarkan
            </Button>
            <TombolLink to={tautanCetak} ukuran="sm" varian="secondary" aria-disabled={!data?.regu.length} className={cn(!data?.regu.length && 'pointer-events-none opacity-50')}>
              <Ikon nama="cetak" className="h-4 w-4" /> Cetak ringkasan regu
            </TombolLink>
          </>
        }
      />

      <Card className="mb-4">
        <BarFilter>
          <ItemFilter label="Periode" lebar="w-full sm:w-80">
            <PilihPeriode daftar={periode.data} nilai={periodeId} onPilih={(id) => atur({ periode_id: id, tanggal: '' })} />
          </ItemFilter>
          <ItemFilter label="Tanggal penarikan" lebar="w-full sm:w-56">
            <PilihTanggalRegu data={data} nilai={tanggal} onPilih={(t) => atur({ tanggal: t })} />
          </ItemFilter>
          <p className="w-full pb-1 text-xs text-slate-500 sm:w-auto sm:flex-1 sm:text-right">
            Diperbarui otomatis tiap {SELANG_PANTAU_MS / 1000} detik selama halaman ini terbuka.
          </p>
        </BarFilter>
      </Card>

      {isRefetchError && data && (
        <Alert nada="peringatan" className="mb-4">
          Gagal memperbarui data: {keApiError(error).pesan} Data terakhir tetap ditampilkan; mencoba lagi otomatis.
        </Alert>
      )}

      {isPending ? (
        <Memuat />
      ) : error && !data ? (
        <KeadaanGalat galat={error} onUlang={() => void refetch()} />
      ) : !data.periode ? (
        <KeadaanKosong judul="Belum ada periode jimpitan">
          <Link to="/jimpitan" className="font-medium text-brand-700 hover:underline">
            Buat periode
          </Link>{' '}
          lalu susun jadwal petugas per zona.
        </KeadaanKosong>
      ) : data.regu.length === 0 ? (
        <KeadaanKosong judul="Tidak ada regu pada tanggal ini">
          Regu terbentuk dari jadwal petugas (periode + tanggal + zona).{' '}
          <Link to="/jadwal" className="font-medium text-brand-700 hover:underline">
            Atur jadwal petugas
          </Link>
        </KeadaanKosong>
      ) : (
        <>
          <h2 className="mb-2 text-sm font-semibold text-slate-700">
            {formatTanggalPanjang(data.tanggal)} · periode {data.periode.kode}
          </h2>
          <RingkasTotal regu={data.regu} />
          <div className="space-y-4">
            {data.regu.map((r) => (
              <KartuRegu key={r.regu.zona?.id ?? 'tanpa-zona'} data={r} onSetor={setSetor} />
            ))}
          </div>
        </>
      )}

      <DialogSetorRegu regu={reguDialog} onTutup={() => setSetor(null)} />
    </>
  );
}
