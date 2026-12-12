import { useState } from 'react';
import { keepPreviousData, useQuery } from '@tanstack/react-query';
import { Card } from '@/components/ui/Card';
import { Input, Select } from '@/components/ui/Input';
import { PageHeader } from '@/components/ui/PageHeader';
import { Pagination } from '@/components/ui/Pagination';
import { Memuat } from '@/components/ui/Spinner';
import { BarFilter, ItemFilter, KeadaanGalat, KeadaanKosong } from '@/components/ui/States';
import { useFilterUrl } from '@/hooks/useFilterUrl';
import { useZona } from '@/features/rumah/api';
import { daftarFotoGaleri, kunciRegu } from '../api';
import { FotoReguModal } from '../components/FotoReguModal';
import { UbinFotoGaleri } from '../components/UbinFotoGaleri';
import type { FotoGaleri } from '../types';

/**
 * Galeri Absen (tambahan Ilham 2026-12-08): arsip foto dokumentasi penyerahan regu —
 * dokumentasi kegiatan Karang Taruna. Foto bersifat opsional bagi petugas, jadi malam
 * atau regu tanpa foto adalah hal yang wajar, bukan kesalahan.
 */
export default function GaleriPage() {
  const { filter, halaman, atur } = useFilterUrl({ bulan: '', zona_id: '' });
  const { data: zona } = useZona();
  const [terpilih, setTerpilih] = useState<FotoGaleri | null>(null);

  const param = { bulan: filter.bulan, zona_id: filter.zona_id, halaman, per_halaman: 24 };
  const { data, isPending, error, refetch } = useQuery({
    queryKey: kunciRegu.galeri(param),
    queryFn: () => daftarFotoGaleri(param),
    placeholderData: keepPreviousData,
  });

  return (
    <>
      <PageHeader
        judul="Galeri Absen"
        deskripsi="Arsip foto regu saat penyerahan setoran ke bendahara — dokumentasi kegiatan Karang Taruna. Foto bersifat opsional, jadi regu tanpa foto pada suatu malam adalah hal yang wajar."
      />
      <Card>
        <BarFilter>
          <ItemFilter label="Bulan">
            <Input type="month" value={filter.bulan} onChange={(e) => atur({ bulan: e.target.value })} />
          </ItemFilter>
          <ItemFilter label="Regu">
            <Select value={filter.zona_id} onChange={(e) => atur({ zona_id: e.target.value })}>
              <option value="">Semua regu</option>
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
        ) : isPending ? (
          <div className="p-4">
            <Memuat />
          </div>
        ) : !data || data.data.length === 0 ? (
          <div className="p-4">
            <KeadaanKosong judul="Belum ada foto pada pilihan ini">
              Foto penyerahan bersifat opsional bagi petugas, jadi wajar bila sebagian malam atau regu belum memiliki foto. Foto yang
              diambil regu saat penyerahan akan tampil di sini sebagai arsip kegiatan.
            </KeadaanKosong>
          </div>
        ) : (
          <div className="grid grid-cols-2 gap-4 p-4 sm:grid-cols-3 xl:grid-cols-4">
            {data.data.map((f) => (
              <UbinFotoGaleri key={f.id} foto={f} onKlik={() => setTerpilih(f)} />
            ))}
          </div>
        )}
        <Pagination meta={data?.meta} onHalaman={(h) => atur({ halaman: h })} />
      </Card>
      <FotoReguModal serahanId={terpilih?.id ?? null} onTutup={() => setTerpilih(null)} />
    </>
  );
}
