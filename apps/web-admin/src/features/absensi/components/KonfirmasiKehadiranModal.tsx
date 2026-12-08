import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { useQueryClient } from '@tanstack/react-query';
import { Alert } from '@/components/ui/Alert';
import { Button } from '@/components/ui/Button';
import { DaftarInfo } from '@/components/ui/Card';
import { Field } from '@/components/ui/Field';
import { Textarea } from '@/components/ui/Input';
import { Modal } from '@/components/ui/Modal';
import { useToast } from '@/components/ui/toast-context';
import { terapkanGalatApi } from '@/lib/form';
import { formatTanggal, formatWaktu } from '@/lib/format';
import { konfirmasiKehadiranAbsensi, kunciAbsensi } from '../api';
import { skemaKonfirmasiKehadiran, type NilaiKonfirmasiKehadiran } from '../schemas';
import type { Absensi } from '../types';

/**
 * Konfirmasi kehadiran manual (desain 2026-12-08): bendahara/Admin menyatakan petugas benar
 * hadir pada malam tugasnya walau tidak menarik satu rumah pun — dikonfirmasi saat kumpul
 * setor di rumah bendahara. Petugas lalu dihitung hadir dan tidak terkena denda tidak hadir.
 */
export function KonfirmasiKehadiranModal({ absensi, onTutup }: { absensi: Absensi | null; onTutup: () => void }) {
  return (
    <Modal terbuka={absensi !== null} onTutup={onTutup} judul="Konfirmasi kehadiran manual" ukuran="lg">
      {absensi && <IsiForm absensi={absensi} onTutup={onTutup} />}
    </Modal>
  );
}

function IsiForm({ absensi, onTutup }: { absensi: Absensi; onTutup: () => void }) {
  const qc = useQueryClient();
  const toast = useToast();
  const [galat, setGalat] = useState<string | null>(null);
  const form = useForm<NilaiKonfirmasiKehadiran>({
    resolver: zodResolver(skemaKonfirmasiKehadiran),
    defaultValues: { catatan: '' },
  });
  const { errors, isSubmitting } = form.formState;

  const kirim = form.handleSubmit(async (n) => {
    setGalat(null);
    try {
      await konfirmasiKehadiranAbsensi(absensi.id, { catatan: n.catatan });
      await qc.invalidateQueries({ queryKey: kunciAbsensi.semua });
      await qc.invalidateQueries({ queryKey: ['dashboard'] });
      toast('Kehadiran dikonfirmasi. Petugas dihitung hadir.');
      onTutup();
    } catch (err) {
      setGalat(terapkanGalatApi(err, form.setError, ['catatan']).pesan);
    }
  });

  return (
    <form onSubmit={kirim} noValidate className="space-y-4">
      <div className="rounded-md bg-slate-50 p-3">
        <DaftarInfo
          item={[
            ['Petugas', `${absensi.petugas?.nama ?? '-'} (${absensi.petugas?.kode_petugas ?? '-'})`],
            ['Tanggal tugas', formatTanggal(absensi.tanggal_tugas)],
            ['Masuk (server)', formatWaktu(absensi.waktu_masuk)],
            ['Rumah ditarik malam itu', String(absensi.jumlah_penarikan ?? 0)],
          ]}
        />
      </div>
      <Alert nada="peringatan">
        Petugas ini absen masuk tetapi tidak menarik satu rumah pun, sehingga tidak dihitung hadir dan bisa terkena denda. Konfirmasi hanya bila
        Anda (bendahara/Admin) benar-benar melihatnya hadir — misalnya saat kumpul setor di rumah bendahara. Konfirmasi tercatat di audit log.
      </Alert>
      {galat && <Alert nada="galat">{galat}</Alert>}
      <Field label="Catatan konfirmasi" wajib galat={errors.catatan?.message} bantuan="Contoh: Hadir saat kumpul setor di rumah bendahara.">
        <Textarea rows={2} maxLength={500} {...form.register('catatan')} />
      </Field>
      <div className="flex justify-end gap-2">
        <Button varian="secondary" onClick={onTutup}>
          Batal
        </Button>
        <Button type="submit" memuat={isSubmitting}>
          Konfirmasi hadir
        </Button>
      </div>
    </form>
  );
}
