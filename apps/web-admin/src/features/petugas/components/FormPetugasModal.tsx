import { useState } from 'react';
import { useForm, type UseFormReturn } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { useQueryClient } from '@tanstack/react-query';
import { Alert } from '@/components/ui/Alert';
import { Button } from '@/components/ui/Button';
import { Field } from '@/components/ui/Field';
import { Input, Textarea } from '@/components/ui/Input';
import { Modal } from '@/components/ui/Modal';
import { useToast } from '@/components/ui/toast-context';
import { kosongJadiNull, terapkanGalatApi } from '@/lib/form';
import { buatPetugas, kunciPetugas, ubahPetugas } from '../api';
import { skemaPetugasBaru, skemaUbahPetugas, type NilaiPetugasBaru, type NilaiUbahPetugas } from '../schemas';
import type { Petugas } from '../types';

type Props = { terbuka: boolean; petugas: Petugas | null; onTutup: () => void };

export function FormPetugasModal({ terbuka, petugas, onTutup }: Props) {
  return (
    <Modal terbuka={terbuka} onTutup={onTutup} judul={petugas ? `Ubah petugas ${petugas.kode_petugas}` : 'Tambah petugas'} ukuran="lg">
      {terbuka && (petugas ? <FormUbah petugas={petugas} onTutup={onTutup} /> : <FormBaru onTutup={onTutup} />)}
    </Modal>
  );
}

function FieldUmum({ form }: { form: UseFormReturn<NilaiUbahPetugas> | UseFormReturn<NilaiPetugasBaru> }) {
  const f = form as UseFormReturn<NilaiUbahPetugas>;
  const e = f.formState.errors;
  return (
    <>
      <Field label="Nama lengkap" wajib galat={e.nama?.message}>
        <Input {...f.register('nama')} />
      </Field>
      <Field label="Kode petugas" galat={e.kode_petugas?.message} bantuan="Kosongkan agar dibuat otomatis (P001, P002, …).">
        <Input {...f.register('kode_petugas')} className="uppercase" />
      </Field>
      <Field label="Nomor HP" galat={e.no_hp?.message}>
        <Input type="tel" {...f.register('no_hp')} />
      </Field>
      <Field label="Email" galat={e.email?.message} bantuan="Opsional.">
        <Input type="email" {...f.register('email')} />
      </Field>
      <Field label="Catatan" galat={e.catatan?.message} className="sm:col-span-2">
        <Textarea rows={2} {...f.register('catatan')} />
      </Field>
    </>
  );
}

function Tombol({ onTutup, memuat }: { onTutup: () => void; memuat: boolean }) {
  return (
    <div className="flex justify-end gap-2 border-t border-slate-100 pt-4">
      <Button varian="secondary" onClick={onTutup} disabled={memuat}>
        Batal
      </Button>
      <Button type="submit" memuat={memuat}>
        Simpan
      </Button>
    </div>
  );
}

function FormBaru({ onTutup }: { onTutup: () => void }) {
  const qc = useQueryClient();
  const toast = useToast();
  const [galat, setGalat] = useState<string | null>(null);
  const form = useForm<NilaiPetugasBaru>({
    resolver: zodResolver(skemaPetugasBaru),
    defaultValues: { nama: '', username: '', password: '', kode_petugas: '', email: '', no_hp: '', catatan: '' },
  });
  const { errors, isSubmitting } = form.formState;

  const kirim = form.handleSubmit(async (n) => {
    setGalat(null);
    try {
      const p = await buatPetugas({
        nama: n.nama,
        username: n.username.toLowerCase(),
        password: n.password,
        kode_petugas: kosongJadiNull(n.kode_petugas)?.toUpperCase() ?? null,
        email: kosongJadiNull(n.email),
        no_hp: kosongJadiNull(n.no_hp),
        catatan: kosongJadiNull(n.catatan),
      });
      await qc.invalidateQueries({ queryKey: kunciPetugas.semua });
      toast(`Petugas ${p.nama} (${p.kode_petugas}) ditambahkan. Wajib ganti password saat login pertama.`);
      onTutup();
    } catch (err) {
      setGalat(terapkanGalatApi(err, form.setError, ['nama', 'username', 'password', 'kode_petugas', 'email', 'no_hp', 'catatan']).pesan);
    }
  });

  return (
    <form onSubmit={kirim} noValidate className="space-y-4">
      {galat && <Alert nada="galat">{galat}</Alert>}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <Field label="Username" wajib galat={errors.username?.message} bantuan="Untuk login aplikasi Android. Tidak dapat diubah.">
          <Input autoComplete="off" {...form.register('username')} />
        </Field>
        <Field label="Password awal" wajib galat={errors.password?.message} bantuan="Min. 8 karakter, huruf & angka.">
          <Input type="text" autoComplete="off" {...form.register('password')} />
        </Field>
        <FieldUmum form={form} />
      </div>
      <Tombol onTutup={onTutup} memuat={isSubmitting} />
    </form>
  );
}

function FormUbah({ petugas, onTutup }: { petugas: Petugas; onTutup: () => void }) {
  const qc = useQueryClient();
  const toast = useToast();
  const [galat, setGalat] = useState<string | null>(null);
  const form = useForm<NilaiUbahPetugas>({
    resolver: zodResolver(skemaUbahPetugas),
    defaultValues: {
      nama: petugas.nama,
      kode_petugas: petugas.kode_petugas,
      email: petugas.email ?? '',
      no_hp: petugas.no_hp ?? '',
      catatan: petugas.catatan ?? '',
    },
  });

  const kirim = form.handleSubmit(async (n) => {
    setGalat(null);
    try {
      await ubahPetugas(petugas.id, {
        nama: n.nama,
        kode_petugas: kosongJadiNull(n.kode_petugas)?.toUpperCase() ?? petugas.kode_petugas,
        email: kosongJadiNull(n.email),
        no_hp: kosongJadiNull(n.no_hp),
        catatan: kosongJadiNull(n.catatan),
      });
      await qc.invalidateQueries({ queryKey: kunciPetugas.semua });
      toast('Data petugas diperbarui.');
      onTutup();
    } catch (err) {
      setGalat(terapkanGalatApi(err, form.setError, ['nama', 'kode_petugas', 'email', 'no_hp', 'catatan']).pesan);
    }
  });

  return (
    <form onSubmit={kirim} noValidate className="space-y-4">
      {galat && <Alert nada="galat">{galat}</Alert>}
      <p className="text-sm text-slate-500">
        Username: <span className="font-medium text-slate-700">{petugas.username}</span>
      </p>
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <FieldUmum form={form} />
      </div>
      <Tombol onTutup={onTutup} memuat={form.formState.isSubmitting} />
    </form>
  );
}
