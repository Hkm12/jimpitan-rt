import { useState } from 'react';
import { useForm, useWatch } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { useQueryClient } from '@tanstack/react-query';
import { Alert } from '@/components/ui/Alert';
import { Button } from '@/components/ui/Button';
import { Field } from '@/components/ui/Field';
import { Input, Select, Textarea } from '@/components/ui/Input';
import { Modal } from '@/components/ui/Modal';
import { useToast } from '@/components/ui/toast-context';
import { kosongJadiNull, terapkanGalatApi } from '@/lib/form';
import { formatRupiah } from '@/lib/format';
import { usePengaturanNilai } from '@/features/pengaturan/api';
import { kunciRumah, simpanRumah, useZona } from '../api';
import { skemaRumah, type NilaiRumah } from '../schemas';
import { PILIHAN_STATUS_HUNIAN, type Rumah } from '../types';

const FIELD: Array<keyof NilaiRumah> = [
  'kode_rumah',
  'alamat',
  'nomor_rumah',
  'zona_id',
  'nama_kepala_keluarga',
  'no_hp',
  'nominal_default',
  'status_hunian',
  'catatan',
  'alasan_perubahan_nominal',
];

type Props = { terbuka: boolean; onTutup: () => void; rumah: Rumah | null };

export function FormRumahModal({ terbuka, onTutup, rumah }: Props) {
  return (
    <Modal terbuka={terbuka} onTutup={onTutup} judul={rumah ? `Ubah rumah ${rumah.kode_rumah}` : 'Tambah rumah'} ukuran="lg">
      {terbuka && <IsiForm rumah={rumah} onTutup={onTutup} />}
    </Modal>
  );
}

function IsiForm({ rumah, onTutup }: { rumah: Rumah | null; onTutup: () => void }) {
  const { data: zona } = useZona();
  const nominalBawaan = Number(usePengaturanNilai('jimpitan.nominal_default') ?? 2000);
  const qc = useQueryClient();
  const toast = useToast();
  const [galat, setGalat] = useState<string | null>(null);

  const form = useForm<NilaiRumah>({
    resolver: zodResolver(skemaRumah),
    defaultValues: {
      kode_rumah: rumah?.kode_rumah ?? '',
      alamat: rumah?.alamat ?? '',
      nomor_rumah: rumah?.nomor_rumah ?? '',
      zona_id: rumah?.zona?.id ?? '',
      nama_kepala_keluarga: rumah?.nama_kepala_keluarga ?? '',
      no_hp: rumah?.no_hp ?? '',
      nominal_default: rumah?.nominal_default ?? nominalBawaan,
      status_hunian: rumah?.status_hunian ?? 'dihuni',
      catatan: rumah?.catatan ?? '',
      alasan_perubahan_nominal: '',
    },
  });
  const { errors, isSubmitting } = form.formState;
  const nominal = useWatch({ control: form.control, name: 'nominal_default' });
  const status = useWatch({ control: form.control, name: 'status_hunian' });
  const nominalBerubah = rumah !== null && Number.isFinite(nominal) && nominal !== rumah.nominal_default;

  const kirim = form.handleSubmit(async (n) => {
    setGalat(null);
    try {
      const hasil = await simpanRumah(rumah?.id ?? null, {
        kode_rumah: n.kode_rumah.toUpperCase(),
        alamat: n.alamat,
        nomor_rumah: kosongJadiNull(n.nomor_rumah),
        zona_id: n.zona_id || null,
        nama_kepala_keluarga: kosongJadiNull(n.nama_kepala_keluarga),
        no_hp: kosongJadiNull(n.no_hp),
        nominal_default: n.nominal_default,
        status_hunian: n.status_hunian,
        catatan: kosongJadiNull(n.catatan),
        alasan_perubahan_nominal: nominalBerubah ? kosongJadiNull(n.alasan_perubahan_nominal) : undefined,
      });
      await qc.invalidateQueries({ queryKey: kunciRumah.semua });
      await qc.invalidateQueries({ queryKey: kunciRumah.zona });
      toast(rumah ? `Rumah ${hasil.kode_rumah} diperbarui.` : `Rumah ${hasil.kode_rumah} ditambahkan.`);
      onTutup();
    } catch (err) {
      setGalat(terapkanGalatApi(err, form.setError, FIELD).pesan);
    }
  });

  return (
    <form onSubmit={kirim} noValidate className="space-y-4">
      {galat && <Alert nada="galat">{galat}</Alert>}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <Field label="Kode rumah" wajib galat={errors.kode_rumah?.message} bantuan="Mis. A-01. Disimpan huruf besar.">
          <Input {...form.register('kode_rumah')} className="uppercase" />
        </Field>
        <Field label="Zona" galat={errors.zona_id?.message}>
          <Select {...form.register('zona_id')}>
            <option value="">— Tanpa zona —</option>
            {zona?.map((z) => (
              <option key={z.id} value={z.id}>
                {z.nama}
              </option>
            ))}
          </Select>
        </Field>
        <Field label="Alamat" wajib galat={errors.alamat?.message} className="sm:col-span-2">
          <Input {...form.register('alamat')} />
        </Field>
        <Field label="Nomor rumah" galat={errors.nomor_rumah?.message}>
          <Input {...form.register('nomor_rumah')} />
        </Field>
        <Field label="Nama kepala keluarga" galat={errors.nama_kepala_keluarga?.message}>
          <Input {...form.register('nama_kepala_keluarga')} />
        </Field>
        <Field label="Nomor HP" galat={errors.no_hp?.message} bantuan="Opsional.">
          <Input type="tel" inputMode="tel" {...form.register('no_hp')} />
        </Field>
        <Field label="Status hunian" galat={errors.status_hunian?.message} bantuan={status === 'tidak_aktif' ? 'Rumah tidak aktif tidak ditagih dan QR aktifnya dicabut.' : undefined}>
          <Select {...form.register('status_hunian')}>
            {PILIHAN_STATUS_HUNIAN.map((s) => (
              <option key={s.nilai} value={s.nilai}>
                {s.label}
              </option>
            ))}
          </Select>
        </Field>
        <Field
          label="Nominal default (Rp)"
          wajib
          galat={errors.nominal_default?.message}
          bantuan={Number.isFinite(nominal) ? formatRupiah(nominal) + ' per minggu' : undefined}
        >
          <Input type="number" inputMode="numeric" min={0} step={500} {...form.register('nominal_default', { valueAsNumber: true })} />
        </Field>
        {nominalBerubah && (
          <Field
            label="Alasan perubahan nominal"
            galat={errors.alasan_perubahan_nominal?.message}
            bantuan={`Dari ${formatRupiah(rumah?.nominal_default)} → ${formatRupiah(nominal)}. Dicatat di riwayat nominal.`}
          >
            <Input {...form.register('alasan_perubahan_nominal')} />
          </Field>
        )}
        <Field label="Catatan" galat={errors.catatan?.message} className="sm:col-span-2">
          <Textarea rows={2} {...form.register('catatan')} />
        </Field>
      </div>
      <div className="flex justify-end gap-2 border-t border-slate-100 pt-4">
        <Button varian="secondary" onClick={onTutup} disabled={isSubmitting}>
          Batal
        </Button>
        <Button type="submit" memuat={isSubmitting}>
          Simpan
        </Button>
      </div>
    </form>
  );
}
