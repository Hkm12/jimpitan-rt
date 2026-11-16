import { useState } from 'react';
import { keepPreviousData, useQuery, useQueryClient } from '@tanstack/react-query';
import { Link } from 'react-router';
import { InputCari } from '@/components/InputCari';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { Card, KartuStatistik } from '@/components/ui/Card';
import { DataTable } from '@/components/ui/DataTable';
import { DialogAksi } from '@/components/ui/DialogAksi';
import { Input, Select } from '@/components/ui/Input';
import { PageHeader } from '@/components/ui/PageHeader';
import { Pagination } from '@/components/ui/Pagination';
import { BarFilter, ItemFilter, KeadaanGalat } from '@/components/ui/States';
import { JenisKasBadge, StatusBadge } from '@/components/ui/StatusBadge';
import { Tabs } from '@/components/ui/Tabs';
import { useToast } from '@/components/ui/toast-context';
import { useFilterUrl } from '@/hooks/useFilterUrl';
import { cn } from '@/lib/cn';
import { keApiError } from '@/lib/http';
import { formatRupiah, formatTanggal, formatWaktu } from '@/lib/format';
import { ambilSaldo, balikKas, batalkanKas, daftarKas, hapusKas, kunciKas, unduhLampiran, useKategoriKas, verifikasiKas } from '../api';
import { FormKasModal } from '../components/FormKasModal';
import { TabKategori } from '../components/TabKategori';
import { BUKU_KAS, keBuku, LABEL_BUKU, labelSumber, type Kas } from '../types';

type Aksi = { jenis: 'verifikasi' | 'batalkan' | 'hapus' | 'balik'; kas: Kas };

export default function KasPage() {
  const { filter, halaman, atur } = useFilterUrl({ tab: 'buku', buku: 'kas_rt', dari: '', sampai: '', jenis: '', status: '', sumber: '', kategori_id: '', cari: '' });
  const { data: kategori } = useKategoriKas();
  const qc = useQueryClient();
  const toast = useToast();
  const [form, setForm] = useState<{ kas: Kas | null } | null>(null);
  const [aksi, setAksi] = useState<Aksi | null>(null);

  const { tab, ...f } = filter;
  const buku = keBuku(filter.buku);
  const param = { ...f, buku, halaman, per_halaman: 25 };
  const saldo = useQuery({ queryKey: kunciKas.saldo(buku), queryFn: () => ambilSaldo(buku) });
  const { data, isPending, error, refetch } = useQuery({
    queryKey: kunciKas.daftar(param),
    queryFn: () => daftarKas(param),
    placeholderData: keepPreviousData,
    enabled: tab === 'buku',
  });

  const segarkan = async () => {
    await qc.invalidateQueries({ queryKey: kunciKas.semua });
    await qc.invalidateQueries({ queryKey: ['dashboard'] });
  };

  const unduh = async (kas: Kas) => {
    try {
      await unduhLampiran(kas);
    } catch (err) {
      toast(keApiError(err).pesan, 'galat');
    }
  };

  const k = aksi?.kas;
  const konfigAksi = aksi && {
    verifikasi: {
      judul: `Verifikasi ${k?.nomor}`,
      label: 'Verifikasi',
      varian: 'primary' as const,
      pesan: `Verifikasi transaksi ${k?.jenis} ${formatRupiah(k?.nominal)} (${k?.keterangan})? Setelah diverifikasi transaksi tidak dapat diubah atau dihapus; koreksi hanya lewat transaksi pembalik.`,
      alasan: undefined,
      jalankan: () => verifikasiKas(k!.id),
      sukses: 'Transaksi diverifikasi.',
    },
    batalkan: {
      judul: `Batalkan draft ${k?.nomor}`,
      label: 'Batalkan draft',
      varian: 'warning' as const,
      pesan: 'Draft akan berstatus dibatalkan dan tetap tercatat untuk jejak audit.',
      alasan: 'Alasan pembatalan',
      jalankan: (a: string) => batalkanKas(k!.id, a),
      sukses: 'Draft dibatalkan.',
    },
    hapus: {
      judul: `Hapus draft ${k?.nomor}`,
      label: 'Hapus draft',
      varian: 'danger' as const,
      pesan: 'Draft dan lampirannya dihapus permanen.',
      alasan: undefined,
      jalankan: () => hapusKas(k!.id),
      sukses: 'Draft dihapus.',
    },
    balik: {
      judul: `Balik transaksi ${k?.nomor}`,
      label: 'Buat transaksi pembalik',
      varian: 'danger' as const,
      pesan: `Sistem membuat transaksi ${k?.jenis === 'masuk' ? 'keluar' : 'masuk'} ${formatRupiah(k?.nominal)} yang merujuk ${k?.nomor} di buku yang sama (${LABEL_BUKU[keBuku(k?.buku)]}). Transaksi asal tetap tersimpan. Satu transaksi hanya dapat dibalik sekali.`,
      alasan: 'Alasan koreksi',
      jalankan: (a: string) => balikKas(k!.id, a),
      sukses: 'Transaksi pembalik dibuat.',
    },
  }[aksi.jenis];

  return (
    <>
      <PageHeader
        judul="Buku Kas"
        deskripsi="Saldo dihitung dari transaksi terverifikasi. Transaksi terverifikasi tidak dapat dihapus; koreksi memakai transaksi pembalik."
        aksi={tab === 'buku' && <Button onClick={() => setForm({ kas: null })}>+ Transaksi manual</Button>}
      />
      <div className="mb-4 flex flex-wrap items-center gap-3">
        <div className="inline-flex rounded-lg bg-slate-200/70 p-1" role="radiogroup" aria-label="Buku kas">
          {BUKU_KAS.map((b) => (
            <button
              key={b}
              type="button"
              role="radio"
              aria-checked={buku === b}
              onClick={() => atur({ buku: b === 'kas_rt' ? '' : b })}
              className={cn(
                'rounded-md px-4 py-1.5 text-sm font-medium',
                buku === b ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-600 hover:text-slate-900',
              )}
            >
              {LABEL_BUKU[b]}
            </button>
          ))}
        </div>
        <p className="text-xs text-slate-500">
          {buku === 'denda'
            ? 'Uang denda petugas dicatat terpisah dari kas RT (nomor DM/DK).'
            : 'Kas umum RT: jimpitan & transaksi manual (nomor KM/KK). Uang denda ada di Kas Denda.'}
        </p>
      </div>
      <div className="mb-5 grid grid-cols-1 gap-3 sm:grid-cols-3">
        <KartuStatistik label={`Saldo ${LABEL_BUKU[buku]}`} nilai={formatRupiah(saldo.data?.saldo)} />
        <KartuStatistik label="Total masuk" nilai={formatRupiah(saldo.data?.total_masuk)} nada="positif" />
        <KartuStatistik label="Total keluar" nilai={formatRupiah(saldo.data?.total_keluar)} nada="negatif" />
      </div>
      <Tabs
        item={[
          { kunci: 'buku', label: 'Buku kas' },
          { kunci: 'kategori', label: 'Kategori' },
        ]}
        aktif={tab as 'buku' | 'kategori'}
        onPilih={(t) => atur({ tab: t === 'buku' ? '' : t })}
      />
      {tab === 'kategori' ? (
        <TabKategori />
      ) : (
        <Card>
          <BarFilter>
            <ItemFilter label="Cari" lebar="w-full sm:w-52">
              <InputCari nilai={filter.cari} onCari={(cari) => atur({ cari })} placeholder="Nomor / keterangan" />
            </ItemFilter>
            <ItemFilter label="Dari tanggal" lebar="w-[calc(50%-6px)] sm:w-40">
              <Input type="date" value={filter.dari} onChange={(e) => atur({ dari: e.target.value })} />
            </ItemFilter>
            <ItemFilter label="Sampai tanggal" lebar="w-[calc(50%-6px)] sm:w-40">
              <Input type="date" value={filter.sampai} onChange={(e) => atur({ sampai: e.target.value })} />
            </ItemFilter>
            <ItemFilter label="Jenis" lebar="w-[calc(50%-6px)] sm:w-32">
              <Select value={filter.jenis} onChange={(e) => atur({ jenis: e.target.value })}>
                <option value="">Semua</option>
                <option value="masuk">Masuk</option>
                <option value="keluar">Keluar</option>
              </Select>
            </ItemFilter>
            <ItemFilter label="Status" lebar="w-[calc(50%-6px)] sm:w-36">
              <Select value={filter.status} onChange={(e) => atur({ status: e.target.value })}>
                <option value="">Semua</option>
                <option value="draft">Draft</option>
                <option value="diverifikasi">Diverifikasi</option>
                <option value="dibatalkan">Dibatalkan</option>
              </Select>
            </ItemFilter>
            <ItemFilter label="Sumber" lebar="w-[calc(50%-6px)] sm:w-36">
              <Select value={filter.sumber} onChange={(e) => atur({ sumber: e.target.value })}>
                <option value="">Semua</option>
                <option value="jimpitan">Jimpitan</option>
                <option value="manual">Manual</option>
                <option value="pembalikan">Pembalikan</option>
                <option value="denda">Denda</option>
              </Select>
            </ItemFilter>
            <ItemFilter label="Kategori" lebar="w-[calc(50%-6px)] sm:w-44">
              <Select value={filter.kategori_id} onChange={(e) => atur({ kategori_id: e.target.value })}>
                <option value="">Semua</option>
                {kategori?.map((kt) => (
                  <option key={kt.id} value={kt.id}>
                    {kt.nama} ({kt.jenis})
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
              kunciBaris={(x) => x.id}
              kosong="Tidak ada transaksi."
              kelasBaris={(x) => (x.status === 'dibatalkan' ? 'opacity-60' : x.status === 'draft' ? 'bg-amber-50/50' : undefined)}
              kolom={[
                {
                  kunci: 'tanggal',
                  judul: 'Tanggal / Nomor',
                  isi: (x) => (
                    <div className="whitespace-nowrap">
                      <p>{formatTanggal(x.tanggal)}</p>
                      <p className="font-mono text-xs text-slate-500">{x.nomor}</p>
                    </div>
                  ),
                },
                {
                  kunci: 'ket',
                  judul: 'Keterangan',
                  isi: (x) => (
                    <div className="max-w-72 min-w-44">
                      <p>{x.keterangan}</p>
                      <p className="mt-0.5 flex flex-wrap items-center gap-1 text-xs text-slate-500">
                        <Badge nada={keBuku(x.buku) === 'denda' ? 'oranye' : 'teal'}>{LABEL_BUKU[keBuku(x.buku)]}</Badge>
                        {x.kategori?.nama} · {labelSumber(x.sumber)}
                        {x.setoran_id && (
                          <Link to={`/setoran-regu/${x.setoran_id}`} className="font-medium text-brand-700 hover:underline">
                            Setoran regu ›
                          </Link>
                        )}
                        {x.sumber === 'denda' && (
                          <Link to="/denda?status=lunas" className="font-medium text-brand-700 hover:underline">
                            Daftar denda ›
                          </Link>
                        )}
                        {x.tugas_id && (
                          <Link to={`/verifikasi/${x.tugas_id}`} className="font-medium text-brand-700 hover:underline">
                            Tugas ›
                          </Link>
                        )}
                        {x.transaksi_asal && <Badge nada="ungu">Membalik {x.transaksi_asal.nomor}</Badge>}
                        {x.dibalik_oleh && <Badge nada="ungu">Dibalik oleh {x.dibalik_oleh.nomor}</Badge>}
                      </p>
                      {x.alasan_batal && <p className="text-xs text-red-700">Batal: {x.alasan_batal}</p>}
                    </div>
                  ),
                },
                { kunci: 'jenis', judul: 'Jenis', isi: (x) => <JenisKasBadge jenis={x.jenis} /> },
                {
                  kunci: 'nominal',
                  judul: 'Nominal',
                  className: 'angka',
                  isi: (x) => (
                    <span className={x.jenis === 'masuk' ? 'font-medium text-emerald-700' : 'font-medium text-red-700'}>
                      {x.jenis === 'masuk' ? '+' : '−'}
                      {formatRupiah(x.nominal)}
                    </span>
                  ),
                },
                {
                  kunci: 'status',
                  judul: 'Status',
                  isi: (x) => (
                    <div title={x.diverifikasi_at ? `Diverifikasi ${x.diverifikasi_oleh ?? ''} ${formatWaktu(x.diverifikasi_at)}` : undefined}>
                      <StatusBadge status={x.status} />
                    </div>
                  ),
                },
                {
                  kunci: 'aksi',
                  judul: <span className="sr-only">Aksi</span>,
                  className: 'text-right whitespace-nowrap',
                  isi: (x) => (
                    <div className="flex flex-wrap justify-end gap-1">
                      {x.ada_lampiran && (
                        <Button ukuran="sm" varian="ghost" onClick={() => unduh(x)}>
                          Lampiran
                        </Button>
                      )}
                      {x.status === 'draft' && (
                        <>
                          <Button ukuran="sm" varian="ghost" onClick={() => setForm({ kas: x })}>
                            Ubah
                          </Button>
                          <Button ukuran="sm" varian="primary" onClick={() => setAksi({ jenis: 'verifikasi', kas: x })}>
                            Verifikasi
                          </Button>
                          <Button ukuran="sm" varian="ghost" onClick={() => setAksi({ jenis: 'batalkan', kas: x })}>
                            Batalkan
                          </Button>
                          <Button ukuran="sm" varian="ghost" className="text-red-700" onClick={() => setAksi({ jenis: 'hapus', kas: x })}>
                            Hapus
                          </Button>
                        </>
                      )}
                      {x.status === 'diverifikasi' && x.sumber !== 'pembalikan' && !x.dibalik_oleh && (
                        <Button ukuran="sm" varian="ghost" className="text-red-700" onClick={() => setAksi({ jenis: 'balik', kas: x })}>
                          Balik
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
      )}

      <FormKasModal terbuka={form !== null} kas={form?.kas ?? null} onTutup={() => setForm(null)} bukuAwal={buku} />
      <DialogAksi
        terbuka={aksi !== null}
        onTutup={() => setAksi(null)}
        judul={konfigAksi?.judul ?? ''}
        labelKonfirmasi={konfigAksi?.label}
        varian={konfigAksi?.varian}
        pesan={konfigAksi?.pesan}
        labelAlasan={konfigAksi?.alasan}
        maksAlasan={aksi?.jenis === 'balik' ? 200 : 255}
        onKonfirmasi={async (alasan) => {
          if (!konfigAksi) return;
          await konfigAksi.jalankan(alasan);
          await segarkan();
          toast(konfigAksi.sukses);
        }}
      />
    </>
  );
}
