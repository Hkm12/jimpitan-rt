import { useState } from 'react';
import { keepPreviousData, useQuery } from '@tanstack/react-query';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { DataTable } from '@/components/ui/DataTable';
import { Select } from '@/components/ui/Input';
import { PageHeader } from '@/components/ui/PageHeader';
import { Pagination } from '@/components/ui/Pagination';
import { BarFilter, ItemFilter, KeadaanGalat } from '@/components/ui/States';
import { StatusBadge } from '@/components/ui/StatusBadge';
import { Tabs } from '@/components/ui/Tabs';
import { useFilterUrl } from '@/hooks/useFilterUrl';
import { formatJam, formatTanggal, formatWaktu } from '@/lib/format';
import { usePilihanPeriode } from '@/features/jimpitan/api';
import { PilihPeriode } from '@/features/jimpitan/components/PilihPeriode';
import { usePilihanPetugas } from '@/features/petugas/api';
import { daftarAbsensi, kunciAbsensi } from '../api';
import { KonfirmasiAbsensiModal } from '../components/KonfirmasiAbsensiModal';
import { KonfirmasiKehadiranModal } from '../components/KonfirmasiKehadiranModal';
import type { Absensi } from '../types';

function Sumber({ s }: { s: string | null }) {
  if (!s) return null;
  return <Badge nada={s === 'offline' ? 'oranye' : 'abu'}>{s === 'offline' ? 'Offline' : 'Online'}</Badge>;
}

export default function AbsensiPage() {
  const { filter, halaman, atur } = useFilterUrl({ periode_id: '', petugas_id: '', status: '' });
  const { data: periode } = usePilihanPeriode();
  const { data: petugas } = usePilihanPetugas();
  const [pilih, setPilih] = useState<Absensi | null>(null);
  const [konfirmasi, setKonfirmasi] = useState<Absensi | null>(null);

  const param = { ...filter, halaman, per_halaman: 25 };
  const { data, isPending, error, refetch } = useQuery({
    queryKey: kunciAbsensi.daftar(param),
    queryFn: () => daftarAbsensi(param),
    placeholderData: keepPreviousData,
  });
  const jumlahTinjau = useQuery({
    queryKey: kunciAbsensi.daftar({ status: 'perlu_tinjauan', per_halaman: 1 }),
    queryFn: () => daftarAbsensi({ status: 'perlu_tinjauan', per_halaman: 1 }),
  }).data?.meta.total;

  return (
    <>
      <PageHeader judul="Absensi Petugas" deskripsi="Waktu resmi memakai jam server (WIB). Absensi offline perlu ditinjau Admin." />
      <Tabs
        item={[
          { kunci: 'semua', label: 'Semua' },
          { kunci: 'perlu_tinjauan', label: 'Perlu tinjauan', jumlah: jumlahTinjau },
        ]}
        aktif={filter.status === 'perlu_tinjauan' ? 'perlu_tinjauan' : 'semua'}
        onPilih={(k) => atur({ status: k === 'semua' ? '' : k })}
      />
      <Card>
        <BarFilter>
          <ItemFilter label="Periode" lebar="w-full sm:w-80">
            <PilihPeriode daftar={periode} nilai={filter.periode_id} onPilih={(id) => atur({ periode_id: id })} denganSemua="Semua periode" />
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
          <ItemFilter label="Status">
            <Select value={filter.status} onChange={(e) => atur({ status: e.target.value })}>
              <option value="">Semua status</option>
              <option value="perlu_tinjauan">Perlu tinjauan</option>
              <option value="masuk">Masuk (belum pulang)</option>
              <option value="selesai">Selesai</option>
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
            kunciBaris={(a) => a.id}
            kosong="Tidak ada absensi yang cocok."
            kelasBaris={(a) => (a.status === 'perlu_tinjauan' ? 'bg-orange-50 hover:bg-orange-100/70' : undefined)}
            kolom={[
              { kunci: 'tanggal', judul: 'Tanggal tugas', isi: (a) => <span className="whitespace-nowrap">{formatTanggal(a.tanggal_tugas)}</span> },
              {
                kunci: 'petugas',
                judul: 'Petugas',
                isi: (a) => (
                  <div>
                    <p className="font-medium">{a.petugas?.nama}</p>
                    <p className="text-xs text-slate-500">{a.petugas?.kode_petugas}</p>
                  </div>
                ),
              },
              {
                kunci: 'masuk',
                judul: 'Masuk',
                isi: (a) => (
                  <div className="space-y-0.5" title={formatWaktu(a.waktu_masuk)}>
                    <p className="font-medium tabular-nums">{formatJam(a.waktu_masuk)}</p>
                    <Sumber s={a.sumber_masuk} />
                  </div>
                ),
              },
              {
                kunci: 'pulang',
                judul: 'Pulang',
                isi: (a) =>
                  a.waktu_pulang ? (
                    <div className="space-y-0.5" title={formatWaktu(a.waktu_pulang)}>
                      <p className="font-medium tabular-nums">{formatJam(a.waktu_pulang)}</p>
                      <Sumber s={a.sumber_pulang} />
                    </div>
                  ) : (
                    <span className="text-slate-400">Belum</span>
                  ),
              },
              { kunci: 'status', judul: 'Status', isi: (a) => <StatusBadge status={a.status} /> },
              {
                kunci: 'kehadiran',
                judul: 'Kehadiran',
                sembunyiMobile: true,
                isi: (a) => (
                  <div className="space-y-0.5">
                    {a.dihitung_hadir === false ? (
                      <Badge nada="merah">Tidak terhitung hadir</Badge>
                    ) : a.dihitung_hadir ? (
                      <Badge nada="hijau">Hadir</Badge>
                    ) : (
                      <span className="text-slate-400">-</span>
                    )}
                    <p className="text-xs text-slate-500">{a.jumlah_penarikan ?? 0} rumah ditarik</p>
                    {a.konfirmasi_manual && (
                      <p className="max-w-56 text-xs text-slate-500" title={a.konfirmasi_manual.catatan ?? undefined}>
                        Konfirmasi manual · {a.konfirmasi_manual.oleh ?? 'Admin'}
                      </p>
                    )}
                  </div>
                ),
              },
              {
                kunci: 'tinjau',
                judul: 'Ditinjau',
                sembunyiMobile: true,
                isi: (a) =>
                  a.ditinjau_at ? (
                    <div className="max-w-56 text-xs">
                      <p>
                        {a.ditinjau_oleh} · {formatWaktu(a.ditinjau_at)}
                      </p>
                      {a.catatan && <p className="text-slate-500">{a.catatan}</p>}
                    </div>
                  ) : (
                    <span className="text-slate-400">-</span>
                  ),
              },
              {
                kunci: 'aksi',
                judul: <span className="sr-only">Aksi</span>,
                className: 'text-right',
                isi: (a) => (
                  <div className="flex flex-wrap justify-end gap-1">
                    {a.dihitung_hadir === false && !a.konfirmasi_manual && (
                      <Button ukuran="sm" varian="secondary" onClick={() => setKonfirmasi(a)}>
                        Konfirmasi hadir
                      </Button>
                    )}
                    {a.status === 'perlu_tinjauan' ? (
                      <Button ukuran="sm" varian="warning" onClick={() => setPilih(a)}>
                        Tinjau
                      </Button>
                    ) : (
                      <Button ukuran="sm" varian="ghost" onClick={() => setPilih(a)}>
                        Koreksi
                      </Button>
                    )}
                  </div>
                ),
              },
            ]}
          />
        )}
        <Pagination meta={data?.meta} onHalaman={(h) => atur({ halaman: h })} />
      </Card>
      <KonfirmasiAbsensiModal absensi={pilih} onTutup={() => setPilih(null)} />
      <KonfirmasiKehadiranModal absensi={konfirmasi} onTutup={() => setKonfirmasi(null)} />
    </>
  );
}
