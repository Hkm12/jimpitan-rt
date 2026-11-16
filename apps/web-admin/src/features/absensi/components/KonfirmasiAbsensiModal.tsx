import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { useQueryClient } from '@tanstack/react-query';
import { Alert } from '@/components/ui/Alert';
import { Button } from '@/components/ui/Button';
import { DaftarInfo } from '@/components/ui/Card';
import { Field } from '@/components/ui/Field';
import { Input, Textarea } from '@/components/ui/Input';
import { Modal } from '@/components/ui/Modal';
import { StatusBadge } from '@/components/ui/StatusBadge';
import { useToast } from '@/components/ui/toast-context';
import { terapkanGalatApi } from '@/lib/form';
import { formatTanggal, formatWaktu, inputWibKeIso, isoKeInputWib } from '@/lib/format';
import { konfirmasiAbsensi, kunciAbsensi } from '../api';
import { skemaKonfirmasi, type NilaiKonfirmasi } from '../schemas';
import type { Absensi } from '../types';

export function KonfirmasiAbsensiModal({ absensi, onTutup }: { absensi: Absensi | null; onTutup: () => void }) {
  const tinjau = absensi?.status === 'perlu_tinjauan';
  return (
    <Modal terbuka={absensi !== null} onTutup={onTutup} judul={tinjau ? 'Tinjau absensi offline' : 'Koreksi waktu absensi'} ukuran="lg">
      {absensi && <IsiForm absensi={absensi} onTutup={onTutup} />}
    </Modal>
  );
}

function IsiForm({ absensi, onTutup }: { absensi: Absensi; onTutup: () => void }) {
  const qc = useQueryClient();
  const toast = useToast();
  const [galat, setGalat] = useState<string | null>(null);
  const awal = { masuk: isoKeInputWib(absensi.waktu_masuk), pulang: isoKeInputWib(absensi.waktu_pulang) };
  const form = useForm<NilaiKonfirmasi>({
    resolver: zodResolver(skemaKonfirmasi),
    defaultValues: { catatan: '', waktu_masuk: awal.masuk, waktu_pulang: awal.pulang },
  });
  const { errors, isSubmitting } = form.formState;

  const kirim = form.handleSubmit(async (n) => {
    setGalat(null);
    try {
      // Hanya kirim waktu yang diubah, agar status "tinjau ulang" tidak terpicu tanpa perlu.
      await konfirmasiAbsensi(absensi.id, {
        catatan: n.catatan,
        waktu_masuk: n.waktu_masuk && n.waktu_masuk !== awal.masuk ? inputWibKeIso(n.waktu_masuk) : undefined,
        waktu_pulang: n.waktu_pulang && n.waktu_pulang !== awal.pulang ? inputWibKeIso(n.waktu_pulang) : undefined,
      });
      await qc.invalidateQueries({ queryKey: kunciAbsensi.semua });
      await qc.invalidateQueries({ queryKey: ['dashboard'] });
      toast('Absensi dikonfirmasi.');
      onTutup();
    } catch (err) {
      setGalat(terapkanGalatApi(err, form.setError, ['catatan', 'waktu_masuk', 'waktu_pulang']).pesan);
    }
  });

  return (
    <form onSubmit={kirim} noValidate className="space-y-4">
      <div className="rounded-md bg-slate-50 p-3">
        <DaftarInfo
          item={[
            ['Petugas', `${absensi.petugas?.nama ?? '-'} (${absensi.petugas?.kode_petugas ?? '-'})`],
            ['Tanggal tugas', formatTanggal(absensi.tanggal_tugas)],
            ['Status', <StatusBadge key="s" status={absensi.status} />],
            ['Sumber', `Masuk: ${absensi.sumber_masuk}${absensi.sumber_pulang ? ` · Pulang: ${absensi.sumber_pulang}` : ''}`],
            ['Masuk (server)', formatWaktu(absensi.waktu_masuk)],
            ['Masuk (jam HP)', formatWaktu(absensi.waktu_masuk_perangkat)],
            ['Pulang (server)', formatWaktu(absensi.waktu_pulang)],
            ['Pulang (jam HP)', formatWaktu(absensi.waktu_pulang_perangkat)],
          ]}
        />
      </div>
      {absensi.status === 'perlu_tinjauan' && (
        <Alert nada="peringatan">
          Absensi offline memakai estimasi dari jam HP + selisih waktu server. Periksa kewajarannya; ubah waktu bila perlu, lalu konfirmasi.
        </Alert>
      )}
      {galat && <Alert nada="galat">{galat}</Alert>}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <Field label="Waktu masuk (WIB)" galat={errors.waktu_masuk?.message} bantuan="Biarkan bila sudah benar.">
          <Input type="datetime-local" {...form.register('waktu_masuk')} />
        </Field>
        <Field
          label="Waktu pulang (WIB)"
          galat={errors.waktu_pulang?.message}
          bantuan={absensi.waktu_pulang ? 'Biarkan bila sudah benar.' : 'Petugas belum absen pulang.'}
        >
          <Input type="datetime-local" {...form.register('waktu_pulang')} disabled={!absensi.waktu_pulang} />
        </Field>
      </div>
      <Field label="Catatan peninjauan" wajib galat={errors.catatan?.message} bantuan="Tersimpan di absensi & audit log.">
        <Textarea rows={2} maxLength={500} {...form.register('catatan')} />
      </Field>
      <div className="flex justify-end gap-2">
        <Button varian="secondary" onClick={onTutup}>
          Batal
        </Button>
        <Button type="submit" memuat={isSubmitting}>
          {absensi.status === 'perlu_tinjauan' ? 'Konfirmasi' : 'Simpan koreksi'}
        </Button>
      </div>
    </form>
  );
}
