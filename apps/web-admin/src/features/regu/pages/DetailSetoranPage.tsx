import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Link, useParams } from 'react-router';
import { Alert } from '@/components/ui/Alert';
import { Button } from '@/components/ui/Button';
import { Card, DaftarInfo, KartuStatistik } from '@/components/ui/Card';
import { DataTable } from '@/components/ui/DataTable';
import { PageHeader } from '@/components/ui/PageHeader';
import { Memuat } from '@/components/ui/Spinner';
import { KeadaanGalat } from '@/components/ui/States';
import { formatRupiah, formatSelisih, formatTanggalPanjang, formatWaktu } from '@/lib/format';
import { ambilSetoranRegu, kunciRegu } from '../api';
import { FotoReguModal } from '../components/FotoReguModal';

/** Detail satu setoran gabungan regu: rincian per petugas dan kas yang terbentuk. */
export default function DetailSetoranPage() {
  const { setoranId = '' } = useParams();
  const [fotoId, setFotoId] = useState<string | null>(null);
  const { data: s, isPending, error, refetch } = useQuery({ queryKey: kunciRegu.detailSetoran(setoranId), queryFn: () => ambilSetoranRegu(setoranId) });

  if (isPending) return <Memuat />;
  if (error) return <KeadaanGalat galat={error} onUlang={() => void refetch()} />;

  const tugas = s.tugas ?? [];
  const totalSerah = tugas.reduce((n, t) => n + (t.uang_diserahkan ?? 0), 0);

  return (
    <>
      <PageHeader
        kembali={
          <Link to="/verifikasi?status=setoran_regu" className="text-brand-700 hover:underline">
            ‹ Setoran regu
          </Link>
        }
        judul={`Setoran Regu ${s.regu}`}
        deskripsi={`${formatTanggalPanjang(s.tanggal_tugas)} · periode ${s.periode?.kode ?? '-'} · disetor ${formatWaktu(s.created_at)}`}
      />
      <div className="mb-4 grid grid-cols-1 gap-3 sm:grid-cols-3">
        <KartuStatistik label="Total tercatat regu" nilai={formatRupiah(s.total_tercatat)} keterangan={`${s.jumlah_tugas} petugas`} />
        <KartuStatistik label="Uang dihitung bendahara" nilai={formatRupiah(s.uang_diterima_admin)} nada="positif" />
        <KartuStatistik
          label="Selisih"
          nilai={formatSelisih(s.selisih)}
          nada={s.selisih < 0 ? 'negatif' : s.selisih > 0 ? 'positif' : 'netral'}
          keterangan={s.catatan ? `Catatan: ${s.catatan}` : undefined}
        />
      </div>
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
        <Card judul="Rincian per petugas" className="lg:col-span-2">
          <DataTable
            data={tugas}
            kunciBaris={(t) => t.tugas_id}
            kosong="Tidak ada rincian."
            kolom={[
              {
                kunci: 'petugas',
                judul: 'Petugas',
                isi: (t) => (
                  <div>
                    <p className="font-medium">{t.petugas?.nama ?? '-'}</p>
                    <p className="text-xs text-slate-500">{t.petugas?.kode_petugas}</p>
                  </div>
                ),
              },
              { kunci: 'tercatat', judul: 'Tercatat', className: 'angka', isi: (t) => formatRupiah(t.total_tercatat) },
              { kunci: 'serah', judul: 'Diserahkan', className: 'angka', isi: (t) => formatRupiah(t.uang_diserahkan) },
              {
                kunci: 'aksi',
                judul: <span className="sr-only">Aksi</span>,
                className: 'text-right',
                isi: (t) => (
                  <Link to={`/verifikasi/${t.tugas_id}`} className="text-sm font-medium whitespace-nowrap text-brand-700 hover:underline">
                    Tugas ›
                  </Link>
                ),
              },
            ]}
            kaki={
              <tr>
                <td className="px-3 py-2">Jumlah</td>
                <td className="angka px-3 py-2">{formatRupiah(s.total_tercatat)}</td>
                <td className="angka px-3 py-2">{formatRupiah(totalSerah)}</td>
                <td />
              </tr>
            }
          />
        </Card>
        <div className="space-y-4">
          <Card judul="Kas masuk">
            <div className="p-4">
              {s.kas ? (
                <>
                  <DaftarInfo
                    className="sm:grid-cols-1"
                    item={[
                      ['Nomor', <span key="n" className="font-mono">{s.kas.nomor}</span>],
                      ['Nominal', formatRupiah(s.kas.nominal)],
                    ]}
                  />
                  <Link to={`/kas?cari=${encodeURIComponent(s.kas.nomor)}`} className="mt-3 inline-block text-sm font-medium text-brand-700 hover:underline">
                    Lihat di buku kas ›
                  </Link>
                </>
              ) : (
                <p className="text-sm text-slate-500">Uang diterima Rp 0, sehingga tidak ada transaksi kas.</p>
              )}
            </div>
          </Card>
          <Card judul="Keterangan">
            <div className="p-4">
              <DaftarInfo
                className="sm:grid-cols-1"
                item={[
                  ['Disetor oleh', s.admin ?? '-'],
                  ['Waktu', formatWaktu(s.created_at)],
                  ['Catatan', s.catatan ?? '-'],
                ]}
              />
            </div>
          </Card>
          {s.serahan && (
            <Card judul="Serahan regu">
              <div className="space-y-3 p-4">
                <DaftarInfo
                  className="sm:grid-cols-1"
                  item={[
                    ['Diserahkan bersama oleh', s.serahan.diserahkan_oleh ?? '-'],
                    ['Waktu serahan', formatWaktu(s.serahan.dibuat_at)],
                    ['Total saat diserahkan', formatRupiah(s.serahan.total_tercatat)],
                  ]}
                />
                {s.serahan.ada_foto && (
                  <Button ukuran="sm" varian="secondary" onClick={() => setFotoId(s.serahan!.id)}>
                    Lihat foto regu
                  </Button>
                )}
              </div>
            </Card>
          )}
          <Alert nada="info">
            Verifikasi per petugas dalam setoran ini tidak mencatat selisih masing-masing; selisih dicatat sekali untuk seluruh regu.
          </Alert>
          <Link to={`/pantau?periode_id=${s.periode?.id ?? ''}&tanggal=${s.tanggal_tugas}`} className="inline-block text-sm font-medium text-brand-700 hover:underline">
            Buka pantau regu tanggal ini ›
          </Link>
        </div>
      </div>
      <FotoReguModal serahanId={fotoId} onTutup={() => setFotoId(null)} />
    </>
  );
}
