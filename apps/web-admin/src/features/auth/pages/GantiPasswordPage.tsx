import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { useQueryClient } from '@tanstack/react-query';
import { Link, useNavigate } from 'react-router';
import { Alert } from '@/components/ui/Alert';
import { Button } from '@/components/ui/Button';
import { Field } from '@/components/ui/Field';
import { Input } from '@/components/ui/Input';
import { useToast } from '@/components/ui/toast-context';
import { terapkanGalatApi } from '@/lib/form';
import { gantiPassword, kunciAuth, logout } from '../api';
import { useSaya } from '../hooks';
import { skemaGantiPassword, type NilaiGantiPassword } from '../schemas';
import { KerangkaAuth } from '../components/KerangkaAuth';

const FIELD = ['password_lama', 'password_baru', 'password_baru_confirmation'] as const;

export default function GantiPasswordPage() {
  const { data: saya } = useSaya();
  const wajib = saya?.wajib_ganti_password ?? false;
  const navigate = useNavigate();
  const qc = useQueryClient();
  const toast = useToast();
  const [galat, setGalat] = useState<string | null>(null);

  const form = useForm<NilaiGantiPassword>({
    resolver: zodResolver(skemaGantiPassword),
    defaultValues: { password_lama: '', password_baru: '', password_baru_confirmation: '' },
  });
  const { errors, isSubmitting } = form.formState;

  const kirim = form.handleSubmit(async (nilai) => {
    setGalat(null);
    try {
      const profil = await gantiPassword(nilai);
      qc.setQueryData(kunciAuth.saya, profil);
      toast('Password berhasil diganti.');
      navigate('/', { replace: true });
    } catch (err) {
      setGalat(terapkanGalatApi(err, form.setError, FIELD).pesan);
    }
  });

  const keluar = async () => {
    await logout();
    qc.setQueryData(kunciAuth.saya, null);
    navigate('/login', { replace: true });
  };

  return (
    <KerangkaAuth
      judul="Ganti Password"
      subjudul={wajib ? 'Anda wajib mengganti password sebelum melanjutkan.' : saya ? `Akun: ${saya.username}` : undefined}
    >
      <form onSubmit={kirim} className="space-y-4" noValidate>
        {wajib && (
          <Alert nada="peringatan">Password Anda masih password awal/reset dari Admin. Buat password baru untuk melanjutkan.</Alert>
        )}
        {galat && <Alert nada="galat">{galat}</Alert>}
        <Field label="Password lama" galat={errors.password_lama?.message} wajib>
          <Input type="password" autoComplete="current-password" {...form.register('password_lama')} />
        </Field>
        <Field label="Password baru" galat={errors.password_baru?.message} bantuan="Minimal 8 karakter, berisi huruf dan angka." wajib>
          <Input type="password" autoComplete="new-password" {...form.register('password_baru')} />
        </Field>
        <Field label="Ulangi password baru" galat={errors.password_baru_confirmation?.message} wajib>
          <Input type="password" autoComplete="new-password" {...form.register('password_baru_confirmation')} />
        </Field>
        <Button type="submit" className="w-full" memuat={isSubmitting}>
          Simpan password baru
        </Button>
        <div className="flex justify-between text-sm">
          {wajib ? (
            <button type="button" onClick={keluar} className="text-slate-500 hover:text-slate-700">
              Keluar
            </button>
          ) : (
            <Link to="/" className="text-brand-700 hover:underline">
              ‹ Kembali ke dashboard
            </Link>
          )}
        </div>
      </form>
    </KerangkaAuth>
  );
}
