import { useState } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { Link } from 'react-router';
import { Alert } from '@/components/ui/Alert';
import { Badge } from '@/components/ui/Badge';
import { Button, TombolLink } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { DataTable } from '@/components/ui/DataTable';
import { Field } from '@/components/ui/Field';
import { Input } from '@/components/ui/Input';
import { PageHeader } from '@/components/ui/PageHeader';
import { useToast } from '@/components/ui/toast-context';
import { keApiError, simpanBlob } from '@/lib/http';
import { formatAngka } from '@/lib/format';
import { imporRumah, kunciRumah } from '../api';
import { KOLOM_CSV, templatCsv } from '../schemas';
import type { HasilImpor } from '../types';

const MAKS_BYTE = 1024 * 1024;

export default function ImporRumahPage() {
  const qc = useQueryClient();
  const toast = useToast();
  const [berkas, setBerkas] = useState<File | null>(null);
  const [kunciInput, setKunciInput] = useState(0);
  const [hasil, setHasil] = useState<HasilImpor | null>(null);
  const [selesai, setSelesai] = useState<HasilImpor | null>(null);
  const [galat, setGalat] = useState<string | null>(null);
  const [memproses, setMemproses] = useState<'pratinjau' | 'impor' | null>(null);

  const pilihBerkas = (f: File | null) => {
    setHasil(null);
    setSelesai(null);
    setGalat(null);
    if (f && f.size > MAKS_BYTE) {
      setGalat('Ukuran berkas maksimal 1 MB.');
      setBerkas(null);
      return;
    }
    setBerkas(f);
  };

  const jalankan = async (pratinjau: boolean) => {
    if (!berkas) return;
    setGalat(null);
    setMemproses(pratinjau ? 'pratinjau' : 'impor');
    try {
      const h = await imporRumah(berkas, pratinjau);
      if (pratinjau) {
        setHasil(h);
      } else if (h.galat.length > 0) {
        setHasil(h);
        setGalat('Impor dibatalkan karena ada baris galat. Tidak ada data yang disimpan.');
      } else {
        setSelesai(h);
        setHasil(null);
        setBerkas(null);
        setKunciInput((k) => k + 1);
        await qc.invalidateQueries({ queryKey: kunciRumah.semua });
        await qc.invalidateQueries({ queryKey: kunciRumah.zona });
        toast(`${h.dibuat} rumah berhasil diimpor.`);
      }
    } catch (err) {
      const g = keApiError(err);
      setGalat(g.galatField('berkas') ?? g.pesan);
    } finally {
      setMemproses(null);
    }
  };

  const bisaImpor = hasil !== null && hasil.galat.length === 0 && hasil.dibuat > 0;

  return (
    <>
      <PageHeader
        judul="Impor Rumah dari CSV"
        kembali={<Link to="/rumah" className="text-brand-700 hover:underline">‹ Rumah & Zona</Link>}
        deskripsi="Periksa berkas lebih dulu (pratinjau), lalu konfirmasi untuk menyimpan. Impor bersifat semua-atau-tidak."
        aksi={
          <Button varian="secondary" onClick={() => simpanBlob(new Blob([templatCsv()], { type: 'text/csv;charset=utf-8' }), 'templat-impor-rumah.csv')}>
            Unduh templat CSV
          </Button>
        }
      />

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
        <Card judul="1. Pilih berkas" className="lg:col-span-1">
          <div className="space-y-4 p-4">
            <Field label="Berkas CSV" bantuan="Maks. 1 MB dan 2.000 baris. Pemisah koma atau titik koma.">
              <Input key={kunciInput} type="file" accept=".csv,text/csv,text/plain" onChange={(e) => pilihBerkas(e.target.files?.[0] ?? null)} />
            </Field>
            <Button className="w-full" varian="secondary" disabled={!berkas} memuat={memproses === 'pratinjau'} onClick={() => jalankan(true)}>
              Periksa (pratinjau)
            </Button>
            <div className="rounded-md bg-slate-50 p-3 text-xs text-slate-600">
              <p className="mb-1 font-semibold text-slate-700">Kolom</p>
              <p>
                Wajib: <code>kode_rumah</code>, <code>alamat</code>.
              </p>
              <p className="mt-1">
                Opsional: {KOLOM_CSV.slice(2).map((k, i) => (
                  <span key={k}>
                    <code>{k}</code>
                    {i < KOLOM_CSV.length - 3 ? ', ' : ''}
                  </span>
                ))}
                .
              </p>
              <ul className="mt-2 list-disc space-y-0.5 pl-4">
                <li>Kode rumah yang sudah ada dilewati.</li>
                <li>Zona dicocokkan berdasarkan nama; zona baru dibuat otomatis.</li>
                <li>Nominal kosong memakai nominal default di Pengaturan.</li>
                <li>
                  <code>status_hunian</code>: dihuni, kosong, atau tidak_aktif (default dihuni).
                </li>
              </ul>
            </div>
          </div>
        </Card>

        <Card judul="2. Hasil pemeriksaan" className="lg:col-span-2">
          <div className="space-y-4 p-4">
            {galat && <Alert nada="galat">{galat}</Alert>}
            {selesai && (
              <Alert nada="sukses" judul="Impor selesai">
                {formatAngka(selesai.dibuat)} rumah ditambahkan, {formatAngka(selesai.dilewati.length)} dilewati
                {selesai.zona_baru.length > 0 && `, zona baru: ${selesai.zona_baru.join(', ')}`}.{' '}
                <Link to="/rumah" className="font-medium underline">
                  Lihat daftar rumah
                </Link>
              </Alert>
            )}
            {!hasil && !selesai && !galat && <p className="text-sm text-slate-500">Pilih berkas lalu klik “Periksa (pratinjau)”.</p>}
            {hasil && (
              <>
                <div className="flex flex-wrap gap-2">
                  <Badge nada="hijau">Akan dibuat: {formatAngka(hasil.dibuat)}</Badge>
                  <Badge nada="abu">Dilewati: {formatAngka(hasil.dilewati.length)}</Badge>
                  <Badge nada={hasil.galat.length ? 'merah' : 'abu'}>Galat: {formatAngka(hasil.galat.length)}</Badge>
                  {hasil.zona_baru.length > 0 && <Badge nada="biru">Zona baru: {hasil.zona_baru.join(', ')}</Badge>}
                </div>
                {hasil.galat.length > 0 && (
                  <div>
                    <p className="mb-2 text-sm font-medium text-red-700">Perbaiki baris berikut lalu periksa ulang:</p>
                    <DataTable
                      padat
                      data={hasil.galat}
                      kunciBaris={(g) => `${g.baris}-${g.pesan}`}
                      kolom={[
                        { kunci: 'baris', judul: 'Baris', className: 'w-20', isi: (g) => (g.baris > 0 ? g.baris : '-') },
                        { kunci: 'pesan', judul: 'Galat', isi: (g) => <span className="text-red-700">{g.pesan}</span> },
                      ]}
                    />
                  </div>
                )}
                {hasil.dilewati.length > 0 && (
                  <details className="text-sm">
                    <summary className="cursor-pointer text-slate-600">Baris dilewati karena kode rumah sudah ada ({hasil.dilewati.length})</summary>
                    <p className="mt-2 text-slate-600">{hasil.dilewati.map((d) => `${d.kode_rumah} (baris ${d.baris})`).join(', ')}</p>
                  </details>
                )}
                {hasil.galat.length === 0 && hasil.dibuat === 0 && <Alert nada="info">Tidak ada rumah baru untuk diimpor.</Alert>}
                <div className="flex justify-end gap-2 border-t border-slate-100 pt-4">
                  <TombolLink to="/rumah">Batal</TombolLink>
                  <Button disabled={!bisaImpor} memuat={memproses === 'impor'} onClick={() => jalankan(false)}>
                    Konfirmasi impor {bisaImpor && `(${formatAngka(hasil.dibuat)} rumah)`}
                  </Button>
                </div>
              </>
            )}
          </div>
        </Card>
      </div>
    </>
  );
}
