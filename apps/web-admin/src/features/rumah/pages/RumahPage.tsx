import { useState } from 'react';
import { useQuery, useQueryClient, keepPreviousData } from '@tanstack/react-query';
import { Link } from 'react-router';
import { InputCari } from '@/components/InputCari';
import { Badge } from '@/components/ui/Badge';
import { Button, TombolLink } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { DataTable } from '@/components/ui/DataTable';
import { DialogAksi } from '@/components/ui/DialogAksi';
import { Select } from '@/components/ui/Input';
import { PageHeader } from '@/components/ui/PageHeader';
import { Pagination } from '@/components/ui/Pagination';
import { BarFilter, ItemFilter, KeadaanGalat } from '@/components/ui/States';
import { StatusBadge } from '@/components/ui/StatusBadge';
import { Tabs } from '@/components/ui/Tabs';
import { useToast } from '@/components/ui/toast-context';
import { useFilterUrl } from '@/hooks/useFilterUrl';
import { formatRupiah } from '@/lib/format';
import { daftarRumah, hapusRumah, kunciRumah, useZona } from '../api';
import { FormRumahModal } from '../components/FormRumahModal';
import { RiwayatNominalModal } from '../components/RiwayatNominalModal';
import { TabZona } from '../components/TabZona';
import { PILIHAN_STATUS_HUNIAN, type Rumah } from '../types';

export default function RumahPage() {
  const { filter, halaman, atur } = useFilterUrl({ tab: 'rumah', cari: '', zona_id: '', status_hunian: '' });
  const { data: zona } = useZona();
  const qc = useQueryClient();
  const toast = useToast();
  const [form, setForm] = useState<{ rumah: Rumah | null } | null>(null);
  const [riwayat, setRiwayat] = useState<Rumah | null>(null);
  const [hapus, setHapus] = useState<Rumah | null>(null);

  const param = { cari: filter.cari, zona_id: filter.zona_id, status_hunian: filter.status_hunian, halaman, per_halaman: 25 };
  const { data, isPending, isFetching, error, refetch } = useQuery({
    queryKey: kunciRumah.daftar(param),
    queryFn: () => daftarRumah(param),
    placeholderData: keepPreviousData,
    enabled: filter.tab === 'rumah',
  });

  return (
    <>
      <PageHeader
        judul="Rumah & Zona"
        deskripsi="Data rumah warga, nominal jimpitan default, dan pembagian zona."
        aksi={
          filter.tab === 'rumah' && (
            <>
              <TombolLink to="/rumah/impor">Impor CSV</TombolLink>
              <Button onClick={() => setForm({ rumah: null })}>+ Tambah rumah</Button>
            </>
          )
        }
      />
      <Tabs
        item={[
          { kunci: 'rumah', label: 'Rumah', jumlah: data?.meta.total },
          { kunci: 'zona', label: 'Zona', jumlah: zona?.length },
        ]}
        aktif={filter.tab as 'rumah' | 'zona'}
        onPilih={(tab) => atur({ tab: tab === 'rumah' ? '' : tab })}
      />

      {filter.tab === 'zona' ? (
        <TabZona />
      ) : (
        <Card>
          <BarFilter>
            <ItemFilter label="Cari" lebar="w-full sm:w-64">
              <InputCari nilai={filter.cari} onCari={(cari) => atur({ cari })} placeholder="Kode, alamat, kepala keluarga" />
            </ItemFilter>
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
            <ItemFilter label="Status hunian">
              <Select value={filter.status_hunian} onChange={(e) => atur({ status_hunian: e.target.value })}>
                <option value="">Semua status</option>
                {PILIHAN_STATUS_HUNIAN.map((s) => (
                  <option key={s.nilai} value={s.nilai}>
                    {s.label}
                  </option>
                ))}
              </Select>
            </ItemFilter>
            {isFetching && !isPending && <span className="pb-2 text-xs text-slate-400">Memuat…</span>}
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
              kosong="Tidak ada rumah yang cocok dengan filter."
              kolom={[
                {
                  kunci: 'kode',
                  judul: 'Kode',
                  isi: (r) => <span className="font-semibold text-slate-900">{r.kode_rumah}</span>,
                },
                {
                  kunci: 'alamat',
                  judul: 'Alamat / KK',
                  isi: (r) => (
                    <div className="min-w-48">
                      <p>{r.alamat}</p>
                      <p className="text-xs text-slate-500">
                        {r.nama_kepala_keluarga ?? 'KK belum diisi'}
                        {r.no_hp && ` · ${r.no_hp}`}
                      </p>
                    </div>
                  ),
                },
                { kunci: 'zona', judul: 'Zona', sembunyiMobile: true, isi: (r) => r.zona?.nama ?? '-' },
                { kunci: 'nominal', judul: 'Nominal', className: 'angka', isi: (r) => formatRupiah(r.nominal_default) },
                { kunci: 'status', judul: 'Status', isi: (r) => <StatusBadge status={r.status_hunian} /> },
                {
                  kunci: 'qr',
                  judul: 'QR',
                  sembunyiMobile: true,
                  isi: (r) =>
                    r.qr_aktif ? (
                      <Badge nada="hijau">v{r.qr_aktif.versi}</Badge>
                    ) : (
                      <Link to={`/qr?cari=${encodeURIComponent(r.kode_rumah)}`} className="text-xs text-amber-700 hover:underline">
                        Belum ada
                      </Link>
                    ),
                },
                {
                  kunci: 'aksi',
                  judul: <span className="sr-only">Aksi</span>,
                  className: 'text-right whitespace-nowrap',
                  isi: (r) => (
                    <div className="flex justify-end gap-1">
                      <Button ukuran="sm" varian="ghost" onClick={() => setForm({ rumah: r })}>
                        Ubah
                      </Button>
                      <Button ukuran="sm" varian="ghost" onClick={() => setRiwayat(r)}>
                        Riwayat
                      </Button>
                      <Button ukuran="sm" varian="ghost" className="text-red-700" onClick={() => setHapus(r)}>
                        Hapus
                      </Button>
                    </div>
                  ),
                },
              ]}
            />
          )}
          <Pagination meta={data?.meta} onHalaman={(h) => atur({ halaman: h })} />
        </Card>
      )}

      <FormRumahModal terbuka={form !== null} rumah={form?.rumah ?? null} onTutup={() => setForm(null)} />
      <RiwayatNominalModal rumah={riwayat} onTutup={() => setRiwayat(null)} />
      <DialogAksi
        terbuka={hapus !== null}
        onTutup={() => setHapus(null)}
        judul="Hapus rumah"
        varian="danger"
        labelKonfirmasi="Hapus rumah"
        pesan={
          <>
            Hapus rumah <strong>{hapus?.kode_rumah}</strong> ({hapus?.alamat})? QR aktifnya ikut dicabut. Riwayat pencatatan lama tetap tersimpan.
          </>
        }
        onKonfirmasi={async () => {
          await hapusRumah(hapus!.id);
          await qc.invalidateQueries({ queryKey: kunciRumah.semua });
          await qc.invalidateQueries({ queryKey: kunciRumah.zona });
          toast(`Rumah ${hapus!.kode_rumah} dihapus.`);
        }}
      />
    </>
  );
}
