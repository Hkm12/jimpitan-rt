import { useEffect, useState } from 'react';
import { keepPreviousData, useQuery, useQueryClient } from '@tanstack/react-query';
import { Alert } from '@/components/ui/Alert';
import { AngkaAnimasi } from '@/components/ui/AngkaAnimasi';
import { Button } from '@/components/ui/Button';
import { KartuStatistik } from '@/components/ui/Card';
import { DataTable, type Kolom } from '@/components/ui/DataTable';
import { DialogAksi } from '@/components/ui/DialogAksi';
import { Select } from '@/components/ui/Input';
import { PageHeader } from '@/components/ui/PageHeader';
import { BarFilter, ItemFilter, KeadaanGalat } from '@/components/ui/States';
import { StatusBadge } from '@/components/ui/StatusBadge';
import { Tabs } from '@/components/ui/Tabs';
import { useToast } from '@/components/ui/toast-context';
import { useFilterUrl } from '@/hooks/useFilterUrl';
import { formatRupiah, formatTanggal, hariIniWib } from '@/lib/format';
import { kunciLunas, rekapLunasBulanan, verifikasiLunas } from '../api';
import { DialogPemutihan } from '../components/DialogPemutihan';
import { pilihanPemutihan } from '../pemutihan';
import { NAMA_BULAN, type PosisiRumahBulanan, type StatusLunasBulanan } from '../types';

type TabStatus = StatusLunasBulanan | 'semua' | 'ada_tunggakan';

/** Rumah masih punya tunggakan bulan sebelumnya (field boleh absen dari backend lama). */
const adaTunggakan = (b: PosisiRumahBulanan) => (b.tunggakan ?? []).some((t) => t.nominal > 0);

/** Baris keterangan di bawah status; bila backend tidak mengirimnya, susun dari rincian tunggakan. */
function barisKeterangan(b: PosisiRumahBulanan): string[] {
  const keterangan = (b.keterangan ?? []).map((k) => k.trim()).filter(Boolean);
  if (keterangan.length > 0) return keterangan;
  return (b.tunggakan ?? [])
    .filter((t) => t.nominal > 0 && t.bulan >= 1 && t.bulan <= 12)
    .map((t) => `Tunggakan ${NAMA_BULAN[t.bulan - 1]} ${t.tahun}: ${formatRupiah(t.nominal)}`);
}

/** Bar progres dengan lebar beranimasi (gaya Fase 2: transisi width 700ms). */
function BarProgres({ persen }: { persen: number }) {
  const [lebar, setLebar] = useState(0);
  useEffect(() => {
    const id = requestAnimationFrame(() => setLebar(Math.min(Math.max(persen, 0), 100)));
    return () => cancelAnimationFrame(id);
  }, [persen]);
  return (
    <div className="h-2 w-full overflow-hidden rounded-full bg-slate-100">
      <div className="h-full rounded-full bg-brand-600 transition-[width] duration-700 ease-out" style={{ width: `${lebar}%` }} />
    </div>
  );
}

export default function LunasBulananPage() {
  const [tahunIni, bulanIni] = hariIniWib().split('-').map(Number);
  const { filter, atur } = useFilterUrl({ tahun: String(tahunIni), bulan: String(bulanIni), status: 'semua' });
  const tahun = Number(filter.tahun) || tahunIni;
  const bulan = Number(filter.bulan) || bulanIni;
  const tab = (filter.status || 'semua') as TabStatus;

  const qc = useQueryClient();
  const toast = useToast();
  const [sasaran, setSasaran] = useState<PosisiRumahBulanan | null>(null);
  const [sasaranPemutihan, setSasaranPemutihan] = useState<PosisiRumahBulanan | null>(null);

  const { data, isPending, error, refetch } = useQuery({
    queryKey: kunciLunas.rekap(tahun, bulan),
    queryFn: () => rekapLunasBulanan(tahun, bulan),
    placeholderData: keepPreviousData,
  });

  const daftar = (data?.rumah ?? []).filter((b) =>
    tab === 'semua' ? true : tab === 'ada_tunggakan' ? adaTunggakan(b) : b.status === tab,
  );
  const jumlahAdaTunggakan = data ? data.rumah.filter(adaTunggakan).length : undefined;
  const tahunPilihan = [tahunIni - 1, tahunIni, tahunIni + 1];

  const kolom: Array<Kolom<PosisiRumahBulanan>> = [
    {
      kunci: 'rumah',
      judul: 'Rumah',
      isi: (b) => (
        <div>
          <p className="font-semibold text-slate-800">{b.rumah.kode_rumah}</p>
          <p className="text-xs text-slate-500">
            {[b.rumah.nama_kepala_keluarga, b.rumah.alamat, b.rumah.zona?.nama].filter(Boolean).join(' · ') || '-'}
          </p>
        </div>
      ),
    },
    { kunci: 'target', judul: 'Target', className: 'angka', isi: (b) => formatRupiah(b.target) },
    { kunci: 'saldo_awal', judul: 'Saldo awal', className: 'angka', isi: (b) => formatRupiah(b.saldo_awal) },
    {
      kunci: 'terbayar',
      judul: 'Terbayar bulan ini',
      className: 'angka',
      isi: (b) => <AngkaAnimasi nilai={b.terbayar_bulan_ini} format={formatRupiah} />,
    },
    {
      kunci: 'progres',
      judul: 'Progres',
      isi: (b) => {
        const persen = b.target > 0 ? (b.total / b.target) * 100 : 100;
        return (
          <div className="min-w-36">
            <BarProgres persen={persen} />
            <p className="mt-1 text-xs text-slate-500 tabular-nums">
              {formatRupiah(b.total)} dari {formatRupiah(b.target)} ({Math.floor(persen)}%)
            </p>
          </div>
        );
      },
    },
    {
      kunci: 'status',
      judul: 'Status',
      isi: (b) => (
        <div>
          <StatusBadge status={b.status} />
          {barisKeterangan(b).map((baris, i) => (
            <p key={`${i}-${baris}`} className={`mt-1 text-xs ${adaTunggakan(b) ? 'font-medium text-amber-700' : 'text-slate-500'}`}>
              {baris}
            </p>
          ))}
        </div>
      ),
    },
    { kunci: 'saldo_depan', judul: 'Saldo bulan depan', className: 'angka', isi: (b) => formatRupiah(b.saldo_bulan_depan) },
    {
      kunci: 'aksi',
      judul: '',
      isi: (b) => {
        const bisaPemutihan = pilihanPemutihan(b, tahun, bulan).length > 0;
        return (
          <div className="flex flex-col items-start gap-1.5">
            {b.status === 'mencapai_target' && (
              <Button ukuran="sm" onClick={() => setSasaran(b)}>
                Verifikasi
              </Button>
            )}
            {b.status === 'lunas_terverifikasi' && b.verifikasi && (
              <span className="text-xs text-slate-500">
                oleh {b.verifikasi.admin?.nama ?? '-'}
                <br />
                {formatTanggal(b.verifikasi.pada)}
              </span>
            )}
            {bisaPemutihan && (
              <Button ukuran="sm" varian="secondary" onClick={() => setSasaranPemutihan(b)}>
                Pemutihan
              </Button>
            )}
            {b.status !== 'mencapai_target' && !(b.status === 'lunas_terverifikasi' && b.verifikasi) && !bisaPemutihan && (
              <span className="text-slate-400">-</span>
            )}
          </div>
        );
      },
    },
  ];

  return (
    <>
      <PageHeader
        judul="Lunas Bulanan"
        deskripsi="Posisi jimpitan per rumah terhadap target bulanan. Pembayaran dihitung dari pencatatan mingguan: saldo kredit bulan sebelumnya ditambah total diterima bulan ini; kelebihan di atas target menjadi saldo bulan berikutnya. Rumah yang mencapai target perlu disahkan admin di sini."
      />
      <Alert nada="info" className="mb-4" judul="Cara membaca">
        Status <strong>Mencapai target</strong> berarti hitungan sistem sudah lunas tetapi belum disahkan. Setelah diverifikasi, status menjadi{' '}
        <strong>Lunas terverifikasi</strong>. Pembayaran yang masuk setelah rumah lunas tetap tercatat dan otomatis menjadi saldo bulan depan.
        Rumah yang masih punya tunggakan bulan sebelumnya diberi keterangan di bawah statusnya dan dapat disaring lewat tab{' '}
        <strong>Ada tunggakan</strong> untuk tutupan akhir bulan; kekurangannya dapat diputihkan lewat tombol <strong>Pemutihan</strong> dengan
        alasan wajib.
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
          <div className="mb-4 grid grid-cols-2 gap-3 md:grid-cols-3 xl:grid-cols-6">
            <KartuStatistik label="Total rumah" nilai={data ? String(data.ringkasan.total_rumah) : '-'} angka={data?.ringkasan.total_rumah} />
            <KartuStatistik label="Lunas terverifikasi" nilai={data ? String(data.ringkasan.lunas_terverifikasi) : '-'} angka={data?.ringkasan.lunas_terverifikasi} nada="positif" />
            <KartuStatistik label="Mencapai target" nilai={data ? String(data.ringkasan.mencapai_target) : '-'} angka={data?.ringkasan.mencapai_target} />
            <KartuStatistik label="Belum lunas" nilai={data ? String(data.ringkasan.belum_lunas) : '-'} angka={data?.ringkasan.belum_lunas} nada="negatif" />
            <KartuStatistik label="Terbayar bulan ini" nilai={data ? formatRupiah(data.ringkasan.total_terbayar) : '-'} angka={data?.ringkasan.total_terbayar} formatNilai={formatRupiah} />
            <KartuStatistik label="Saldo bulan depan" nilai={data ? formatRupiah(data.ringkasan.total_saldo_bulan_depan) : '-'} angka={data?.ringkasan.total_saldo_bulan_depan} formatNilai={formatRupiah} />
          </div>

          <Tabs<TabStatus>
            item={[
              { kunci: 'semua', label: 'Semua', jumlah: data?.ringkasan.total_rumah },
              { kunci: 'lunas_terverifikasi', label: 'Lunas terverifikasi', jumlah: data?.ringkasan.lunas_terverifikasi },
              { kunci: 'mencapai_target', label: 'Mencapai target', jumlah: data?.ringkasan.mencapai_target },
              { kunci: 'belum_lunas', label: 'Belum lunas', jumlah: data?.ringkasan.belum_lunas },
              { kunci: 'ada_tunggakan', label: 'Ada tunggakan', jumlah: jumlahAdaTunggakan },
            ]}
            aktif={tab}
            onPilih={(k) => atur({ status: k === 'semua' ? '' : k })}
          />

          <DataTable
            kolom={kolom}
            data={daftar}
            kunciBaris={(b) => b.rumah.id}
            memuat={isPending}
            kosong={tab === 'ada_tunggakan' ? 'Tidak ada rumah dengan tunggakan bulan sebelumnya.' : 'Tidak ada rumah pada filter ini.'}
          />
        </>
      )}

      <DialogAksi
        terbuka={sasaran !== null}
        onTutup={() => setSasaran(null)}
        judul="Verifikasi lunas bulanan"
        labelKonfirmasi="Verifikasi lunas"
        pesan={
          sasaran && (
            <>
              Sahkan rumah <strong>{sasaran.rumah.kode_rumah}</strong> sebagai lunas untuk{' '}
              <strong>
                {NAMA_BULAN[bulan - 1]} {tahun}
              </strong>
              ? Total terbayar rumah ini {formatRupiah(sasaran.total)} dari target {formatRupiah(sasaran.target)}
              {sasaran.saldo_bulan_depan > 0 && <> — kelebihan {formatRupiah(sasaran.saldo_bulan_depan)} menjadi saldo bulan depan</>}.
            </>
          )
        }
        onKonfirmasi={async () => {
          if (!sasaran) return;
          await verifikasiLunas(sasaran.rumah.id, tahun, bulan);
          await qc.invalidateQueries({ queryKey: kunciLunas.semua });
          toast(`Rumah ${sasaran.rumah.kode_rumah} disahkan lunas ${NAMA_BULAN[bulan - 1]} ${tahun}.`);
          setSasaran(null);
        }}
      />

      <DialogPemutihan
        posisi={sasaranPemutihan}
        tahun={tahun}
        bulan={bulan}
        onTutup={() => setSasaranPemutihan(null)}
        onSelesai={async (pilihan, nominal) => {
          await qc.invalidateQueries({ queryKey: kunciLunas.semua });
          toast(
            `Pemutihan rumah ${sasaranPemutihan?.rumah.kode_rumah ?? ''} untuk ${NAMA_BULAN[pilihan.bulan - 1]} ${pilihan.tahun}${
              nominal !== undefined ? ` sebesar ${formatRupiah(nominal)}` : ' (seluruh kekurangan)'
            } tercatat.`,
          );
        }}
      />
    </>
  );
}
