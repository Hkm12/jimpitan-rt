import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { Alert } from './ui/Alert';
import { Button } from './ui/Button';
import { Field } from './ui/Field';
import { Input } from './ui/Input';
import { Modal } from './ui/Modal';
import { terapkanGalatApi } from '@/lib/form';
import { skemaPasswordBaru } from '@/features/auth/schemas';

const skema = z
  .object({ password_baru: skemaPasswordBaru, ulangi: z.string() })
  .refine((v) => v.password_baru === v.ulangi, { path: ['ulangi'], message: 'Konfirmasi password tidak sama.' });
type Nilai = z.infer<typeof skema>;

type Props = {
  /** Nama akun yang direset; null = modal tertutup. */
  nama: string | null;
  onTutup: () => void;
  onKirim: (passwordBaru: string) => Promise<unknown>;
};

/** Reset password akun lain (petugas/admin). Akun wajib ganti password saat login berikutnya; semua sesinya dicabut (A-81). */
export function ResetPasswordModal({ nama, onTutup, onKirim }: Props) {
  return (
    <Modal terbuka={nama !== null} onTutup={onTutup} judul={`Reset password ${nama ?? ''}`} ukuran="sm">
      {nama !== null && <IsiReset onTutup={onTutup} onKirim={onKirim} />}
    </Modal>
  );
}

function IsiReset({ onTutup, onKirim }: Omit<Props, 'nama'>) {
  const [galat, setGalat] = useState<string | null>(null);
  const form = useForm<Nilai>({ resolver: zodResolver(skema), defaultValues: { password_baru: '', ulangi: '' } });
  const { errors, isSubmitting } = form.formState;

  const kirim = form.handleSubmit(async (n) => {
    setGalat(null);
    try {
      await onKirim(n.password_baru);
      onTutup();
    } catch (err) {
      setGalat(terapkanGalatApi(err, form.setError, ['password_baru']).pesan);
    }
  });

  return (
    <form onSubmit={kirim} noValidate className="space-y-4">
      <Alert nada="peringatan">Semua sesi & perangkat akun ini akan dicabut. Pemilik akun wajib mengganti password saat login berikutnya.</Alert>
      {galat && <Alert nada="galat">{galat}</Alert>}
      <Field label="Password baru" wajib galat={errors.password_baru?.message} bantuan="Minimal 8 karakter, berisi huruf dan angka.">
        <Input type="text" autoComplete="off" {...form.register('password_baru')} />
      </Field>
      <Field label="Ulangi password baru" wajib galat={errors.ulangi?.message}>
        <Input type="text" autoComplete="off" {...form.register('ulangi')} />
      </Field>
      <div className="flex justify-end gap-2">
        <Button varian="secondary" onClick={onTutup}>
          Batal
        </Button>
        <Button type="submit" varian="warning" memuat={isSubmitting}>
          Reset password
        </Button>
      </div>
    </form>
  );
}
