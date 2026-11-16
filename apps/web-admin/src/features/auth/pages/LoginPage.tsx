import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { useQueryClient } from '@tanstack/react-query';
import { useNavigate, useSearchParams } from 'react-router';
import { Alert } from '@/components/ui/Alert';
import { Button } from '@/components/ui/Button';
import { Field } from '@/components/ui/Field';
import { Input } from '@/components/ui/Input';
import { terapkanGalatApi } from '@/lib/form';
import { kunciAuth, login } from '../api';
import { skemaLogin, type NilaiLogin } from '../schemas';
import { ambilDanHapusTandaSesi, tujuanAman } from '../sesi';
import { KerangkaAuth } from '../components/KerangkaAuth';

export default function LoginPage() {
  const navigate = useNavigate();
  const [params] = useSearchParams();
  const qc = useQueryClient();
  const [sesiBerakhir] = useState(ambilDanHapusTandaSesi);
  const [galat, setGalat] = useState<string | null>(null);

  const form = useForm<NilaiLogin>({ resolver: zodResolver(skemaLogin), defaultValues: { username: '', password: '' } });
  const { errors, isSubmitting } = form.formState;

  const kirim = form.handleSubmit(async (nilai) => {
    setGalat(null);
    try {
      const profil = await login(nilai);
      qc.clear();
      qc.setQueryData(kunciAuth.saya, profil);
      navigate(profil.wajib_ganti_password ? '/ganti-password' : tujuanAman(params.get('ke')), { replace: true });
    } catch (err) {
      const { pesan } = terapkanGalatApi(err, form.setError, ['username', 'password']);
      setGalat(pesan);
      form.setValue('password', '');
    }
  });

  return (
    <KerangkaAuth judul="Masuk Web Admin" subjudul="Khusus akun Super Admin">
      <form onSubmit={kirim} className="space-y-4" noValidate>
        {sesiBerakhir && !galat && <Alert nada="peringatan">Sesi Anda telah berakhir. Silakan login kembali.</Alert>}
        {galat && <Alert nada="galat">{galat}</Alert>}
        <Field label="Username atau email" galat={errors.username?.message}>
          <Input autoComplete="username" autoFocus {...form.register('username')} />
        </Field>
        <Field label="Password" galat={errors.password?.message}>
          <Input type="password" autoComplete="current-password" {...form.register('password')} />
        </Field>
        <Button type="submit" className="w-full" memuat={isSubmitting}>
          Masuk
        </Button>
      </form>
    </KerangkaAuth>
  );
}
