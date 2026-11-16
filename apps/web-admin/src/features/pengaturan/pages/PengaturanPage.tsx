import { useEffect, useState } from 'react';
import { useForm, useWatch } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { useQueryClient } from '@tanstack/react-query';
import { Alert } from '@/components/ui/Alert';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { Field } from '@/components/ui/Field';
import { Input } from '@/components/ui/Input';
import { PageHeader } from '@/components/ui/PageHeader';
import { Memuat } from '@/components/ui/Spinner';
import { KeadaanGalat } from '@/components/ui/States';
import { useToast } from '@/components/ui/toast-context';
import { terapkanGalatApi } from '@/lib/form';
import { formatRupiah } from '@/lib/format';
import { kunciPengaturan, simpanPengaturan, usePengaturan } from '../api';
import { skemaPengaturan, type NilaiPengaturan } from '../schemas';
import type { ItemPengaturan, KunciPengaturan } from '../types';

/** Pemetaan kunci pengaturan API ↔ field form. */
const URUTAN: Array<[KunciPengaturan, keyof NilaiPengaturan]> = [
  ['rt.nama', 'rt_nama'],
  ['rt.alamat', 'rt_alamat'],
  ['jimpitan.nominal_default', 'nominal_default'],
  ['denda.tidak_hadir', 'denda_tidak_hadir'],
  ['denda.berlaku_mulai', 'denda_berlaku_mulai'],
  ['mobile.versi_minimum', 'versi_minimum'],
];

function keNilaiForm(data: ItemPengaturan[]): NilaiPengaturan {
  const ambil = (k: KunciPengaturan) => data.find((p) => p.kunci === k)?.nilai;
  return {
    rt_nama: String(ambil('rt.nama') ?? ''),
    rt_alamat: String(ambil('rt.alamat') ?? ''),
    nominal_default: Number(ambil('jimpitan.nominal_default') ?? 0),
    denda_tidak_hadir: Number(ambil('denda.tidak_hadir') ?? 0),
    denda_berlaku_mulai: String(ambil('denda.berlaku_mulai') ?? '').slice(0, 10),
    versi_minimum: String(ambil('mobile.versi_minimum') ?? '1.0.0'),
  };
}

export default function PengaturanPage() {
  const { data, isPending, error, refetch } = usePengaturan();
  const qc = useQueryClient();
  const toast = useToast();
  const [galat, setGalat] = useState<string | null>(null);

  const form = useForm<NilaiPengaturan>({ resolver: zodResolver(skemaPengaturan) });
  const { errors, isSubmitting, isDirty } = form.formState;

  useEffect(() => {
    if (data) form.reset(keNilaiForm(data));
  }, [data, form]);

  const keterangan = (k: KunciPengaturan) => data?.find((p) => p.kunci === k)?.keterangan;
  const nominal = useWatch({ control: form.control, name: 'nominal_default' });
  const denda = useWatch({ control: form.control, name: 'denda_tidak_hadir' });

  const kirimForm = form.handleSubmit(async (nilai) => {
    setGalat(null);
    const awal = data ? keNilaiForm(data) : null;
    // Kirim hanya kunci yang berubah. Catatan: backend menolak nilai null untuk rt.alamat (kolom NOT NULL,
    // dan string kosong diubah menjadi null oleh middleware Laravel), sehingga alamat tidak dapat dikosongkan.
    if (awal && awal.rt_alamat !== '' && nilai.rt_alamat === '') {
      form.setError('rt_alamat', { type: 'manual', message: 'Alamat tidak dapat dikosongkan. Isi "-" bila tidak ada.' });
      return;
    }
    const isi = URUTAN.filter(([, field]) => !awal || awal[field] !== nilai[field]).map(([kunci, field]) => ({
      kunci,
      // Tanggal berlaku denda boleh kosong → null.
      nilai: field === 'denda_berlaku_mulai' && nilai[field] === '' ? null : nilai[field],
    }));
    if (isi.length === 0) return;
    try {
      const hasil = await simpanPengaturan(isi);
      qc.setQueryData(kunciPengaturan.semua, hasil);
      form.reset(keNilaiForm(hasil));
      toast('Pengaturan tersimpan.');
    } catch (err) {
      // Galat datang sebagai `pengaturan.{i}.nilai` sesuai urutan item yang dikirim.
      const peta = Object.fromEntries(
        isi.map((item, i) => [`pengaturan.${i}.nilai`, URUTAN.find(([k]) => k === item.kunci)![1]]),
      );
      setGalat(terapkanGalatApi(err, form.setError, URUTAN.map(([, f]) => f), peta).pesan);
    }
  });

  return (
    <>
      <PageHeader judul="Pengaturan" deskripsi="Identitas RT, nominal default rumah baru, denda petugas tidak hadir, dan versi minimum aplikasi Android." />
      {isPending ? (
        <Memuat />
      ) : error ? (
        <KeadaanGalat galat={error} onUlang={() => void refetch()} />
      ) : (
        <Card className="max-w-2xl">
          <form onSubmit={kirimForm} className="space-y-5 p-5" noValidate>
            {galat && <Alert nada="galat">{galat}</Alert>}
            <Field label="Nama RT" wajib galat={errors.rt_nama?.message} bantuan={keterangan('rt.nama')}>
              <Input {...form.register('rt_nama')} placeholder="RT 05 / RW 02" />
            </Field>
            <Field label="Alamat / wilayah RT" galat={errors.rt_alamat?.message} bantuan={keterangan('rt.alamat')}>
              <Input {...form.register('rt_alamat')} />
            </Field>
            <Field
              label="Nominal default rumah baru (Rp)"
              wajib
              galat={errors.nominal_default?.message}
              bantuan={`${keterangan('jimpitan.nominal_default') ?? ''} Saat ini: ${formatRupiah(Number.isFinite(nominal) ? nominal : null)}.`}
            >
              <Input type="number" inputMode="numeric" min={0} step={500} {...form.register('nominal_default', { valueAsNumber: true })} />
            </Field>
            <fieldset className="space-y-4 rounded-md border border-slate-200 p-4">
              <legend className="px-1 text-sm font-semibold text-slate-700">Denda petugas tidak hadir</legend>
              <Field
                label="Nominal denda (Rp)"
                wajib
                galat={errors.denda_tidak_hadir?.message}
                bantuan={`${keterangan('denda.tidak_hadir') ?? ''} Saat ini: ${Number.isFinite(denda) && denda > 0 ? formatRupiah(denda) : 'nonaktif'}.`}
              >
                <Input type="number" inputMode="numeric" min={0} step={1000} {...form.register('denda_tidak_hadir', { valueAsNumber: true })} />
              </Field>
              <Field label="Denda berlaku mulai tanggal" galat={errors.denda_berlaku_mulai?.message} bantuan={keterangan('denda.berlaku_mulai')}>
                <Input type="date" {...form.register('denda_berlaku_mulai')} />
              </Field>
            </fieldset>
            <Field label="Versi minimum aplikasi Android" wajib galat={errors.versi_minimum?.message} bantuan={keterangan('mobile.versi_minimum')}>
              <Input {...form.register('versi_minimum')} placeholder="1.0.0" />
            </Field>
            <p className="text-xs text-slate-500">
              Zona waktu (WIB) dan hari mulai periode (Senin) mengikuti konfigurasi server dan tidak dapat diubah di sini.
            </p>
            <div className="flex justify-end gap-2">
              <Button varian="secondary" disabled={!isDirty || isSubmitting} onClick={() => data && form.reset(keNilaiForm(data))}>
                Batalkan perubahan
              </Button>
              <Button type="submit" memuat={isSubmitting} disabled={!isDirty}>
                Simpan
              </Button>
            </div>
          </form>
        </Card>
      )}
    </>
  );
}
