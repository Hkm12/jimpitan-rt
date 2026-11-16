import { keepPreviousData, useQuery } from '@tanstack/react-query';
import { Link } from 'react-router';
import { Card } from '@/components/ui/Card';
import { DataTable } from '@/components/ui/DataTable';
import { Pagination } from '@/components/ui/Pagination';
import { KeadaanGalat } from '@/components/ui/States';
import { formatRupiah, formatSelisih, formatTanggal, formatWaktu } from '@/lib/format';
import { daftarSetoranRegu, kunciRegu } from '../api';

/** Riwayat setoran gabungan regu (terbaru dulu). */
export function TabelSetoranRegu({ periodeId, halaman, onHalaman }: { periodeId: string; halaman: number; onHalaman: (h: number) => void }) {
  const param = { periode_id: periodeId || undefined, halaman, per_halaman: 25 };
  const { data, isPending, error, refetch } = useQuery({
    queryKey: kunciRegu.daftarSetoran(param),
    queryFn: () => daftarSetoranRegu(param),
    placeholderData: keepPreviousData,
  });
  return (
    <Card judul="Riwayat setoran regu">
      {error ? (
        <div className="p-4">
          <KeadaanGalat galat={error} onUlang={() => void refetch()} />
        </div>
      ) : (
        <DataTable
          data={data?.data}
          memuat={isPending}
          kunciBaris={(s) => s.id}
          kosong="Belum ada setoran regu."
          kolom={[
            {
              kunci: 'regu',
              judul: 'Regu',
              isi: (s) => (
                <div>
                  <p className="font-medium whitespace-nowrap">Regu {s.regu}</p>
                  <p className="text-xs whitespace-nowrap text-slate-500">
                    {formatTanggal(s.tanggal_tugas)} · {s.periode?.kode}
                  </p>
                </div>
              ),
            },
            { kunci: 'petugas', judul: 'Petugas', className: 'angka', isi: (s) => s.jumlah_tugas },
            { kunci: 'tercatat', judul: 'Total tercatat', className: 'angka', sembunyiMobile: true, isi: (s) => formatRupiah(s.total_tercatat) },
            { kunci: 'diterima', judul: 'Uang diterima', className: 'angka', isi: (s) => formatRupiah(s.uang_diterima_admin) },
            {
              kunci: 'selisih',
              judul: 'Selisih',
              className: 'angka',
              isi: (s) => <span className={s.selisih < 0 ? 'text-red-600' : s.selisih > 0 ? 'text-emerald-700' : ''}>{formatSelisih(s.selisih)}</span>,
            },
            { kunci: 'kas', judul: 'Kas', isi: (s) => <span className="font-mono text-xs">{s.kas?.nomor ?? '-'}</span> },
            { kunci: 'waktu', judul: 'Disetor', sembunyiMobile: true, isi: (s) => <span className="whitespace-nowrap">{formatWaktu(s.created_at)}</span> },
            {
              kunci: 'aksi',
              judul: <span className="sr-only">Aksi</span>,
              className: 'text-right',
              isi: (s) => (
                <Link to={`/setoran-regu/${s.id}`} className="text-sm font-medium whitespace-nowrap text-brand-700 hover:underline">
                  Detail ›
                </Link>
              ),
            },
          ]}
        />
      )}
      <Pagination meta={data?.meta} onHalaman={onHalaman} />
    </Card>
  );
}
