import { useState } from 'react';
import { keepPreviousData, useQuery, useQueryClient } from '@tanstack/react-query';
import { Link } from 'react-router';
import { Alert } from '@/components/ui/Alert';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { DataTable } from '@/components/ui/DataTable';
import { DialogAksi } from '@/components/ui/DialogAksi';
import { Select } from '@/components/ui/Input';
import { PageHeader } from '@/components/ui/PageHeader';
import { Pagination } from '@/components/ui/Pagination';
import { BarFilter, ItemFilter, KeadaanGalat } from '@/components/ui/States';
import { Tabs } from '@/components/ui/Tabs';
import { useToast } from '@/components/ui/toast-context';
import { useFilterUrl } from '@/hooks/useFilterUrl';
import { keApiError } from '@/lib/http';
import { formatRupiah, formatTanggal, formatWaktu } from '@/lib/format';
import { usePilihanPeriode } from '@/features/jimpitan/api';
import { PilihPeriode } from '@/features/jimpitan/components/PilihPeriode';
import { usePilihanPetugas } from '@/features/petugas/api';
import { usePengaturanNilai } from '@/features/pengaturan/api';
import { tautanNomorKas } from '@/features/kas/types';
import { bebaskanDenda, daftarDenda, kunciDenda, prosesDenda } from '../api';
import { DialogBayarDenda } from '../components/DialogBayarDenda';
import { STATUS_DENDA } from '../lib';
import { RingkasanDenda } from '../components/RingkasanDenda';
import type { Denda, StatusDenda } from '../types';

type TabStatus = StatusDenda | 'semua';

type Info = { nada: 'sukses' | 'info'; judul: string; isi: React.ReactNode };

export default function DendaPage() {
  const { filter, halaman, atur } = useFilterUrl({ status: 'belum_dibayar', periode_id: '', petugas_id: '' });
  const { data: periode } = usePilihanPeriode();
  const { data: petugas } = usePilihanPetugas();
  const nominalDenda = usePengaturanNilai('denda.tidak_hadir');
  const qc = useQueryClient();
  const toast = useToast();
  const [bayar, setBayar] = useState<Denda | null>(null);
  const [bebas, setBebas] = useState<Denda | null>(null);
  const [memproses, setMemproses] = useState(false);
  const [info, setInfo] = useState<Info | null>(null);

  const param = { status: filter.status === 'semua' ? '' : filter.status, periode_id: filter.periode_id, petugas_id: filter.petugas_id, halaman, per_halaman: 25 };
  const { data, isPending, error, refetch } = useQuery({ queryKey: kunciDenda.daftar(param), queryFn: () => daftarDenda(param), placeholderData: keepPreviousData });
  // Ringkasan tidak dipengaruhi tab status (hanya periode & petugas).
  const paramRingkas = { periode_id: filter.periode_id, petugas_id: filter.petugas_id, per_halaman: 1 };
  const ringkasan = useQuery({ queryKey: kunciDenda.daftar(paramRingkas), queryFn: () => daftarDenda(paramRingkas) }).data?.meta.ringkasan;

  const segarkan = async () => {
    await Promise.all([qc.invalidateQueries({ queryKey: kunciDenda.semua }), qc.invalidateQueries({ queryKey: ['kas'] }), qc.invalidateQueries({ queryKey: ['dashboard'] })]);
  };

  const proses = async () => {
    setMemproses(true);
    try {
      const h = await prosesDenda();
      await segarkan();
      setInfo(
        h.nominal === 0
          ? { nada: 'info', judul: 'Denda nonaktif', isi: 'Nominal denda di Pengaturan bernilai 0, sehingga tidak ada denda yang diterbitkan.' }
          : h.diterbitkan === 0
            ? { nada: 'info', judul: 'Tidak ada denda baru', isi: 'Semua jadwal yang sudah lewat batas absensi sudah diproses.' }
            : { nada: 'sukses', judul: `${h.diterbitkan} denda diterbitkan`, isi: `Masing-masing ${formatRupiah(h.nominal)}, total ${formatRupiah(h.diterbitkan * h.nominal)}.` },
      );
    } catch (err) {
      toast(keApiError(err).pesan, 'galat');
    } finally {
      setMemproses(false);
    }
  };

  return (
    <>
      <PageHeader
        judul="Denda Petugas"
        deskripsi="Denda untuk petugas yang tidak hadir pada jadwalnya. Pembayaran denda otomatis menjadi kas masuk kategori “Denda petugas” di buku Kas Denda (terpisah dari kas RT)."
        aksi={
          <Button onClick={proses} memuat={memproses}>
            Proses denda sekarang
          </Button>
        }
      />
      <Alert nada="info" className="mb-4" judul="Aturan denda">
        Petugas yang <strong>tidak absen masuk</strong> pada jadwalnya dikenai denda{' '}
        {nominalDenda !== undefined && nominalDenda !== null ? <strong>{formatRupiah(Number(nominalDenda))}</strong> : 'sesuai pengaturan'}. Denda terbit otomatis
        setiap hari pukul 00.15 WIB mulai <strong>H+2</strong> (setelah batas absensi H+1 lewat), atau saat menekan <em>Proses denda sekarang</em>. Petugas yang{' '}
        <strong>izin</strong>: batalkan jadwalnya di{' '}
        <Link to="/jadwal" className="font-medium underline">
          Jadwal Petugas
        </Link>{' '}
        sebelum hari tugas. Denda yang terlanjur terbit dapat dibebaskan dengan alasan. Nominal & tanggal berlaku diatur di{' '}
        <Link to="/pengaturan" className="font-medium underline">
          Pengaturan
        </Link>
        .
      </Alert>
      {info && (
        <Alert nada={info.nada} judul={info.judul} className="mb-4">
          {info.isi}
        </Alert>
      )}
      <RingkasanDenda data={ringkasan} />
      <Tabs<TabStatus>
        item={[
          { kunci: 'belum_dibayar', label: 'Belum dibayar', jumlah: ringkasan?.jumlah_belum_dibayar },
          { kunci: 'lunas', label: 'Lunas' },
          { kunci: 'dibebaskan', label: 'Dibebaskan' },
          { kunci: 'semua', label: 'Semua' },
        ]}
        aktif={filter.status as TabStatus}
        onPilih={(s) => atur({ status: s === 'belum_dibayar' ? '' : s })}
      />
      <Card>
        <BarFilter>
          <ItemFilter label="Periode" lebar="w-full sm:w-80">
            <PilihPeriode daftar={periode} nilai={filter.periode_id} onPilih={(id) => atur({ periode_id: id })} denganSemua="Semua periode" />
          </ItemFilter>
          <ItemFilter label="Petugas" lebar="w-full sm:w-56">
            <Select value={filter.petugas_id} onChange={(e) => atur({ petugas_id: e.target.value })}>
              <option value="">Semua petugas</option>
              {petugas?.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.nama} ({p.kode_petugas})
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
            kunciBaris={(d) => d.id}
            kosong={filter.status === 'belum_dibayar' ? 'Tidak ada denda yang belum dibayar.' : 'Tidak ada denda.'}
            kolom={[
              {
                kunci: 'tanggal',
                judul: 'Jadwal',
                isi: (d) => (
                  <div className="whitespace-nowrap">
                    <p>{formatTanggal(d.tanggal_tugas)}</p>
                    <p className="text-xs text-slate-500">
                      {d.periode?.kode}
                      {d.zona ? ` · ${d.zona}` : ''}
                    </p>
                  </div>
                ),
              },
              {
                kunci: 'petugas',
                judul: 'Petugas',
                isi: (d) => (
                  <div>
                    <p className="font-medium">{d.petugas?.nama}</p>
                    <p className="text-xs text-slate-500">{d.petugas?.kode_petugas}</p>
                  </div>
                ),
              },
              { kunci: 'nominal', judul: 'Nominal', className: 'angka', isi: (d) => formatRupiah(d.nominal) },
              {
                kunci: 'status',
                judul: 'Status',
                isi: (d) => (
                  <div className="max-w-64 min-w-32 space-y-0.5">
                    <Badge nada={STATUS_DENDA[d.status][1]}>{STATUS_DENDA[d.status][0]}</Badge>
                    {d.status === 'lunas' && (
                      <p className="text-xs text-slate-500">
                        {formatWaktu(d.dibayar_at)}
                        {d.kas && (
                          <>
                            {' · '}
                            <Link to={tautanNomorKas(d.kas.nomor)} className="font-mono text-brand-700 hover:underline">
                              {d.kas.nomor}
                            </Link>
                          </>
                        )}
                      </p>
                    )}
                    {d.status === 'dibebaskan' && (
                      <p className="text-xs text-slate-500">
                        “{d.alasan_bebas}” — {d.dibebaskan_oleh ?? '-'}, {formatWaktu(d.dibebaskan_at)}
                      </p>
                    )}
                  </div>
                ),
              },
              { kunci: 'terbit', judul: 'Terbit', sembunyiMobile: true, isi: (d) => <span className="whitespace-nowrap">{formatWaktu(d.created_at)}</span> },
              {
                kunci: 'aksi',
                judul: <span className="sr-only">Aksi</span>,
                className: 'text-right whitespace-nowrap',
                isi: (d) =>
                  d.status === 'belum_dibayar' && (
                    <div className="flex justify-end gap-1">
                      <Button ukuran="sm" onClick={() => setBayar(d)}>
                        Tandai lunas
                      </Button>
                      <Button ukuran="sm" varian="ghost" onClick={() => setBebas(d)}>
                        Bebaskan
                      </Button>
                    </div>
                  ),
              },
            ]}
          />
        )}
        <Pagination meta={data?.meta} onHalaman={(h) => atur({ halaman: h })} />
      </Card>

      <DialogBayarDenda
        denda={bayar}
        onTutup={() => setBayar(null)}
        onSelesai={async (h) => {
          await segarkan();
          setInfo({
            nada: 'sukses',
            judul: 'Denda lunas',
            isi: h.kas ? (
              <>
                Kas masuk <strong className="font-mono">{h.kas.nomor}</strong> sebesar {formatRupiah(h.nominal)} tercatat dan terverifikasi.{' '}
                <Link to={tautanNomorKas(h.kas.nomor)} className="font-medium underline">
                  Lihat di Kas Denda
                </Link>
              </>
            ) : (
              'Denda ditandai lunas.'
            ),
          });
        }}
      />
      <DialogAksi
        terbuka={bebas !== null}
        onTutup={() => setBebas(null)}
        judul="Bebaskan denda"
        pesan={
          bebas && (
            <>
              Denda {formatRupiah(bebas.nominal)} milik <strong>{bebas.petugas?.nama}</strong> (jadwal {formatTanggal(bebas.tanggal_tugas)}) dibebaskan dan tidak
              ditagih lagi. Tindakan ini tercatat di audit log.
            </>
          )
        }
        labelAlasan="Alasan pembebasan"
        bantuanAlasan="Mis. sakit, ada keperluan mendadak yang sudah dikabarkan."
        labelKonfirmasi="Bebaskan denda"
        varian="warning"
        onKonfirmasi={async (alasan) => {
          if (!bebas) return;
          await bebaskanDenda(bebas.id, alasan);
          await segarkan();
          toast('Denda dibebaskan.');
        }}
      />
    </>
  );
}
