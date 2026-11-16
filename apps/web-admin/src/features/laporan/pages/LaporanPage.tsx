import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Alert } from '@/components/ui/Alert';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { Input, Select } from '@/components/ui/Input';
import { PageHeader } from '@/components/ui/PageHeader';
import { Memuat } from '@/components/ui/Spinner';
import { BarFilter, ItemFilter, KeadaanGalat, KeadaanKosong } from '@/components/ui/States';
import { Tabs } from '@/components/ui/Tabs';
import { useFilterUrl } from '@/hooks/useFilterUrl';
import { keApiError } from '@/lib/http';
import { awalBulanWib, hariIniWib } from '@/lib/format';
import { pilihPeriodeBerjalan, usePilihanPeriode } from '@/features/jimpitan/api';
import { PilihPeriode } from '@/features/jimpitan/components/PilihPeriode';
import { BUKU_KAS, keBuku, LABEL_BUKU } from '@/features/kas/types';
import { kunciLaporan, laporanJimpitan, laporanKas, laporanPetugas, laporanTunggakan, unduhCsvLaporan, type ParamLaporan } from '../api';
import { TampilanJimpitan, TampilanKas, TampilanPetugas, TampilanTunggakan } from '../components/TampilanLaporan';
import type { JenisLaporan } from '../types';

const TAB: Array<{ kunci: JenisLaporan; label: string }> = [
  { kunci: 'jimpitan', label: 'Jimpitan per periode' },
  { kunci: 'tunggakan', label: 'Tunggakan' },
  { kunci: 'petugas', label: 'Kinerja petugas' },
  { kunci: 'kas', label: 'Buku kas' },
];

export default function LaporanPage() {
  const { filter, atur } = useFilterUrl({ tab: 'jimpitan', periode_id: '', buku: 'kas_rt', dari: awalBulanWib(), sampai: hariIniWib() });
  const jenis = (TAB.some((t) => t.kunci === filter.tab) ? filter.tab : 'jimpitan') as JenisLaporan;
  const periode = usePilihanPeriode();
  const periodeId = filter.periode_id || pilihPeriodeBerjalan(periode.data)?.id || '';
  const [mengunduh, setMengunduh] = useState(false);
  const [galatUnduh, setGalatUnduh] = useState<string | null>(null);

  const buku = keBuku(filter.buku);
  const param: ParamLaporan =
    jenis === 'jimpitan' ? { periode_id: periodeId } : jenis === 'kas' ? { dari: filter.dari, sampai: filter.sampai, buku } : { dari: filter.dari, sampai: filter.sampai };
  const rentangValid = jenis === 'jimpitan' ? Boolean(periodeId) : Boolean(filter.dari && filter.sampai && filter.dari <= filter.sampai);

  const q = useQuery({
    queryKey: kunciLaporan(jenis, param),
    queryFn: async () => {
      switch (jenis) {
        case 'jimpitan':
          return { jenis, data: await laporanJimpitan(periodeId) } as const;
        case 'tunggakan':
          return { jenis, data: await laporanTunggakan(filter.dari, filter.sampai) } as const;
        case 'petugas':
          return { jenis, data: await laporanPetugas(filter.dari, filter.sampai) } as const;
        case 'kas':
          return { jenis, data: await laporanKas(filter.dari, filter.sampai, buku) } as const;
      }
    },
    enabled: rentangValid,
  });

  const unduh = async () => {
    setMengunduh(true);
    setGalatUnduh(null);
    try {
      await unduhCsvLaporan(jenis, param);
    } catch (err) {
      setGalatUnduh(keApiError(err).pesan);
    } finally {
      setMengunduh(false);
    }
  };

  return (
    <>
      <PageHeader
        judul="Laporan"
        deskripsi="Cetak memakai dialog cetak browser (pilih “Simpan sebagai PDF” untuk berkas PDF). CSV siap dibuka di Excel."
        aksi={
          <>
            <Button varian="secondary" onClick={unduh} memuat={mengunduh} disabled={!rentangValid}>
              Unduh CSV
            </Button>
            <Button onClick={() => window.print()} disabled={!q.data}>
              Cetak
            </Button>
          </>
        }
      />
      <Tabs item={TAB} aktif={jenis} onPilih={(tab) => atur({ tab: tab === 'jimpitan' ? '' : tab })} />
      <Card className="area-cetak">
        <BarFilter>
          {jenis === 'jimpitan' ? (
            <ItemFilter label="Periode" lebar="w-full sm:w-96">
              <PilihPeriode daftar={periode.data} nilai={periodeId} onPilih={(id) => atur({ periode_id: id })} />
            </ItemFilter>
          ) : (
            <>
              <ItemFilter label={jenis === 'tunggakan' ? 'Periode mulai dari' : 'Dari tanggal'} lebar="w-[calc(50%-6px)] sm:w-44">
                <Input type="date" value={filter.dari} onChange={(e) => atur({ dari: e.target.value })} />
              </ItemFilter>
              <ItemFilter label="Sampai tanggal" lebar="w-[calc(50%-6px)] sm:w-44">
                <Input type="date" value={filter.sampai} onChange={(e) => atur({ sampai: e.target.value })} />
              </ItemFilter>
              {jenis === 'kas' && (
                <ItemFilter label="Buku kas" lebar="w-full sm:w-44">
                  <Select value={buku} onChange={(e) => atur({ buku: e.target.value === 'kas_rt' ? '' : e.target.value })}>
                    {BUKU_KAS.map((b) => (
                      <option key={b} value={b}>
                        {LABEL_BUKU[b]}
                      </option>
                    ))}
                  </Select>
                </ItemFilter>
              )}
            </>
          )}
        </BarFilter>
        <div className="p-4 print:p-0">
          {galatUnduh && (
            <Alert nada="galat" className="tanpa-cetak mb-3">
              {galatUnduh}
            </Alert>
          )}
          {!rentangValid ? (
            <KeadaanKosong judul={jenis === 'jimpitan' ? 'Pilih periode' : 'Rentang tanggal tidak valid'}>
              {jenis === 'jimpitan' ? 'Belum ada periode yang dapat dilaporkan.' : 'Tanggal akhir harus sama atau setelah tanggal awal.'}
            </KeadaanKosong>
          ) : q.isPending ? (
            <Memuat />
          ) : q.error ? (
            <KeadaanGalat galat={q.error} onUlang={() => void q.refetch()} />
          ) : q.data.jenis === 'jimpitan' ? (
            <TampilanJimpitan d={q.data.data} />
          ) : q.data.jenis === 'tunggakan' ? (
            <TampilanTunggakan d={q.data.data} />
          ) : q.data.jenis === 'petugas' ? (
            <TampilanPetugas d={q.data.data} />
          ) : (
            <TampilanKas d={q.data.data} />
          )}
        </div>
      </Card>
    </>
  );
}
