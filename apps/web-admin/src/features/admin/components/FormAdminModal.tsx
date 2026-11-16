import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { useQueryClient } from '@tanstack/react-query';
import { Alert } from '@/components/ui/Alert';
import { Button } from '@/components/ui/Button';
import { Field } from '@/components/ui/Field';
import { Input } from '@/components/ui/Input';
import { Modal } from '@/components/ui/Modal';
import { useToast } from '@/components/ui/toast-context';
import { kosongJadiNull, terapkanGalatApi } from '@/lib/form';
import { buatAdmin, kunciAdmin, ubahAdmin } from '../api';
import { skemaAdminBaru, skemaUbahAdmin, type NilaiAdminBaru, type NilaiUbahAdmin } from '../schemas';
import type { SuperAdmin } from '../types';

export function FormAdminModal({ terbuka, admin, onTutup }: { terbuka: boolean; admin: SuperAdmin | null; onTutup: () => void }) {
  return (
    <Modal terbuka={terbuka} onTutup={onTutup} judul={admin ? `Ubah ${admin.nama}` : 'Tambah Super Admin'}>
      {terbuka && (admin ? <FormUbah admin={admin} onTutup={onTutup} /> : <FormBaru onTutup={onTutup} />)}
    </Modal>
  );
}

function FormBaru({ onTutup }: { onTutup: () => void }) {
  const qc = useQueryClient();
  const toast = useToast();
  const [galat, setGalat] = useState<string | null>(null);
  const form = useForm<NilaiAdminBaru>({ resolver: zodResolver(skemaAdminBaru), defaultValues: { nama: '', username: '', email: '', password: '' } });
  const { errors, isSubmitting } = form.formState;

  const kirim = form.handleSubmit(async (n) => {
    setGalat(null);
    try {
      await buatAdmin({ nama: n.nama, username: n.username.toLowerCase(), email: kosongJadiNull(n.email), password: n.password });
      await qc.invalidateQueries({ queryKey: kunciAdmin.semua });
      toast('Super Admin ditambahkan. Wajib ganti password saat login pertama.');
      onTutup();
    } catch (err) {
      setGalat(terapkanGalatApi(err, form.setError, ['nama', 'username', 'email', 'password']).pesan);
    }
  });

  return (
    <form onSubmit={kirim} noValidate className="space-y-4">
      {galat && <Alert nada="galat">{galat}</Alert>}
      <Field label="Nama" wajib galat={errors.nama?.message}>
        <Input {...form.register('nama')} />
      </Field>
      <Field label="Username" wajib galat={errors.username?.message} bantuan="Tidak dapat diubah setelah dibuat.">
        <Input autoComplete="off" {...form.register('username')} />
      </Field>
      <Field label="Email" galat={errors.email?.message} bantuan="Opsional; dapat dipakai untuk login.">
        <Input type="email" {...form.register('email')} />
      </Field>
      <Field label="Password awal" wajib galat={errors.password?.message} bantuan="Min. 8 karakter, huruf & angka.">
        <Input type="text" autoComplete="off" {...form.register('password')} />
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

function FormUbah({ admin, onTutup }: { admin: SuperAdmin; onTutup: () => void }) {
  const qc = useQueryClient();
  const toast = useToast();
  const [galat, setGalat] = useState<string | null>(null);
  const form = useForm<NilaiUbahAdmin>({ resolver: zodResolver(skemaUbahAdmin), defaultValues: { nama: admin.nama, email: admin.email ?? '' } });
  const { errors, isSubmitting } = form.formState;

  const kirim = form.handleSubmit(async (n) => {
    setGalat(null);
    try {
      await ubahAdmin(admin.id, { nama: n.nama, email: kosongJadiNull(n.email) });
      await qc.invalidateQueries({ queryKey: kunciAdmin.semua });
      toast('Data admin diperbarui.');
      onTutup();
    } catch (err) {
      setGalat(terapkanGalatApi(err, form.setError, ['nama', 'email']).pesan);
    }
  });

  return (
    <form onSubmit={kirim} noValidate className="space-y-4">
      {galat && <Alert nada="galat">{galat}</Alert>}
      <p className="text-sm text-slate-500">
        Username: <span className="font-medium text-slate-700">{admin.username}</span>
      </p>
      <Field label="Nama" wajib galat={errors.nama?.message}>
        <Input {...form.register('nama')} />
      </Field>
      <Field label="Email" galat={errors.email?.message}>
        <Input type="email" {...form.register('email')} />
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
