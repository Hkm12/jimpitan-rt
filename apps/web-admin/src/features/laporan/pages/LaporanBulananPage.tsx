import { keepPreviousData, useQuery } from '@tanstack/react-query';
import { Alert } from '@/components/ui/Alert';
import { KartuStatistik } from '@/components/ui/Card';
import { DataTable, type Kolom } from '@/components/ui/DataTable';
import { Select } from '@/components/ui/Input';
import { PageHeader } from '@/components/ui/PageHeader';
import { BarFilter, ItemFilter, KeadaanGalat } from '@/components/ui/States';
import { StatusBadge } from '@/components/ui/StatusBadge';
import { Tabs } from '@/components/ui/Tabs';
import { NAMA_BULAN } from '@/features/lunas/types';
import { useFilterUrl } from '@/hooks/useFilterUrl';
import { formatRupiah, formatTanggal, hariIniWib } from '@/lib/format';
import { kunciLaporanBulanan, laporanBulanan } from '../api';
import type { BarisRumahBulanan, ZonaLaporanBulanan } from '../bulanan-types';

const adaTunggakan = (b: BarisRumahBulanan) => (b.tunggakan ?? []).some((t) => t.nominal > 0);

/** Sel minggu: nominal, "Kosong" untuk tercatat Rp0, "–" bila belum ada pencatatan terverifikasi. */
function isiSel(b: BarisRumahBulanan, indeks: number) {
  const sel = b.sel[indeks];
  if (!sel || sel.nominal === null) return <span className="text-slate-400">–</span>;
  return (
    <span title={sel.petugas ? `Dicatat oleh ${sel.petugas}` : undefined}>
      {sel.nominal === 0 ? <span className="text-slate-500 italic">Kosong</span> : formatRupiah(sel.nominal)}
      {sel.petugas && <span className="block text-[11px] text-slate-400">{sel.petugas}</span>}
    </span>
  );
}

function BlokZona({ blok, minggu }: { blok: ZonaLaporanBulanan; minggu: Array<{ label: string; tanggal_sabtu: string }> }) {
  const kolom: Array<Kolom<BarisRumahBulanan>> = [
    {
      kunci: 'rumah',
      judul: 'Rumah',
      isi: (b) => (
        <div>
          <p className="font-semibold whitespace-nowrap text-slate-800">{b.rumah.kode_rumah}</p>
          <p className="text-xs text-slate-500">{b.rumah.nama_kepala_keluarga ?? '-'}</p>
        </div>
      ),
    },
    ...minggu.map((m, i) => ({
      kunci: `mg-${i}`,
      judul: (
        <span>
          {m.label}
          <span className="block text-[11px] font-normal normal-case">{formatTanggal(m.tanggal_sabtu)}</span>
        </span>
      ),
      className: 'angka',
      isi: (b: BarisRumahBulanan) => isiSel(b, i),
    })),
    { kunci: 'total', judul: 'Total', className: 'angka', isi: (b) => formatRupiah(b.total) },
    { kunci: 'target', judul: 'Target', className: 'angka', isi: (b) => formatRupiah(b.target) },
    {
      kunci: 'status',
      judul: 'Status',
      isi: (b) => (
        <div>
          <StatusBadge status={b.status} />
          {!b.lunas && <p className="mt-1 text-xs text-slate-500">Kurang {formatRupiah(b.kurang)}</p>}
          {(b.keterangan ?? []).map((baris, i) => (
            <p key={`${i}-${baris}`} className={`mt-1 text-xs ${adaTunggakan(b) ? 'font-medium text-amber-700' : 'text-slate-500'}`}>
              {baris}
            </p>
          ))}
        </div>
      ),
    },
  ];

  return (
    <section className="mb-8">
      <h2 className="mb-2 text-base font-semibold text-slate-800">
        {blok.zona.nama}{' '}
        <span className="text-sm font-normal text-slate-500">
          — lunas {blok.ringkasan.jumlah_lunas} dari {blok.ringkasan.total_rumah} rumah · terkumpul{' '}
          {formatRupiah(blok.ringkasan.terkumpul)} dari target {formatRupiah(blok.ringkasan.target_total)}
          {blok.ringkasan.tunggakan_total > 0 && <> · tunggakan lama {formatRupiah(blok.ringkasan.tunggakan_total)}</>}
        </span>
      </h2>

      {blok.sabtu.length > 0 && (
        <div className="mb-3 grid gap-2 sm:grid-cols-2 xl:grid-cols-5">
          {blok.sabtu.map((s) => (
            <div key={s.periode_id} className="rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-xs">
              <p className="font-semibold text-slate-700">
                {s.label} · Sabtu {formatTanggal(s.tanggal_sabtu)}
              </p>
              <p className="mt-1 text-slate-600">
                Petugas: {s.petugas_bertugas.length > 0 ? s.petugas_bertugas.join(', ') : 'belum ada jadwal'}
              </p>
              <p className="text-slate-600">
                Terkumpul <strong>{formatRupiah(s.total_terkumpul)}</strong> · {s.rumah_tercatat} rumah tercatat
              </p>
            </div>
          ))}
        </div>
      )}

      <DataTable
        kolom={kolom}
        data={blok.rumah}
        kunciBaris={(b) => b.rumah.id}
        padat
        kosong="Tidak ada rumah di zona ini."
      />
    </section>
  );
}

export default function LaporanBulananPage() {
  const [tahunIni, bulanIni] = hariIniWib().split('-').map(Number);
  const { filter, atur } = useFilterUrl({ tahun: String(tahunIni), bulan: String(bulanIni), zona: 'semua' });
  const tahun = Number(filter.tahun) || tahunIni;
  const bulan = Number(filter.bulan) || bulanIni;
  const tabZona = filter.zona || 'semua';

  const { data, isPending, error, refetch } = useQuery({
    queryKey: kunciLaporanBulanan(tahun, bulan),
    queryFn: () => laporanBulanan(tahun, bulan),
    placeholderData: keepPreviousData,
  });

  const zonaTampil = (data?.zona ?? []).filter((z) => tabZona === 'semua' || z.zona.id === tabZona);
  const ringkas = zonaTampil.reduce(
    (a, z) => ({
      total_rumah: a.total_rumah + z.ringkasan.total_rumah,
      jumlah_lunas: a.jumlah_lunas + z.ringkasan.jumlah_lunas,
      target_total: a.target_total + z.ringkasan.target_total,
      terkumpul: a.terkumpul + z.ringkasan.terkumpul,
      tunggakan_total: a.tunggakan_total + z.ringkasan.tunggakan_total,
    }),
    { total_rumah: 0, jumlah_lunas: 0, target_total: 0, terkumpul: 0, tunggakan_total: 0 },
  );
  const tahunPilihan = [tahunIni - 1, tahunIni, tahunIni + 1];

  return (
    <>
      <PageHeader
        judul="Laporan Bulanan"
        deskripsi="Posisi jimpitan per rumah per zona dalam satu bulan: kolom per Sabtu penarikan beserta petugas yang menarik dan jumlah terkumpul tiap minggu, total terhadap target, status lunas, dan keterangan tunggakan. Angka resmi dari pencatatan yang sudah diverifikasi bendahara/admin."
      />
      <Alert nada="info" className="mb-4" judul="Cara membaca">
        Sel <strong>Kosong</strong> berarti rumah tercatat tidak membayar minggu itu, tanda <strong>–</strong> berarti belum ada
        pencatatan terverifikasi. Nama kecil di bawah nominal adalah petugas pencatatnya. Status bulan ini tampil paling
        menonjol; tunggakan bulan sebelumnya ditulis sebagai keterangan di bawahnya, tidak dicampur ke angka bulan ini.
      </Alert>

      <BarFilter>
        <ItemFilter label="Bulan">
          <Select value={bulan} onChange={(e) => atur({ bulan: e.target.value })} aria-label="Bulan">
            {NAMA_BULAN.map((nama, i) => (
              <option key={nama} value={i + 1}>
                {nama}
              </option>
            ))}
          </Select>
        </ItemFilter>
        <ItemFilter label="Tahun">
          <Select value={tahun} onChange={(e) => atur({ tahun: e.target.value })} aria-label="Tahun">
            {tahunPilihan.map((t) => (
              <option key={t} value={t}>
                {t}
              </option>
            ))}
          </Select>
        </ItemFilter>
      </BarFilter>

      {error ? (
        <KeadaanGalat galat={error} onUlang={() => void refetch()} />
      ) : (
        <>
          <div className="mb-4 grid grid-cols-2 gap-3 md:grid-cols-3 xl:grid-cols-5">
            <KartuStatistik label="Total rumah" nilai={data ? String(ringkas.total_rumah) : '-'} angka={data ? ringkas.total_rumah : undefined} />
            <KartuStatistik
              label="Lunas"
              nilai={data ? `${ringkas.jumlah_lunas} dari ${ringkas.total_rumah}` : '-'}
              angka={data ? ringkas.jumlah_lunas : undefined}
              nada="positif"
            />
            <KartuStatistik label="Target total" nilai={data ? formatRupiah(ringkas.target_total) : '-'} angka={data ? ringkas.target_total : undefined} formatNilai={formatRupiah} />
            <KartuStatistik label="Terkumpul" nilai={data ? formatRupiah(ringkas.terkumpul) : '-'} angka={data ? ringkas.terkumpul : undefined} formatNilai={formatRupiah} />
            <KartuStatistik
              label="Tunggakan lama"
              nilai={data ? formatRupiah(ringkas.tunggakan_total) : '-'}
              angka={data ? ringkas.tunggakan_total : undefined}
              formatNilai={formatRupiah}
              nada={ringkas.tunggakan_total > 0 ? 'negatif' : undefined}
            />
          </div>

          <Tabs
            item={[
              { kunci: 'semua', label: 'Semua zona', jumlah: data?.zona.reduce((a, z) => a + z.ringkasan.total_rumah, 0) },
              ...(data?.zona ?? []).map((z) => ({ kunci: z.zona.id, label: z.zona.nama, jumlah: z.ringkasan.total_rumah })),
            ]}
            aktif={tabZona}
            onPilih={(k) => atur({ zona: k === 'semua' ? '' : k })}
          />

          {isPending && !data ? (
            <p className="py-10 text-center text-sm text-slate-500">Memuat laporan…</p>
          ) : zonaTampil.length === 0 ? (
            <p className="py-10 text-center text-sm text-slate-500">Tidak ada zona pada filter ini.</p>
          ) : (
            zonaTampil.map((blok) => <BlokZona key={blok.zona.id} blok={blok} minggu={data?.minggu ?? []} />)
          )}
        </>
      )}
    </>
  );
}
