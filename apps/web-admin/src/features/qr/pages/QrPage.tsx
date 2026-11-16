import { useState } from 'react';
import { keepPreviousData, useQuery, useQueryClient } from '@tanstack/react-query';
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
import { useToast } from '@/components/ui/toast-context';
import { useFilterUrl } from '@/hooks/useFilterUrl';
import { formatTanggal } from '@/lib/format';
import { daftarRumah, kunciRumah, useZona } from '@/features/rumah/api';
import type { Rumah } from '@/features/rumah/types';
import { buatQr, buatQrMassal, cabutQr, kunciQr } from '../api';
import { RiwayatQrModal } from '../components/RiwayatQrModal';

export default function QrPage() {
  const { filter, halaman, atur } = useFilterUrl({ cari: '', zona_id: '', punya_qr: '' });
  const { data: zona } = useZona();
  const qc = useQueryClient();
  const toast = useToast();
  const [terpilih, setTerpilih] = useState<Set<string>>(new Set());
  const [buat, setBuat] = useState<Rumah | null>(null);
  const [cabut, setCabut] = useState<Rumah | null>(null);
  const [riwayat, setRiwayat] = useState<Rumah | null>(null);
  const [massal, setMassal] = useState(false);

  const param = {
    cari: filter.cari,
    zona_id: filter.zona_id,
    punya_qr: filter.punya_qr === '' ? undefined : filter.punya_qr === '1',
    halaman,
    per_halaman: 50,
  };
  const { data, isPending, error, refetch } = useQuery({
    queryKey: kunciRumah.daftar(param),
    queryFn: () => daftarRumah(param),
    placeholderData: keepPreviousData,
  });

  const segarkan = async () => {
    await qc.invalidateQueries({ queryKey: kunciRumah.semua });
    await qc.invalidateQueries({ queryKey: kunciQr.semua });
  };

  const ubahPilih = (id: string, pilih: boolean) =>
    setTerpilih((lama) => {
      const baru = new Set(lama);
      if (pilih) baru.add(id);
      else baru.delete(id);
      return baru;
    });
  const halamanBisaDipilih = (data?.data ?? []).filter((r) => r.qr_aktif);
  const semuaTerpilih = halamanBisaDipilih.length > 0 && halamanBisaDipilih.every((r) => terpilih.has(r.id));

  return (
    <>
      <PageHeader
        judul="QR Rumah"
        deskripsi="Setiap rumah memiliki maksimal satu QR aktif. QR lama langsung tidak berlaku saat diganti atau dicabut."
        aksi={
          <>
            <Button varian="secondary" onClick={() => setMassal(true)}>
              Buat QR massal
            </Button>
            {terpilih.size > 0 && (
              <TombolLink varian="secondary" to={`/qr/cetak?rumah=${[...terpilih].join(',')}`}>
                Cetak terpilih ({terpilih.size})
              </TombolLink>
            )}
            <TombolLink varian="primary" to={`/qr/cetak?belum_dicetak=1${filter.zona_id ? `&zona_id=${filter.zona_id}` : ''}`}>
              Cetak label
            </TombolLink>
          </>
        }
      />
      <Card>
        <BarFilter>
          <ItemFilter label="Cari" lebar="w-full sm:w-64">
            <InputCari nilai={filter.cari} onCari={(cari) => atur({ cari })} placeholder="Kode atau alamat rumah" />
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
          <ItemFilter label="QR aktif">
            <Select value={filter.punya_qr} onChange={(e) => atur({ punya_qr: e.target.value })}>
              <option value="">Semua</option>
              <option value="1">Sudah punya QR</option>
              <option value="0">Belum punya QR</option>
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
            kosong="Tidak ada rumah yang cocok."
            kolom={[
              {
                kunci: 'pilih',
                judul: (
                  <input
                    type="checkbox"
                    aria-label="Pilih semua di halaman ini"
                    className="accent-brand-700"
                    checked={semuaTerpilih}
                    onChange={(e) => halamanBisaDipilih.forEach((r) => ubahPilih(r.id, e.target.checked))}
                  />
                ),
                className: 'w-8',
                isi: (r) => (
                  <input
                    type="checkbox"
                    aria-label={`Pilih ${r.kode_rumah}`}
                    className="accent-brand-700"
                    disabled={!r.qr_aktif}
                    checked={terpilih.has(r.id)}
                    onChange={(e) => ubahPilih(r.id, e.target.checked)}
                  />
                ),
              },
              {
                kunci: 'kode',
                judul: 'Rumah',
                isi: (r) => (
                  <div>
                    <p className="font-semibold text-slate-900">{r.kode_rumah}</p>
                    <p className="text-xs text-slate-500">{r.alamat}</p>
                  </div>
                ),
              },
              { kunci: 'zona', judul: 'Zona', sembunyiMobile: true, isi: (r) => r.zona?.nama ?? '-' },
              { kunci: 'hunian', judul: 'Hunian', sembunyiMobile: true, isi: (r) => <StatusBadge status={r.status_hunian} /> },
              {
                kunci: 'qr',
                judul: 'QR aktif',
                isi: (r) =>
                  r.qr_aktif ? (
                    <div className="flex flex-wrap items-center gap-1">
                      <Badge nada="hijau">v{r.qr_aktif.versi}</Badge>
                      {r.qr_aktif.dicetak_at ? (
                        <span className="text-xs text-slate-500">dicetak {formatTanggal(r.qr_aktif.dicetak_at)}</span>
                      ) : (
                        <Badge nada="kuning">Belum dicetak</Badge>
                      )}
                    </div>
                  ) : (
                    <Badge nada="abu">Tidak ada</Badge>
                  ),
              },
              {
                kunci: 'aksi',
                judul: <span className="sr-only">Aksi</span>,
                className: 'text-right whitespace-nowrap',
                isi: (r) => (
                  <div className="flex justify-end gap-1">
                    {r.status_hunian !== 'tidak_aktif' && (
                      <Button ukuran="sm" varian="ghost" onClick={() => setBuat(r)}>
                        {r.qr_aktif ? 'Ganti' : 'Buat QR'}
                      </Button>
                    )}
                    {r.qr_aktif && (
                      <Button ukuran="sm" varian="ghost" className="text-red-700" onClick={() => setCabut(r)}>
                        Cabut
                      </Button>
                    )}
                    <Button ukuran="sm" varian="ghost" onClick={() => setRiwayat(r)}>
                      Riwayat
                    </Button>
                  </div>
                ),
              },
            ]}
          />
        )}
        <Pagination meta={data?.meta} onHalaman={(h) => atur({ halaman: h })} />
      </Card>

      <RiwayatQrModal rumah={riwayat} onTutup={() => setRiwayat(null)} />
      <DialogAksi
        terbuka={buat !== null}
        onTutup={() => setBuat(null)}
        judul={buat?.qr_aktif ? `Ganti QR ${buat.kode_rumah}` : `Buat QR ${buat?.kode_rumah ?? ''}`}
        labelKonfirmasi={buat?.qr_aktif ? 'Ganti QR' : 'Buat QR'}
        varian={buat?.qr_aktif ? 'warning' : 'primary'}
        labelAlasan={buat?.qr_aktif ? 'Alasan penggantian' : undefined}
        alasanWajib={false}
        bantuanAlasan="Mis. stiker rusak atau QR disalin orang lain."
        pesan={
          buat?.qr_aktif
            ? `QR v${buat.qr_aktif.versi} akan dicabut dan langsung tidak berlaku. Cetak dan tempel label baru setelahnya.`
            : 'QR baru dibuat dengan token acak. Cetak labelnya lalu tempel di rumah.'
        }
        onKonfirmasi={async (alasan) => {
          const q = await buatQr(buat!.id, alasan || null);
          await segarkan();
          toast(`QR v${q.versi} untuk ${buat!.kode_rumah} dibuat.`);
        }}
      />
      <DialogAksi
        terbuka={cabut !== null}
        onTutup={() => setCabut(null)}
        judul={`Cabut QR ${cabut?.kode_rumah ?? ''}`}
        varian="danger"
        labelKonfirmasi="Cabut QR"
        labelAlasan="Alasan pencabutan"
        pesan="Setelah dicabut, rumah ini tidak memiliki QR aktif sampai dibuatkan QR baru. Petugas hanya bisa input manual."
        onKonfirmasi={async (alasan) => {
          await cabutQr(cabut!.qr_aktif!.id, alasan);
          await segarkan();
          toast('QR dicabut.');
        }}
      />
      <DialogAksi
        terbuka={massal}
        onTutup={() => setMassal(false)}
        judul="Buat QR massal"
        labelKonfirmasi="Buat QR"
        pesan="Buat QR untuk semua rumah (kecuali tidak aktif) yang belum memiliki QR aktif. QR yang sudah ada tidak diubah."
        onKonfirmasi={async () => {
          const h = await buatQrMassal();
          await segarkan();
          toast(h.jumlah_dibuat > 0 ? `${h.jumlah_dibuat} QR baru dibuat.` : 'Semua rumah sudah memiliki QR aktif.', h.jumlah_dibuat > 0 ? 'sukses' : 'info');
        }}
      />
    </>
  );
}
