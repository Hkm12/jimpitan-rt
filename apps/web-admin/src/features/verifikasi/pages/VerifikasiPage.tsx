import { keepPreviousData, useQuery } from '@tanstack/react-query';
import { Link } from 'react-router';
import { Card } from '@/components/ui/Card';
import { DataTable } from '@/components/ui/DataTable';
import { PageHeader } from '@/components/ui/PageHeader';
import { Pagination } from '@/components/ui/Pagination';
import { BarFilter, ItemFilter, KeadaanGalat } from '@/components/ui/States';
import { StatusBadge } from '@/components/ui/StatusBadge';
import { Tabs } from '@/components/ui/Tabs';
import { useFilterUrl } from '@/hooks/useFilterUrl';
import { formatAngka, formatRupiah, formatSelisih, formatTanggal, formatWaktu } from '@/lib/format';
import { usePilihanPeriode } from '@/features/jimpitan/api';
import { PilihPeriode } from '@/features/jimpitan/components/PilihPeriode';
import { TabSetoranRegu } from '@/features/regu/components/TabSetoranRegu';
import { daftarTugas, kunciTugas } from '../api';

type TabStatus = 'diserahkan' | 'setoran_regu' | 'ditolak' | 'diverifikasi' | 'berlangsung' | 'semua';

export default function VerifikasiPage() {
  const { filter, halaman, atur } = useFilterUrl({ status: 'diserahkan', periode_id: '' });
  const { data: periode } = usePilihanPeriode();
  const tabRegu = filter.status === 'setoran_regu';
  const param = { status: filter.status === 'semua' ? '' : filter.status, periode_id: filter.periode_id, halaman, per_halaman: 25 };
  const { data, isPending, error, refetch } = useQuery({
    queryKey: kunciTugas.daftar(param),
    queryFn: () => daftarTugas(param),
    placeholderData: keepPreviousData,
    enabled: !tabRegu,
  });
  const jumlahMenunggu = useQuery({
    queryKey: kunciTugas.daftar({ status: 'diserahkan', per_halaman: 1 }),
    queryFn: () => daftarTugas({ status: 'diserahkan', per_halaman: 1 }),
  }).data?.meta.total;

  return (
    <>
      <PageHeader
        judul="Verifikasi Tugas"
        deskripsi="Hasil petugas wajib diverifikasi sebelum masuk kas. Setujui per regu sekaligus (tab Setoran regu) atau per petugas, misalnya untuk menolak satu petugas."
      />
      <Tabs<TabStatus>
        item={[
          { kunci: 'diserahkan', label: 'Menunggu verifikasi', jumlah: jumlahMenunggu },
          { kunci: 'setoran_regu', label: 'Setoran regu' },
          { kunci: 'ditolak', label: 'Ditolak' },
          { kunci: 'diverifikasi', label: 'Diverifikasi' },
          { kunci: 'berlangsung', label: 'Berlangsung' },
          { kunci: 'semua', label: 'Semua' },
        ]}
        aktif={filter.status as TabStatus}
        onPilih={(status) => atur({ status: status === 'diserahkan' ? '' : status })}
      />
      {tabRegu ? (
        <>
          <div className="mb-4 w-full sm:w-80">
            <ItemFilter label="Periode" lebar="w-full">
              <PilihPeriode daftar={periode} nilai={filter.periode_id} onPilih={(id) => atur({ periode_id: id })} denganSemua="Periode berjalan / semua" />
            </ItemFilter>
          </div>
          <TabSetoranRegu periodeId={filter.periode_id} halaman={halaman} onHalaman={(h) => atur({ halaman: h })} />
        </>
      ) : (
        <Card>
          <BarFilter>
            <ItemFilter label="Periode" lebar="w-full sm:w-80">
              <PilihPeriode daftar={periode} nilai={filter.periode_id} onPilih={(id) => atur({ periode_id: id })} denganSemua="Semua periode" />
            </ItemFilter>
          </BarFilter>
          {error ? (
            <div className="p-4">
              <KeadaanGalat galat={error} onUlang={() => void refetch()} />
            </div>
          ) : (
            <DataTable
              data={data?.data}
              memuat={isPending}
              kunciBaris={(t) => t.id}
              kosong={filter.status === 'diserahkan' ? 'Tidak ada tugas yang menunggu verifikasi.' : 'Tidak ada tugas.'}
              kolom={[
                { kunci: 'tanggal', judul: 'Tanggal', isi: (t) => <span className="whitespace-nowrap">{formatTanggal(t.tanggal_tugas)}</span> },
                {
                  kunci: 'petugas',
                  judul: 'Petugas',
                  isi: (t) => (
                    <div>
                      <p className="font-medium">{t.petugas?.nama}</p>
                      <p className="text-xs text-slate-500">{t.petugas?.kode_petugas}</p>
                    </div>
                  ),
                },
                { kunci: 'rumah', judul: 'Rumah', className: 'angka', isi: (t) => formatAngka(t.jumlah_rumah) },
                { kunci: 'tercatat', judul: 'Total tercatat', className: 'angka', isi: (t) => formatRupiah(t.total_tercatat) },
                { kunci: 'serah', judul: 'Uang diserahkan', className: 'angka', isi: (t) => formatRupiah(t.uang_diserahkan) },
                {
                  kunci: 'selisih',
                  judul: 'Selisih',
                  className: 'angka',
                  isi: (t) => {
                    if (t.uang_diserahkan === null || t.total_tercatat === null) return '-';
                    const s = t.uang_diserahkan - t.total_tercatat;
                    return <span className={s < 0 ? 'text-red-600' : s > 0 ? 'text-emerald-700' : ''}>{formatSelisih(s)}</span>;
                  },
                },
                { kunci: 'waktu', judul: 'Diserahkan', sembunyiMobile: true, isi: (t) => formatWaktu(t.diserahkan_at) },
                { kunci: 'status', judul: 'Status', isi: (t) => <StatusBadge status={t.status} /> },
                {
                  kunci: 'aksi',
                  judul: <span className="sr-only">Aksi</span>,
                  className: 'text-right',
                  isi: (t) => (
                    <Link to={`/verifikasi/${t.id}`} className="text-sm font-medium whitespace-nowrap text-brand-700 hover:underline">
                      {t.status === 'diserahkan' ? 'Verifikasi ›' : 'Detail ›'}
                    </Link>
                  ),
                },
              ]}
            />
          )}
          <Pagination meta={data?.meta} onHalaman={(h) => atur({ halaman: h })} />
        </Card>
      )}
    </>
  );
}
