import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { useQueryClient } from '@tanstack/react-query';
import { Alert } from '@/components/ui/Alert';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { DataTable } from '@/components/ui/DataTable';
import { DialogAksi } from '@/components/ui/DialogAksi';
import { Field } from '@/components/ui/Field';
import { Input } from '@/components/ui/Input';
import { Modal } from '@/components/ui/Modal';
import { KeadaanGalat } from '@/components/ui/States';
import { useToast } from '@/components/ui/toast-context';
import { kosongJadiNull, terapkanGalatApi } from '@/lib/form';
import { formatAngka } from '@/lib/format';
import { hapusZona, kunciRumah, simpanZona, useZona } from '../api';
import { skemaZona, type NilaiZona } from '../schemas';
import type { Zona } from '../types';

function FormZona({ zona, urutanBaru, onTutup }: { zona: Zona | null; urutanBaru: number; onTutup: () => void }) {
  const qc = useQueryClient();
  const toast = useToast();
  const [galat, setGalat] = useState<string | null>(null);
  const form = useForm<NilaiZona>({
    resolver: zodResolver(skemaZona),
    defaultValues: { nama: zona?.nama ?? '', keterangan: zona?.keterangan ?? '', urutan: zona?.urutan ?? urutanBaru },
  });
  const { errors, isSubmitting } = form.formState;

  const kirim = form.handleSubmit(async (n) => {
    setGalat(null);
    try {
      await simpanZona(zona?.id ?? null, { nama: n.nama, keterangan: kosongJadiNull(n.keterangan), urutan: n.urutan });
      await qc.invalidateQueries({ queryKey: kunciRumah.zona });
      await qc.invalidateQueries({ queryKey: kunciRumah.semua });
      toast(zona ? 'Zona diperbarui.' : 'Zona ditambahkan.');
      onTutup();
    } catch (err) {
      setGalat(terapkanGalatApi(err, form.setError, ['nama', 'keterangan', 'urutan']).pesan);
    }
  });

  return (
    <form onSubmit={kirim} noValidate className="space-y-4">
      {galat && <Alert nada="galat">{galat}</Alert>}
      <Field label="Nama zona" wajib galat={errors.nama?.message} bantuan="Blok atau gang, mis. Blok A.">
        <Input {...form.register('nama')} />
      </Field>
      <Field label="Keterangan" galat={errors.keterangan?.message}>
        <Input {...form.register('keterangan')} />
      </Field>
      <Field label="Urutan tampil" galat={errors.urutan?.message}>
        <Input type="number" min={0} {...form.register('urutan', { valueAsNumber: true })} />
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

export function TabZona() {
  const { data, isPending, error, refetch } = useZona();
  const qc = useQueryClient();
  const toast = useToast();
  const [form, setForm] = useState<{ zona: Zona | null } | null>(null);
  const [hapus, setHapus] = useState<Zona | null>(null);
  const urutanBaru = (data?.reduce((m, z) => Math.max(m, z.urutan), 0) ?? 0) + 1;

  return (
    <Card
      judul="Zona (blok/gang)"
      aksi={
        <Button ukuran="sm" onClick={() => setForm({ zona: null })}>
          + Tambah zona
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
          kunciBaris={(z) => z.id}
          kosong="Belum ada zona."
          kolom={[
            { kunci: 'urutan', judul: 'Urutan', className: 'w-20', isi: (z) => z.urutan },
            { kunci: 'nama', judul: 'Nama', isi: (z) => <span className="font-medium text-slate-900">{z.nama}</span> },
            { kunci: 'ket', judul: 'Keterangan', isi: (z) => z.keterangan ?? '-' },
            { kunci: 'jumlah', judul: 'Jumlah rumah', className: 'angka', isi: (z) => formatAngka(z.jumlah_rumah ?? 0) },
            {
              kunci: 'aksi',
              judul: <span className="sr-only">Aksi</span>,
              className: 'text-right',
              isi: (z) => (
                <div className="flex justify-end gap-1">
                  <Button ukuran="sm" varian="ghost" onClick={() => setForm({ zona: z })}>
                    Ubah
                  </Button>
                  <Button ukuran="sm" varian="ghost" className="text-red-700" onClick={() => setHapus(z)}>
                    Hapus
                  </Button>
                </div>
              ),
            },
          ]}
        />
      )}
      <Modal terbuka={form !== null} onTutup={() => setForm(null)} judul={form?.zona ? `Ubah zona ${form.zona.nama}` : 'Tambah zona'} ukuran="sm">
        {form && <FormZona zona={form.zona} urutanBaru={urutanBaru} onTutup={() => setForm(null)} />}
      </Modal>
      <DialogAksi
        terbuka={hapus !== null}
        onTutup={() => setHapus(null)}
        judul="Hapus zona"
        pesan={
          <>
            Hapus zona <strong>{hapus?.nama}</strong>? Zona yang masih dipakai rumah tidak dapat dihapus.
          </>
        }
        varian="danger"
        labelKonfirmasi="Hapus"
        onKonfirmasi={async () => {
          await hapusZona(hapus!.id);
          await qc.invalidateQueries({ queryKey: kunciRumah.zona });
          toast('Zona dihapus.');
        }}
      />
    </Card>
  );
}
