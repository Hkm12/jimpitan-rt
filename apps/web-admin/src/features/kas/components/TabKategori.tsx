import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { useQueryClient } from '@tanstack/react-query';
import { Ikon } from '@/components/Ikon';
import { Alert } from '@/components/ui/Alert';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { DataTable } from '@/components/ui/DataTable';
import { DialogAksi } from '@/components/ui/DialogAksi';
import { Field } from '@/components/ui/Field';
import { Input, Select } from '@/components/ui/Input';
import { Modal } from '@/components/ui/Modal';
import { KeadaanGalat } from '@/components/ui/States';
import { AktifBadge, JenisKasBadge } from '@/components/ui/StatusBadge';
import { useToast } from '@/components/ui/toast-context';
import { terapkanGalatApi } from '@/lib/form';
import { formatAngka } from '@/lib/format';
import { buatKategori, hapusKategori, kunciKas, ubahKategori, useKategoriKas } from '../api';
import { skemaKategori, type NilaiKategori } from '../schemas';
import type { KategoriKas } from '../types';

function FormKategori({ kategori, onTutup }: { kategori: KategoriKas | null; onTutup: () => void }) {
  const qc = useQueryClient();
  const toast = useToast();
  const [galat, setGalat] = useState<string | null>(null);
  const form = useForm<NilaiKategori>({
    resolver: zodResolver(skemaKategori),
    defaultValues: { nama: kategori?.nama ?? '', jenis: kategori?.jenis ?? 'keluar' },
  });
  const { errors, isSubmitting } = form.formState;

  const kirim = form.handleSubmit(async (n) => {
    setGalat(null);
    try {
      if (kategori) await ubahKategori(kategori.id, { nama: n.nama });
      else await buatKategori(n);
      await qc.invalidateQueries({ queryKey: kunciKas.kategori });
      toast(kategori ? 'Kategori diperbarui.' : 'Kategori ditambahkan.');
      onTutup();
    } catch (err) {
      setGalat(terapkanGalatApi(err, form.setError, ['nama', 'jenis']).pesan);
    }
  });

  return (
    <form onSubmit={kirim} noValidate className="space-y-4">
      {galat && <Alert nada="galat">{galat}</Alert>}
      <Field label="Nama kategori" wajib galat={errors.nama?.message}>
        <Input {...form.register('nama')} />
      </Field>
      <Field label="Jenis" galat={errors.jenis?.message} bantuan={kategori ? 'Jenis tidak dapat diubah.' : undefined}>
        <Select {...form.register('jenis')} disabled={Boolean(kategori)}>
          <option value="keluar">Kas keluar</option>
          <option value="masuk">Kas masuk</option>
        </Select>
      </Field>
      <div className="flex justify-end gap-2">
        <Button varian="secondary" onClick={onTutup}>
          Batal
        </Button>
        <Button type="submit" memuat={isSubmitting}>
          Simpan
        </Button>
      </div>
    </form>
  );
}

export function TabKategori() {
  const { data, isPending, error, refetch } = useKategoriKas();
  const qc = useQueryClient();
  const toast = useToast();
  const [form, setForm] = useState<{ kategori: KategoriKas | null } | null>(null);
  const [status, setStatus] = useState<KategoriKas | null>(null);
  const [hapus, setHapus] = useState<KategoriKas | null>(null);
  const segarkan = () => qc.invalidateQueries({ queryKey: kunciKas.kategori });

  return (
    <Card
      judul="Kategori kas"
      aksi={
        <Button ukuran="sm" onClick={() => setForm({ kategori: null })}>
          + Tambah kategori
        </Button>
      }
    >
      {error ? (
        <div className="p-4">
          <KeadaanGalat galat={error} onUlang={() => void refetch()} />
        </div>
      ) : (
        <DataTable
          data={data}
          memuat={isPending}
          kunciBaris={(k) => k.id}
          kolom={[
            {
              kunci: 'nama',
              judul: 'Nama',
              isi: (k) => (
                <span className="flex items-center gap-2 font-medium text-slate-900">
                  {k.sistem && <Ikon nama="kunci" className="h-4 w-4 text-slate-400" />}
                  {k.nama}
                  {k.sistem && <Badge nada="abu">Sistem</Badge>}
                </span>
              ),
            },
            { kunci: 'jenis', judul: 'Jenis', isi: (k) => <JenisKasBadge jenis={k.jenis} /> },
            { kunci: 'status', judul: 'Status', isi: (k) => <AktifBadge aktif={k.aktif} /> },
            { kunci: 'jumlah', judul: 'Transaksi', className: 'angka', isi: (k) => formatAngka(k.jumlah_transaksi ?? 0) },
            {
              kunci: 'aksi',
              judul: <span className="sr-only">Aksi</span>,
              className: 'text-right whitespace-nowrap',
              isi: (k) =>
                k.sistem ? (
                  <span className="text-xs text-slate-400">Terkunci</span>
                ) : (
                  <div className="flex justify-end gap-1">
                    <Button ukuran="sm" varian="ghost" onClick={() => setForm({ kategori: k })}>
                      Ubah
                    </Button>
                    <Button ukuran="sm" varian="ghost" onClick={() => setStatus(k)}>
                      {k.aktif ? 'Nonaktifkan' : 'Aktifkan'}
                    </Button>
                    <Button ukuran="sm" varian="ghost" className="text-red-700" onClick={() => setHapus(k)}>
                      Hapus
                    </Button>
                  </div>
                ),
            },
          ]}
        />
      )}
      <Modal terbuka={form !== null} onTutup={() => setForm(null)} judul={form?.kategori ? 'Ubah kategori' : 'Tambah kategori'} ukuran="sm">
        {form && <FormKategori kategori={form.kategori} onTutup={() => setForm(null)} />}
      </Modal>
      <DialogAksi
        terbuka={status !== null}
        onTutup={() => setStatus(null)}
        judul={status?.aktif ? 'Nonaktifkan kategori' : 'Aktifkan kategori'}
        labelKonfirmasi={status?.aktif ? 'Nonaktifkan' : 'Aktifkan'}
        pesan={status?.aktif ? `Kategori "${status.nama}" tidak dapat dipilih untuk transaksi baru.` : `Aktifkan kembali kategori "${status?.nama ?? ''}"?`}
        onKonfirmasi={async () => {
          await ubahKategori(status!.id, { aktif: !status!.aktif });
          await segarkan();
          toast('Status kategori diperbarui.');
        }}
      />
      <DialogAksi
        terbuka={hapus !== null}
        onTutup={() => setHapus(null)}
        judul="Hapus kategori"
        varian="danger"
        labelKonfirmasi="Hapus"
        pesan={`Hapus kategori "${hapus?.nama ?? ''}"? Kategori yang sudah dipakai transaksi hanya dapat dinonaktifkan.`}
        onKonfirmasi={async () => {
          await hapusKategori(hapus!.id);
          await segarkan();
          toast('Kategori dihapus.');
        }}
      />
    </Card>
  );
}
