import { useState } from 'react';
import { keepPreviousData, useQuery, useQueryClient } from '@tanstack/react-query';
import { Link, useParams } from 'react-router';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { Card, KartuStatistik } from '@/components/ui/Card';
import { DataTable } from '@/components/ui/DataTable';
import { DialogAksi } from '@/components/ui/DialogAksi';
import { Select } from '@/components/ui/Input';
import { PageHeader } from '@/components/ui/PageHeader';
import { Pagination } from '@/components/ui/Pagination';
import { Memuat } from '@/components/ui/Spinner';
import { BarFilter, ItemFilter, KeadaanGalat } from '@/components/ui/States';
import { StatusBadge } from '@/components/ui/StatusBadge';
import { Tabs } from '@/components/ui/Tabs';
import { useToast } from '@/components/ui/toast-context';
import { useFilterUrl } from '@/hooks/useFilterUrl';
import { formatAngka, formatRupiah, formatSelisih, formatTanggal, formatWaktu } from '@/lib/format';
import { useZona } from '@/features/rumah/api';
import { usePilihanPetugas } from '@/features/petugas/api';
import { ambilPeriode, batalkanPencatatan, daftarPencatatan, kunciJimpitan, rumahBelumDicatat, tutupPeriode } from '../api';
import { KonflikModal } from '../components/KonflikModal';
import { LABEL_METODE, PILIHAN_STATUS_PENCATATAN, type Pencatatan } from '../types';

function TabPencatatan({ periodeId, dibuka }: { periodeId: string; dibuka: boolean }) {
  const { filter, halaman, atur } = useFilterUrl({ status: '', status_data: '', metode_input: '', petugas_id: '' });
  const { data: petugas } = usePilihanPetugas();
  const qc = useQueryClient();
  const toast = useToast();
  const [batal, setBatal] = useState<Pencatatan | null>(null);
  const [konflik, setKonflik] = useState<Pencatatan | null>(null);

  const param = { periode_id: periodeId, ...filter, halaman, per_halaman: 50 };
  const { data, isPending, error, refetch } = useQuery({
    queryKey: kunciJimpitan.daftarPencatatan(param),
    queryFn: () => daftarPencatatan(param),
    placeholderData: keepPreviousData,
  });

  return (
    <Card>
      <BarFilter>
        <ItemFilter label="Status data">
          <Select value={filter.status_data} onChange={(e) => atur({ status_data: e.target.value })}>
            <option value="">Semua</option>
            <option value="aktif">Aktif</option>
            <option value="konflik">Konflik</option>
            <option value="dibatalkan">Dibatalkan</option>
          </Select>
        </ItemFilter>
        <ItemFilter label="Status pembayaran">
          <Select value={filter.status} onChange={(e) => atur({ status: e.target.value })}>
            <option value="">Semua</option>
            {PILIHAN_STATUS_PENCATATAN.map((s) => (
              <option key={s.nilai} value={s.nilai}>
                {s.label}
              </option>
            ))}
          </Select>
        </ItemFilter>
        <ItemFilter label="Metode">
          <Select value={filter.metode_input} onChange={(e) => atur({ metode_input: e.target.value })}>
            <option value="">Semua</option>
            <option value="scan_qr">Scan QR</option>
            <option value="manual">Manual</option>
          </Select>
        </ItemFilter>
        <ItemFilter label="Petugas">
          <Select value={filter.petugas_id} onChange={(e) => atur({ petugas_id: e.target.value })}>
            <option value="">Semua petugas</option>
            {petugas?.map((p) => (
              <option key={p.id} value={p.id}>
                {p.kode_petugas} · {p.nama}
              </option>
            ))}
          </Select>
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
          kunciBaris={(p) => p.id}
          kosong="Belum ada pencatatan yang cocok."
          kelasBaris={(p) => (p.status_data === 'konflik' ? 'bg-orange-50/70' : p.status_data === 'dibatalkan' ? 'text-slate-400 opacity-70' : undefined)}
          kolom={[
            {
              kunci: 'rumah',
              judul: 'Rumah',
              isi: (p) => (
                <div className="min-w-36">
                  <p className="font-semibold text-slate-900">{p.rumah?.kode_rumah}</p>
                  <p className="text-xs text-slate-500">{p.rumah?.alamat}</p>
                </div>
              ),
            },
            { kunci: 'petugas', judul: 'Petugas', isi: (p) => (p.petugas ? `${p.petugas.nama ?? ''} (${p.petugas.kode_petugas})` : '-') },
            { kunci: 'tagihan', judul: 'Tagihan', className: 'angka', isi: (p) => formatRupiah(p.nominal_tagihan) },
            {
              kunci: 'diterima',
              judul: 'Diterima',
              className: 'angka',
              isi: (p) => (
                <div>
                  <p className="font-medium">{formatRupiah(p.nominal_diterima)}</p>
                  {p.selisih !== 0 && <p className={p.selisih < 0 ? 'text-xs text-red-600' : 'text-xs text-emerald-700'}>{formatSelisih(p.selisih)}</p>}
                </div>
              ),
            },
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
            {
              kunci: 'metode',
              judul: 'Metode',
              sembunyiMobile: true,
              isi: (p) => (p.metode_input === 'manual' ? <Badge nada="kuning">Manual</Badge> : LABEL_METODE[p.metode_input]),
            },
            {
              kunci: 'catatan',
              judul: 'Catatan',
              sembunyiMobile: true,
              isi: (p) => (
                <div className="max-w-56 text-xs">
                  <p>{p.catatan ?? '-'}</p>
                  {p.alasan_batal && <p className="mt-0.5 text-red-700">Batal: {p.alasan_batal}</p>}
                  <p className="mt-0.5 text-slate-400">{formatWaktu(p.dicatat_at_perangkat)}</p>
                </div>
              ),
            },
            {
              kunci: 'aksi',
              judul: <span className="sr-only">Aksi</span>,
              className: 'text-right whitespace-nowrap',
              isi: (p) =>
                dibuka &&
                p.status_data !== 'dibatalkan' && (
                  <div className="flex justify-end gap-1">
                    {p.status_data === 'konflik' && (
                      <Button ukuran="sm" varian="warning" onClick={() => setKonflik(p)}>
                        Selesaikan konflik
                      </Button>
                    )}
                    <Button ukuran="sm" varian="ghost" className="text-red-700" onClick={() => setBatal(p)}>
                      Batalkan
                    </Button>
                  </div>
                ),
            },
          ]}
        />
      )}
      <Pagination meta={data?.meta} onHalaman={(h) => atur({ halaman: h })} />

      <KonflikModal pencatatan={konflik} onTutup={() => setKonflik(null)} />
      <DialogAksi
        terbuka={batal !== null}
        onTutup={() => setBatal(null)}
        judul="Batalkan pencatatan"
        varian="danger"
        labelKonfirmasi="Batalkan pencatatan"
        labelAlasan="Alasan pembatalan"
        pesan={
          <>
            Batalkan pencatatan rumah <strong>{batal?.rumah?.kode_rumah}</strong> oleh {batal?.petugas?.nama} ({formatRupiah(batal?.nominal_diterima)})? Tidak dapat
            dilakukan bila tugas sudah diverifikasi.
          </>
        }
        onKonfirmasi={async (alasan) => {
          await batalkanPencatatan(batal!.id, alasan);
          await qc.invalidateQueries({ queryKey: kunciJimpitan.pencatatan });
          await qc.invalidateQueries({ queryKey: kunciJimpitan.periode });
          toast('Pencatatan dibatalkan.');
        }}
      />
    </Card>
  );
}

function TabBelumDicatat({ periodeId }: { periodeId: string }) {
  const { filter, halaman, atur } = useFilterUrl({ zona_id: '' });
  const { data: zona } = useZona();
  const param = { zona_id: filter.zona_id, halaman, per_halaman: 50 };
  const { data, isPending, error, refetch } = useQuery({
    queryKey: kunciJimpitan.belumDicatat(periodeId, param),
    queryFn: () => rumahBelumDicatat(periodeId, param),
    placeholderData: keepPreviousData,
  });
  return (
    <Card>
      <BarFilter>
        <ItemFilter label="Zona">
          <Select value={filter.zona_id} onChange={(e) => atur({ zona_id: e.target.value })}>
            <option value="">Semua zona</option>
            {zona?.map((z) => (
              <option key={z.id} value={z.id}>
                {z.nama}
              </option>
            ))}
          </Select>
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
          kunciBaris={(r) => r.id}
          kosong="Semua rumah aktif sudah dicatat."
          kolom={[
            { kunci: 'kode', judul: 'Kode', isi: (r) => <span className="font-semibold">{r.kode_rumah}</span> },
            { kunci: 'alamat', judul: 'Alamat', isi: (r) => r.alamat },
            { kunci: 'kk', judul: 'Kepala keluarga', sembunyiMobile: true, isi: (r) => r.nama_kepala_keluarga ?? '-' },
            { kunci: 'zona', judul: 'Zona', isi: (r) => r.zona?.nama ?? '-' },
            { kunci: 'nominal', judul: 'Nominal', className: 'angka', isi: (r) => formatRupiah(r.nominal_default) },
            { kunci: 'status', judul: 'Status', isi: (r) => <StatusBadge status={r.status_hunian} /> },
          ]}
        />
      )}
      <Pagination meta={data?.meta} onHalaman={(h) => atur({ halaman: h })} />
    </Card>
  );
}

export default function DetailPeriodePage() {
  const { periodeId = '' } = useParams();
  const { filter, atur } = useFilterUrl({ tab: 'pencatatan' });
  const qc = useQueryClient();
  const toast = useToast();
  const [tutup, setTutup] = useState(false);
  const { data: periode, isPending, error, refetch } = useQuery({
    queryKey: kunciJimpitan.detailPeriode(periodeId),
    queryFn: () => ambilPeriode(periodeId),
  });

  if (isPending) return <Memuat />;
  if (error) return <KeadaanGalat galat={error} onUlang={() => void refetch()} />;

  const r = periode.ringkasan;
  const dibuka = periode.status === 'dibuka';

  return (
    <>
      <PageHeader
        kembali={<Link to="/jimpitan" className="text-brand-700 hover:underline">‹ Daftar periode</Link>}
        judul={
          <span className="flex flex-wrap items-center gap-2">
            Periode {periode.kode} <StatusBadge status={periode.status} />
          </span>
        }
        deskripsi={`${formatTanggal(periode.tanggal_mulai)} – ${formatTanggal(periode.tanggal_selesai)}${periode.ditutup_at ? ` · ditutup ${formatWaktu(periode.ditutup_at)}` : ''}`}
        aksi={
          <>
            <Link to={`/laporan?tab=jimpitan&periode_id=${periode.id}`} className="text-sm font-medium text-brand-700 hover:underline">
              Laporan periode
            </Link>
            {dibuka && (
              <Button varian="secondary" onClick={() => setTutup(true)}>
                Tutup periode
              </Button>
            )}
          </>
        }
      />
      <div className="mb-5 grid grid-cols-1 gap-3 sm:grid-cols-3">
        <KartuStatistik label="Rumah tercatat" nilai={formatAngka(r?.jumlah_tercatat)} />
        <KartuStatistik label="Total diterima" nilai={formatRupiah(r?.total_diterima)} />
        <KartuStatistik
          label="Konflik"
          nilai={formatAngka(r?.jumlah_konflik)}
          nada={r?.jumlah_konflik ? 'negatif' : 'netral'}
          keterangan={r?.jumlah_konflik ? 'Selesaikan sebelum periode ditutup' : undefined}
        />
      </div>
      <Tabs
        item={[
          { kunci: 'pencatatan', label: 'Pencatatan' },
          { kunci: 'belum', label: 'Rumah belum dicatat' },
        ]}
        aktif={filter.tab as 'pencatatan' | 'belum'}
        onPilih={(tab) => atur({ tab: tab === 'pencatatan' ? '' : tab })}
      />
      {filter.tab === 'belum' ? <TabBelumDicatat periodeId={periode.id} /> : <TabPencatatan periodeId={periode.id} dibuka={dibuka} />}

      <DialogAksi
        terbuka={tutup}
        onTutup={() => setTutup(false)}
        judul={`Tutup periode ${periode.kode}`}
        labelKonfirmasi="Tutup periode"
        varian="warning"
        pesan="Periode hanya dapat ditutup bila semua tugas sudah diverifikasi/dibatalkan dan tidak ada pencatatan konflik. Setelah ditutup, pencatatan baru ditolak."
        onKonfirmasi={async () => {
          await tutupPeriode(periode.id);
          await qc.invalidateQueries({ queryKey: kunciJimpitan.periode });
          toast(`Periode ${periode.kode} ditutup.`);
        }}
      />
    </>
  );
}
