import { useState } from 'react';
import { useForm, useWatch } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { useQueryClient } from '@tanstack/react-query';
import { Link } from 'react-router';
import { Alert } from '@/components/ui/Alert';
import { Button } from '@/components/ui/Button';
import { Field } from '@/components/ui/Field';
import { Input, Textarea } from '@/components/ui/Input';
import { Modal } from '@/components/ui/Modal';
import { StatusBadge } from '@/components/ui/StatusBadge';
import { cn } from '@/lib/cn';
import { formatAngka, formatRupiah, formatSelisih, formatTanggalPanjang } from '@/lib/format';
import { kunciRegu, setorRegu } from '../api';
import { hitungSetoran, kelayakanSetor, petakanGalatSetoran } from '../lib';
import { buatSkemaSetoran, type NilaiSetoran } from '../schemas';
import type { Regu, SetoranRegu } from '../types';

type Props = { regu: Regu | null; onTutup: () => void };

/**
 * Dialog "Setor regu ini" (K-35): anggota berstatus `diserahkan` tercentang otomatis, total tercatat
 * gabungan dihitung langsung, bendahara mengisi uang yang dihitung, selisih tampil seketika.
 */
export function DialogSetorRegu({ regu, onTutup }: Props) {
  const [hasil, setHasil] = useState<SetoranRegu | null>(null);
  const tutup = () => {
    setHasil(null);
    onTutup();
  };
  return (
    <Modal terbuka={regu !== null} onTutup={tutup} judul={regu ? `Setor regu ${regu.regu.nama}` : ''} ukuran="lg">
      {regu && (hasil ? <HasilSetoran hasil={hasil} onTutup={tutup} /> : <FormSetorRegu regu={regu} onSelesai={setHasil} onBatal={tutup} />)}
    </Modal>
  );
}

function HasilSetoran({ hasil, onTutup }: { hasil: SetoranRegu; onTutup: () => void }) {
  return (
    <div className="space-y-4">
      <Alert nada="sukses" judul="Setoran regu tersimpan">
        {hasil.jumlah_tugas} tugas petugas disetujui sekaligus.{' '}
        {hasil.kas ? (
          <>
            Kas masuk <strong className="font-mono">{hasil.kas.nomor}</strong> sebesar {formatRupiah(hasil.kas.nominal)} tercatat dan terverifikasi.
          </>
        ) : (
          'Uang diterima Rp 0, sehingga tidak ada transaksi kas yang dibuat.'
        )}
      </Alert>
      <dl className="grid grid-cols-3 gap-2 text-sm">
        <div className="rounded-md bg-slate-50 px-3 py-2">
          <dt className="text-xs text-slate-500">Total tercatat</dt>
          <dd className="font-semibold tabular-nums">{formatRupiah(hasil.total_tercatat)}</dd>
        </div>
        <div className="rounded-md bg-slate-50 px-3 py-2">
          <dt className="text-xs text-slate-500">Uang diterima</dt>
          <dd className="font-semibold tabular-nums">{formatRupiah(hasil.uang_diterima_admin)}</dd>
        </div>
        <div className="rounded-md bg-slate-50 px-3 py-2">
          <dt className="text-xs text-slate-500">Selisih</dt>
          <dd className={cn('font-semibold tabular-nums', hasil.selisih < 0 && 'text-red-700', hasil.selisih > 0 && 'text-emerald-700')}>
            {formatSelisih(hasil.selisih)}
          </dd>
        </div>
      </dl>
      <div className="flex flex-wrap justify-end gap-2">
        <Link to={`/setoran-regu/${hasil.id}`} className="inline-flex h-10 items-center px-2 text-sm font-medium text-brand-700 hover:underline">
          Lihat rincian setoran ›
        </Link>
        <Button onClick={onTutup} data-fokus>
          Selesai
        </Button>
      </div>
    </div>
  );
}

function FormSetorRegu({ regu, onSelesai, onBatal }: { regu: Regu; onSelesai: (s: SetoranRegu) => void; onBatal: () => void }) {
  const { anggota } = regu;
  const qc = useQueryClient();
  const [galat, setGalat] = useState<string | null>(null);
  const [galatTugas, setGalatTugas] = useState<Record<string, string>>({});
  const form = useForm<NilaiSetoran>({
    resolver: zodResolver(buatSkemaSetoran(anggota)),
    defaultValues: {
      tugas_ids: anggota.filter((a) => kelayakanSetor(a).bisa).map((a) => a.tugas_id),
      uang_diterima_admin: Number.NaN,
      catatan: '',
    },
  });
  const { errors, isSubmitting, isSubmitted } = form.formState;
  const tugasIds = useWatch({ control: form.control, name: 'tugas_ids' });
  const uang = useWatch({ control: form.control, name: 'uang_diterima_admin' });
  const terpilih = new Set(tugasIds);
  const { jumlah, total, diserahkan, selisih } = hitungSetoran(anggota, terpilih, Number.isFinite(uang) ? uang : null);

  const alih = (id: string, centang: boolean) => {
    const baru = centang ? [...tugasIds, id] : tugasIds.filter((x) => x !== id);
    form.setValue('tugas_ids', baru, { shouldValidate: isSubmitted });
    if (isSubmitted) void form.trigger('catatan');
  };

  const kirim = form.handleSubmit(async (n) => {
    setGalat(null);
    setGalatTugas({});
    try {
      const s = await setorRegu({
        periode_id: regu.regu.periode.id,
        tanggal_tugas: regu.regu.tanggal_tugas,
        zona_id: regu.regu.zona?.id ?? null,
        tugas_ids: n.tugas_ids,
        uang_diterima_admin: n.uang_diterima_admin,
        catatan: n.catatan || null,
      });
      await Promise.all([
        qc.invalidateQueries({ queryKey: ['pantau'] }),
        qc.invalidateQueries({ queryKey: kunciRegu.setoran }),
        qc.invalidateQueries({ queryKey: ['tugas'] }),
        qc.invalidateQueries({ queryKey: ['kas'] }),
        qc.invalidateQueries({ queryKey: ['dashboard'] }),
      ]);
      onSelesai(s);
    } catch (err) {
      const g = petakanGalatSetoran(err);
      if (g.galatCatatan) form.setError('catatan', { type: 'server', message: g.galatCatatan });
      if (g.galatUang) form.setError('uang_diterima_admin', { type: 'server', message: g.galatUang });
      setGalatTugas(g.perTugas);
      setGalat(g.galatCatatan || g.galatUang ? 'Periksa kembali isian yang ditandai.' : g.pesan);
      // Status anggota mungkin sudah berubah di server: segarkan data regu.
      if (Object.keys(g.perTugas).length > 0) void qc.invalidateQueries({ queryKey: ['pantau'] });
    }
  });

  return (
    <form onSubmit={kirim} noValidate className="space-y-4">
      <p className="text-sm text-slate-600">
        {formatTanggalPanjang(regu.regu.tanggal_tugas)} · periode {regu.regu.periode.kode}. Tugas yang dicentang disetujui sekaligus dan menghasilkan{' '}
        <strong>satu kas masuk</strong>. Anggota yang belum siap dapat disetor menyusul.
      </p>
      {galat && <Alert nada="galat">{galat}</Alert>}

      <fieldset>
        <legend className="mb-2 text-sm font-medium text-slate-700">Anggota regu</legend>
        <ul className="divide-y divide-slate-100 rounded-md border border-slate-200" aria-label="Anggota regu">
          {anggota.map((a) => {
            const { bisa, alasan } = kelayakanSetor(a);
            const galatBaris = galatTugas[a.tugas_id];
            return (
              <li key={a.tugas_id} className={cn('px-3 py-2.5', !bisa && 'bg-slate-50', galatBaris && 'bg-red-50')}>
                <label className={cn('flex items-start gap-3', bisa ? 'cursor-pointer' : 'cursor-not-allowed')}>
                  <input
                    type="checkbox"
                    className="mt-1 h-4 w-4 shrink-0 accent-brand-700"
                    checked={terpilih.has(a.tugas_id)}
                    disabled={!bisa}
                    onChange={(e) => alih(a.tugas_id, e.target.checked)}
                    aria-label={`Setor ${a.petugas.nama ?? a.petugas.kode_petugas}`}
                  />
                  <span className="min-w-0 flex-1">
                    <span className="flex flex-wrap items-center gap-x-2 gap-y-1">
                      <span className={cn('font-medium', bisa ? 'text-slate-900' : 'text-slate-500')}>{a.petugas.nama}</span>
                      <span className="text-xs text-slate-500">{a.petugas.kode_petugas}</span>
                      <StatusBadge status={a.status_tugas} />
                    </span>
                    <span className="mt-0.5 block text-xs text-slate-500">
                      {formatAngka(a.jumlah_rumah)} rumah · tercatat {formatRupiah(a.total_diterima)}
                      {a.uang_diserahkan !== null && ` · diserahkan ${formatRupiah(a.uang_diserahkan)}`}
                    </span>
                    {(galatBaris || alasan) && (
                      <span className={cn('mt-0.5 block text-xs', galatBaris ? 'font-medium text-red-700' : 'text-amber-700')}>{galatBaris ?? alasan}</span>
                    )}
                  </span>
                  <span className="shrink-0 text-right text-sm font-semibold tabular-nums">{formatRupiah(a.total_diterima)}</span>
                </label>
              </li>
            );
          })}
        </ul>
        {errors.tugas_ids && (
          <p className="mt-1 text-xs text-red-600" role="alert">
            {errors.tugas_ids.message}
          </p>
        )}
      </fieldset>

      <div className="rounded-md border border-brand-200 bg-brand-50 px-4 py-3">
        <p className="text-xs font-medium text-brand-800 uppercase">Total tercatat gabungan ({jumlah} petugas)</p>
        <p className="text-2xl font-bold text-brand-900 tabular-nums" data-testid="total-gabungan">
          {formatRupiah(total)}
        </p>
        <p className="text-xs text-brand-800">Uang diserahkan petugas: {formatRupiah(diserahkan)}</p>
      </div>

      <Field
        label="Uang dihitung bendahara (Rp)"
        wajib
        galat={errors.uang_diterima_admin?.message}
        bantuan={
          selisih === null ? (
            'Hitung uang fisik dari regu lalu isi di sini.'
          ) : (
            <span data-testid="selisih" className={cn(selisih < 0 && 'font-medium text-red-600', selisih > 0 && 'font-medium text-emerald-700')}>
              {selisih === 0 ? 'Cocok dengan total tercatat (selisih Rp 0).' : `Selisih ${formatSelisih(selisih)} terhadap total tercatat.`}
            </span>
          )
        }
      >
        <Input type="number" inputMode="numeric" min={0} step={500} placeholder={String(total)} {...form.register('uang_diterima_admin', { valueAsNumber: true })} />
      </Field>
      <button
        type="button"
        className="-mt-2 text-xs font-medium text-brand-700 hover:underline"
        onClick={() => form.setValue('uang_diterima_admin', total, { shouldValidate: isSubmitted })}
      >
        Isi sama dengan total tercatat
      </button>

      <Field
        label="Catatan"
        wajib={selisih !== null && selisih !== 0}
        galat={errors.catatan?.message}
        bantuan="Wajib bila uang dihitung berbeda dari total tercatat (mis. alasan kurang/lebih)."
      >
        <Textarea rows={2} maxLength={500} {...form.register('catatan')} />
      </Field>

      <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
        <Button varian="secondary" onClick={onBatal} disabled={isSubmitting}>
          Batal
        </Button>
        <Button type="submit" memuat={isSubmitting} disabled={jumlah === 0}>
          Setor & catat kas {Number.isFinite(uang) ? formatRupiah(uang) : ''}
        </Button>
      </div>
    </form>
  );
}
