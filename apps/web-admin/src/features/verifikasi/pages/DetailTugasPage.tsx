import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Link, useParams } from 'react-router';
import { Alert } from '@/components/ui/Alert';
import { Badge } from '@/components/ui/Badge';
import { Card, DaftarInfo } from '@/components/ui/Card';
import { DataTable } from '@/components/ui/DataTable';
import { PageHeader } from '@/components/ui/PageHeader';
import { Memuat } from '@/components/ui/Spinner';
import { KeadaanGalat } from '@/components/ui/States';
import { StatusBadge } from '@/components/ui/StatusBadge';
import { LABEL_STATUS } from '@/components/ui/status';
import { formatAngka, formatJam, formatRupiah, formatSelisih, formatTanggalPanjang, formatWaktu } from '@/lib/format';
import { LABEL_METODE } from '@/features/jimpitan/types';
import { ambilDetailTugas, kunciTugas } from '../api';
import { FormVerifikasi } from '../components/FormVerifikasi';
import type { HasilVerifikasi } from '../types';

function HasilKeputusan({ hasil }: { hasil: HasilVerifikasi }) {
  if (hasil.verifikasi.keputusan === 'ditolak') {
    return (
      <Alert nada="peringatan" judul="Tugas ditolak">
        Tugas dikembalikan ke petugas untuk diperbaiki dan diserahkan ulang. Alasan: {hasil.verifikasi.catatan}
      </Alert>
    );
  }
  return (
    <Alert nada="sukses" judul="Tugas disetujui">
      {hasil.kas ? (
        <>
          Transaksi kas masuk <strong className="font-mono">{hasil.kas.nomor}</strong> sebesar {formatRupiah(hasil.kas.nominal)} tercatat dan terverifikasi.{' '}
          <Link to={`/kas?cari=${encodeURIComponent(hasil.kas.nomor)}`} className="font-medium underline">
            Lihat di buku kas
          </Link>
        </>
      ) : (
        'Uang diterima Rp 0, sehingga tidak ada transaksi kas yang dibuat.'
      )}
    </Alert>
  );
}

export default function DetailTugasPage() {
  const { tugasId = '' } = useParams();
  const [hasil, setHasil] = useState<HasilVerifikasi | null>(null);
  const { data, isPending, error, refetch } = useQuery({ queryKey: kunciTugas.detail(tugasId), queryFn: () => ambilDetailTugas(tugasId) });

  if (isPending) return <Memuat />;
  if (error) return <KeadaanGalat galat={error} onUlang={() => void refetch()} />;

  const { tugas, jadwal, rekap, pencatatan, verifikasi } = data;
  const absensi = jadwal.absensi;
  const selisihSerah = tugas.uang_diserahkan !== null ? tugas.uang_diserahkan - rekap.total_diterima : null;
  const lewatSetoran = verifikasi.find((v) => v.keputusan === 'disetujui' && v.setoran_id);
  const tautanPantau = `/pantau?periode_id=${tugas.periode_id}&tanggal=${jadwal.tanggal_tugas}`;

  return (
    <>
      <PageHeader
        kembali={<Link to="/verifikasi" className="text-brand-700 hover:underline">‹ Verifikasi tugas</Link>}
        judul={
          <span className="flex flex-wrap items-center gap-2">
            Tugas {tugas.petugas?.nama} <StatusBadge status={tugas.status} />
          </span>
        }
        deskripsi={`${formatTanggalPanjang(jadwal.tanggal_tugas)} · ${tugas.petugas?.kode_petugas ?? ''}${jadwal.zona ? ` · ${jadwal.zona.nama}` : ''}`}
      />
      {hasil && (
        <div className="mb-4">
          <HasilKeputusan hasil={hasil} />
        </div>
      )}
      {lewatSetoran && !hasil && (
        <Alert nada="info" className="mb-4" judul="Disetor dalam setoran regu">
          Tugas ini disetujui bersama anggota regu {jadwal.zona?.nama ?? 'tanpa zona'} dalam satu setoran gabungan; selisih uang dicatat pada setoran regu,
          bukan per tugas.{' '}
          <Link to={`/setoran-regu/${lewatSetoran.setoran_id}`} className="font-medium underline">
            Lihat setoran regu
          </Link>
        </Alert>
      )}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
        <div className="space-y-4 lg:col-span-2">
          <Card judul="Rekap">
            <div className="grid grid-cols-2 gap-3 p-4 sm:grid-cols-4">
              <div>
                <p className="text-xs text-slate-500">Rumah dicatat</p>
                <p className="text-lg font-semibold tabular-nums">{formatAngka(rekap.jumlah_rumah)}</p>
              </div>
              <div>
                <p className="text-xs text-slate-500">Total tagihan</p>
                <p className="text-lg font-semibold tabular-nums">{formatRupiah(rekap.total_tagihan)}</p>
              </div>
              <div>
                <p className="text-xs text-slate-500">Total tercatat</p>
                <p className="text-lg font-semibold tabular-nums">{formatRupiah(rekap.total_diterima)}</p>
              </div>
              <div>
                <p className="text-xs text-slate-500">Uang diserahkan</p>
                <p className="text-lg font-semibold tabular-nums">{formatRupiah(tugas.uang_diserahkan)}</p>
                {selisihSerah !== null && selisihSerah !== 0 && (
                  <p className={selisihSerah < 0 ? 'text-xs text-red-600' : 'text-xs text-emerald-700'}>{formatSelisih(selisihSerah)}</p>
                )}
              </div>
            </div>
            <div className="flex flex-wrap gap-2 border-t border-slate-100 px-4 py-3 text-xs">
              {Object.entries(rekap.per_status).map(([s, n]) => (
                <Badge key={s} nada="abu">
                  {LABEL_STATUS(s)}: {n}
                </Badge>
              ))}
              <Badge nada={rekap.jumlah_input_manual ? 'kuning' : 'abu'}>Input manual: {rekap.jumlah_input_manual}</Badge>
              <Badge nada={rekap.jumlah_konflik ? 'oranye' : 'abu'}>Konflik: {rekap.jumlah_konflik}</Badge>
            </div>
            {tugas.catatan_petugas && <p className="border-t border-slate-100 px-4 py-3 text-sm text-slate-600">Catatan petugas: {tugas.catatan_petugas}</p>}
          </Card>

          <Card judul={`Pencatatan (${pencatatan.length})`}>
            <DataTable
              data={pencatatan}
              kunciBaris={(p) => p.id}
              kosong="Tidak ada pencatatan."
              kelasBaris={(p) => (p.status_data === 'konflik' ? 'bg-orange-50/70' : p.status_data === 'dibatalkan' ? 'opacity-60' : undefined)}
              kolom={[
                {
                  kunci: 'rumah',
                  judul: 'Rumah',
                  isi: (p) => (
                    <div>
                      <p className="font-semibold">{p.rumah?.kode_rumah}</p>
                      <p className="text-xs text-slate-500">{p.rumah?.alamat}</p>
                    </div>
                  ),
                },
                { kunci: 'tagihan', judul: 'Tagihan', className: 'angka', isi: (p) => formatRupiah(p.nominal_tagihan) },
                { kunci: 'diterima', judul: 'Diterima', className: 'angka', isi: (p) => formatRupiah(p.nominal_diterima) },
                {
                  kunci: 'status',
                  judul: 'Status',
                  isi: (p) => (
                    <div className="flex flex-col items-start gap-1">
                      <StatusBadge status={p.status} />
                      {p.status_data !== 'aktif' && <StatusBadge status={p.status_data} />}
                    </div>
                  ),
                },
                { kunci: 'metode', judul: 'Metode', sembunyiMobile: true, isi: (p) => LABEL_METODE[p.metode_input] },
                { kunci: 'catatan', judul: 'Catatan', sembunyiMobile: true, isi: (p) => <span className="text-xs">{p.catatan ?? '-'}</span> },
                { kunci: 'jam', judul: 'Jam', sembunyiMobile: true, isi: (p) => formatJam(p.dicatat_at_perangkat) },
              ]}
            />
            <div className="border-t border-slate-100 px-4 py-2 text-right text-xs">
              <Link to={`/jimpitan/${tugas.periode_id}?status_data=konflik`} className="text-brand-700 hover:underline">
                Kelola pencatatan di halaman periode ›
              </Link>
            </div>
          </Card>
        </div>

        <div className="space-y-4">
          {tugas.status === 'diserahkan' && !hasil && (
            <Card judul="Keputusan verifikasi">
              <div className="p-4">
                <p className="mb-3 rounded-md bg-slate-50 px-3 py-2 text-xs text-slate-600">
                  Ingin menyetor bersama satu regu sekaligus?{' '}
                  <Link to={tautanPantau} className="font-medium text-brand-700 hover:underline">
                    Buka Pantau Penarikan
                  </Link>{' '}
                  lalu pilih <strong>Setor regu ini</strong>. Form di bawah untuk verifikasi per petugas (mis. menolak satu petugas).
                </p>
                <FormVerifikasi detail={data} onSelesai={setHasil} />
              </div>
            </Card>
          )}
          <Card judul="Absensi">
            <div className="p-4">
              {absensi ? (
                <DaftarInfo
                  className="sm:grid-cols-1"
                  item={[
                    ['Status', <StatusBadge key="s" status={absensi.status} />],
                    ['Masuk', formatWaktu(absensi.waktu_masuk)],
                    ['Pulang', formatWaktu(absensi.waktu_pulang)],
                  ]}
                />
              ) : (
                <p className="text-sm text-slate-500">Belum ada absensi.</p>
              )}
              {absensi?.status === 'perlu_tinjauan' && (
                <Link to="/absensi?status=perlu_tinjauan" className="mt-2 inline-block text-sm text-brand-700 hover:underline">
                  Tinjau absensi ›
                </Link>
              )}
            </div>
          </Card>
          <Card judul="Riwayat verifikasi">
            {verifikasi.length === 0 ? (
              <p className="p-4 text-sm text-slate-500">Belum pernah diverifikasi.</p>
            ) : (
              <ol className="divide-y divide-slate-100">
                {verifikasi.map((v) => (
                  <li key={v.id} className="space-y-1 px-4 py-3 text-sm">
                    <div className="flex items-center justify-between gap-2">
                      <StatusBadge status={v.keputusan} />
                      <span className="text-xs text-slate-500">{formatWaktu(v.created_at)}</span>
                    </div>
                    <p className="text-slate-600">
                      Tercatat {formatRupiah(v.total_tercatat)} · diserahkan {formatRupiah(v.uang_diserahkan)}
                      {v.uang_diterima_admin !== null && ` · diterima ${formatRupiah(v.uang_diterima_admin)}`}
                      {!v.setoran_id && v.selisih ? ` (${formatSelisih(v.selisih)})` : ''}
                    </p>
                    {v.setoran_id && (
                      <p>
                        <Link to={`/setoran-regu/${v.setoran_id}`} className="font-medium text-brand-700 hover:underline">
                          Disetor dalam setoran regu {jadwal.zona?.nama ?? 'tanpa zona'} ›
                        </Link>
                      </p>
                    )}
                    {v.catatan && <p className="text-slate-700">“{v.catatan}”</p>}
                    <p className="text-xs text-slate-500">oleh {v.admin ?? '-'}</p>
                  </li>
                ))}
              </ol>
            )}
          </Card>
        </div>
      </div>
    </>
  );
}
