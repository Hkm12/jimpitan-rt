import { useState } from 'react';
import { useForm, useWatch } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { useQueryClient } from '@tanstack/react-query';
import { Alert } from '@/components/ui/Alert';
import { Button } from '@/components/ui/Button';
import { Field } from '@/components/ui/Field';
import { Input, Textarea } from '@/components/ui/Input';
import { cn } from '@/lib/cn';
import { terapkanGalatApi } from '@/lib/form';
import { formatRupiah, formatSelisih } from '@/lib/format';
import { kunciTugas, verifikasiTugas } from '../api';
import { buatSkemaVerifikasi, type NilaiVerifikasi } from '../schemas';
import type { DetailTugas, HasilVerifikasi } from '../types';

type Props = { detail: DetailTugas; onSelesai: (h: HasilVerifikasi) => void };

/** Form keputusan: setujui (uang diterima Admin) atau tolak (alasan wajib). */
export function FormVerifikasi({ detail, onSelesai }: Props) {
  const total = detail.rekap.total_diterima;
  const qc = useQueryClient();
  const [galat, setGalat] = useState<string | null>(null);
  const form = useForm<NilaiVerifikasi>({
    resolver: zodResolver(buatSkemaVerifikasi(total)),
    defaultValues: { keputusan: 'disetujui', uang_diterima_admin: detail.tugas.uang_diserahkan ?? total, catatan: '' },
  });
  const { errors, isSubmitting } = form.formState;
  const keputusan = useWatch({ control: form.control, name: 'keputusan' });
  const uang = useWatch({ control: form.control, name: 'uang_diterima_admin' });
  const selisih = Number.isFinite(uang) ? uang - total : null;

  const kirim = form.handleSubmit(async (n) => {
    setGalat(null);
    try {
      const hasil = await verifikasiTugas(
        detail.tugas.id,
        n.keputusan === 'disetujui'
          ? { keputusan: 'disetujui', uang_diterima_admin: n.uang_diterima_admin, catatan: n.catatan || null }
          : { keputusan: 'ditolak', catatan: n.catatan },
      );
      await qc.invalidateQueries({ queryKey: kunciTugas.semua });
      await qc.invalidateQueries({ queryKey: ['kas'] });
      await qc.invalidateQueries({ queryKey: ['dashboard'] });
      onSelesai(hasil);
    } catch (err) {
      setGalat(terapkanGalatApi(err, form.setError, ['uang_diterima_admin', 'catatan', 'keputusan']).pesan);
    }
  });

  return (
    <form onSubmit={kirim} noValidate className="space-y-4">
      {detail.rekap.jumlah_konflik > 0 && (
        <Alert nada="peringatan" judul="Masih ada pencatatan konflik">
          Selesaikan {detail.rekap.jumlah_konflik} konflik di halaman periode sebelum menyetujui tugas ini.
        </Alert>
      )}
      {galat && <Alert nada="galat">{galat}</Alert>}
      <fieldset>
        <legend className="mb-2 text-sm font-medium text-slate-700">Keputusan</legend>
        <div className="grid grid-cols-2 gap-2">
          {(
            [
              ['disetujui', 'Setujui', 'Uang masuk kas'],
              ['ditolak', 'Tolak', 'Kembalikan ke petugas'],
            ] as const
          ).map(([nilai, label, ket]) => (
            <label
              key={nilai}
              className={cn(
                'cursor-pointer rounded-lg border p-3 text-sm',
                keputusan === nilai
                  ? nilai === 'disetujui'
                    ? 'border-emerald-600 bg-emerald-50 ring-1 ring-emerald-600'
                    : 'border-red-600 bg-red-50 ring-1 ring-red-600'
                  : 'border-slate-200 hover:bg-slate-50',
              )}
            >
              <input type="radio" value={nilai} className="sr-only" {...form.register('keputusan')} />
              <span className="block font-semibold">{label}</span>
              <span className="text-xs text-slate-500">{ket}</span>
            </label>
          ))}
        </div>
      </fieldset>

      {keputusan === 'disetujui' && (
        <Field
          label="Uang yang diterima Admin (Rp)"
          wajib
          galat={errors.uang_diterima_admin?.message}
          bantuan={
            <>
              Total tercatat {formatRupiah(total)} · diserahkan petugas {formatRupiah(detail.tugas.uang_diserahkan)}
              {selisih !== null && selisih !== 0 && (
                <span className={selisih < 0 ? 'text-red-600' : 'text-emerald-700'}> · selisih {formatSelisih(selisih)}</span>
              )}
            </>
          }
        >
          <Input type="number" inputMode="numeric" min={0} step={500} {...form.register('uang_diterima_admin', { valueAsNumber: true })} />
        </Field>
      )}
      <Field
        label={keputusan === 'ditolak' ? 'Alasan penolakan' : 'Catatan'}
        wajib={keputusan === 'ditolak' || (selisih !== null && selisih !== 0)}
        galat={errors.catatan?.message}
        bantuan={keputusan === 'disetujui' ? 'Wajib bila uang diterima berbeda dari total tercatat.' : 'Ditampilkan ke petugas agar dapat memperbaiki.'}
      >
        <Textarea rows={3} maxLength={500} {...form.register('catatan')} />
      </Field>
      <Button
        type="submit"
        className="w-full"
        varian={keputusan === 'disetujui' ? 'primary' : 'danger'}
        memuat={isSubmitting}
        disabled={keputusan === 'disetujui' && detail.rekap.jumlah_konflik > 0}
      >
        {keputusan === 'disetujui' ? `Setujui & catat kas ${Number.isFinite(uang) ? formatRupiah(uang) : ''}` : 'Tolak tugas'}
      </Button>
    </form>
  );
}
