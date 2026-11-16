import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { useQueryClient } from '@tanstack/react-query';
import { Alert } from '@/components/ui/Alert';
import { Button } from '@/components/ui/Button';
import { DaftarInfo } from '@/components/ui/Card';
import { DialogAksi } from '@/components/ui/DialogAksi';
import { Field } from '@/components/ui/Field';
import { Input, Select, Textarea } from '@/components/ui/Input';
import { Modal } from '@/components/ui/Modal';
import { StatusBadge } from '@/components/ui/StatusBadge';
import { useToast } from '@/components/ui/toast-context';
import { kosongJadiNull, terapkanGalatApi } from '@/lib/form';
import { formatHariPendek, formatTanggalPanjang, formatWaktu } from '@/lib/format';
import { useZona } from '@/features/rumah/api';
import type { Petugas } from '@/features/petugas/types';
import { batalkanJadwal, buatJadwal, kunciJadwal, ubahJadwal } from '../api';
import { skemaJadwal, type NilaiJadwal } from '../schemas';
import type { Jadwal } from '../types';

export type TargetJadwal = { jadwal: Jadwal } | { baru: { petugas_id: string; tanggal: string } };

type Props = {
  target: TargetJadwal | null;
  periodeId: string;
  tanggal: string[];
  petugas: Petugas[];
  dapatDiubah: boolean;
  onTutup: () => void;
};

export function FormJadwalModal({ target, ...rest }: Props) {
  const jadwal = target && 'jadwal' in target ? target.jadwal : null;
  return (
    <Modal terbuka={target !== null} onTutup={rest.onTutup} judul={jadwal ? `Jadwal ${jadwal.petugas?.nama ?? ''}` : 'Tambah jadwal'}>
      {target && <IsiForm target={target} {...rest} />}
    </Modal>
  );
}

function IsiForm({ target, periodeId, tanggal, petugas, dapatDiubah, onTutup }: Props & { target: TargetJadwal }) {
  const jadwal = 'jadwal' in target ? target.jadwal : null;
  const { data: zona } = useZona();
  const qc = useQueryClient();
  const toast = useToast();
  const [galat, setGalat] = useState<string | null>(null);
  const [batal, setBatal] = useState(false);
  const sudahBerjalan = Boolean(jadwal?.absensi) || (jadwal?.tugas && jadwal.tugas.status !== 'berlangsung');
  const bisaUbah = dapatDiubah && (!jadwal || (jadwal.status === 'terjadwal' && !sudahBerjalan));

  const form = useForm<NilaiJadwal>({
    resolver: zodResolver(skemaJadwal),
    defaultValues: jadwal
      ? {
          petugas_id: jadwal.petugas?.id ?? '',
          tanggal_tugas: jadwal.tanggal_tugas,
          jam_mulai: jadwal.jam_mulai ?? '',
          jam_selesai: jadwal.jam_selesai ?? '',
          zona_id: jadwal.zona?.id ?? '',
          catatan: jadwal.catatan ?? '',
        }
      : {
          petugas_id: 'baru' in target ? target.baru.petugas_id : '',
          tanggal_tugas: 'baru' in target ? target.baru.tanggal : (tanggal[0] ?? ''),
          jam_mulai: '21:00',
          jam_selesai: '23:00',
          zona_id: '',
          catatan: '',
        },
  });
  const { errors, isSubmitting } = form.formState;

  const segarkan = async () => {
    await qc.invalidateQueries({ queryKey: kunciJadwal.semua });
    await qc.invalidateQueries({ queryKey: ['tugas'] });
  };

  const kirim = form.handleSubmit(async (n) => {
    setGalat(null);
    const isi = {
      tanggal_tugas: n.tanggal_tugas,
      jam_mulai: n.jam_mulai || null,
      jam_selesai: n.jam_selesai || null,
      zona_id: n.zona_id || null,
      catatan: kosongJadiNull(n.catatan),
    };
    try {
      if (jadwal) await ubahJadwal(jadwal.id, isi);
      else await buatJadwal({ ...isi, periode_id: periodeId, petugas_id: n.petugas_id });
      await segarkan();
      toast(jadwal ? 'Jadwal diperbarui.' : 'Jadwal ditambahkan.');
      onTutup();
    } catch (err) {
      setGalat(terapkanGalatApi(err, form.setError, ['petugas_id', 'tanggal_tugas', 'jam_mulai', 'jam_selesai', 'zona_id', 'catatan']).pesan);
    }
  });

  return (
    <form onSubmit={kirim} noValidate className="space-y-4">
      {galat && <Alert nada="galat">{galat}</Alert>}
      {jadwal && (
        <div className="rounded-md bg-slate-50 p-3">
          <DaftarInfo
            item={[
              ['Tanggal', formatTanggalPanjang(jadwal.tanggal_tugas)],
              ['Status jadwal', <StatusBadge key="s" status={jadwal.status} />],
              ['Status tugas', <StatusBadge key="t" status={jadwal.tugas?.status} />],
              ['Absensi', jadwal.absensi ? `${formatWaktu(jadwal.absensi.waktu_masuk)} – ${jadwal.absensi.waktu_pulang ? formatWaktu(jadwal.absensi.waktu_pulang) : 'belum pulang'}` : 'Belum absen'],
            ]}
          />
          {jadwal.status === 'terjadwal' && sudahBerjalan && (
            <p className="mt-2 text-xs text-amber-700">Jadwal sudah berjalan (ada absensi/pencatatan) sehingga tidak dapat diubah atau dibatalkan.</p>
          )}
        </div>
      )}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <Field label="Petugas" wajib galat={errors.petugas_id?.message}>
          <Select {...form.register('petugas_id')} disabled={Boolean(jadwal)}>
            <option value="">— Pilih petugas —</option>
            {petugas.map((p) => (
              <option key={p.id} value={p.id}>
                {p.kode_petugas} · {p.nama}
              </option>
            ))}
          </Select>
        </Field>
        <Field label="Tanggal tugas" wajib galat={errors.tanggal_tugas?.message}>
          <Select {...form.register('tanggal_tugas')} disabled={!bisaUbah}>
            {tanggal.map((t) => (
              <option key={t} value={t}>
                {formatHariPendek(t)}
              </option>
            ))}
          </Select>
        </Field>
        <Field label="Jam mulai" galat={errors.jam_mulai?.message}>
          <Input type="time" {...form.register('jam_mulai')} disabled={!bisaUbah} />
        </Field>
        <Field label="Jam selesai" galat={errors.jam_selesai?.message} bantuan="Boleh melewati tengah malam.">
          <Input type="time" {...form.register('jam_selesai')} disabled={!bisaUbah} />
        </Field>
        <Field label="Zona" galat={errors.zona_id?.message} bantuan="Opsional. Rumah di luar zona tetap boleh dicatat." className="sm:col-span-2">
          <Select {...form.register('zona_id')} disabled={!bisaUbah}>
            <option value="">— Semua zona —</option>
            {zona?.map((z) => (
              <option key={z.id} value={z.id}>
                {z.nama}
              </option>
            ))}
          </Select>
        </Field>
        <Field label="Catatan" galat={errors.catatan?.message} className="sm:col-span-2">
          <Textarea rows={2} {...form.register('catatan')} disabled={!bisaUbah} />
        </Field>
      </div>
      <div className="flex flex-wrap justify-between gap-2 border-t border-slate-100 pt-4">
        <div>
          {jadwal && bisaUbah && (
            <Button varian="ghost" className="text-red-700" onClick={() => setBatal(true)}>
              Batalkan jadwal
            </Button>
          )}
        </div>
        <div className="flex gap-2">
          <Button varian="secondary" onClick={onTutup}>
            {bisaUbah ? 'Batal' : 'Tutup'}
          </Button>
          {bisaUbah && (
            <Button type="submit" memuat={isSubmitting}>
              Simpan
            </Button>
          )}
        </div>
      </div>
      <DialogAksi
        terbuka={batal}
        onTutup={() => setBatal(false)}
        judul="Batalkan jadwal"
        varian="danger"
        labelKonfirmasi="Batalkan jadwal"
        labelAlasan="Alasan"
        alasanWajib={false}
        pesan="Jadwal dan tugasnya akan berstatus dibatalkan. Hanya bisa bila belum ada absensi/pencatatan."
        onKonfirmasi={async (alasan) => {
          await batalkanJadwal(jadwal!.id, alasan || null);
          await segarkan();
          toast('Jadwal dibatalkan.');
          onTutup();
        }}
      />
    </form>
  );
}
