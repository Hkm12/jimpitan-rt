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
import { terapkanGalatApi } from '@/lib/form';
import { formatRupiah, hariIniWib } from '@/lib/format';
import { buatKas, kunciKas, ubahKas, useKategoriKas } from '../api';
import { periksaLampiran, skemaKas, type NilaiKas } from '../schemas';
import { BUKU_KAS, keBuku, LABEL_BUKU, type BukuKas, type Kas } from '../types';

type Props = { terbuka: boolean; kas: Kas | null; onTutup: () => void; /** Buku bawaan untuk draft baru (sesuai tab aktif). */ bukuAwal?: BukuKas };

export function FormKasModal({ terbuka, kas, onTutup, bukuAwal = 'kas_rt' }: Props) {
  return (
    <Modal
      terbuka={terbuka}
      onTutup={onTutup}
      judul={kas ? `Ubah draft ${kas.nomor} · ${LABEL_BUKU[keBuku(kas.buku)]}` : 'Transaksi kas baru (draft)'}
      ukuran="lg"
    >
      {terbuka && <IsiForm kas={kas} onTutup={onTutup} bukuAwal={bukuAwal} />}
    </Modal>
  );
}

function IsiForm({ kas, onTutup, bukuAwal }: { kas: Kas | null; onTutup: () => void; bukuAwal: BukuKas }) {
  const [buku, setBuku] = useState<BukuKas>(kas ? keBuku(kas.buku) : bukuAwal);
  const { data: kategori } = useKategoriKas();
  const qc = useQueryClient();
  const toast = useToast();
  const [galat, setGalat] = useState<string | null>(null);
  const [lampiran, setLampiran] = useState<File | null>(null);
  const [galatLampiran, setGalatLampiran] = useState<string | null>(null);

  const form = useForm<NilaiKas>({
    resolver: zodResolver(skemaKas),
    defaultValues: {
      tanggal: kas?.tanggal ?? hariIniWib(),
      jenis: kas?.jenis ?? 'keluar',
      kategori_id: kas?.kategori?.id ?? '',
      nominal: kas?.nominal ?? Number.NaN,
      keterangan: kas?.keterangan ?? '',
    },
  });
  const { errors, isSubmitting } = form.formState;
  const jenis = useWatch({ control: form.control, name: 'jenis' });
  const nominal = useWatch({ control: form.control, name: 'nominal' });
  // Kategori sistem (Jimpitan) hanya untuk transaksi otomatis; kategori nonaktif disembunyikan.
  const pilihanKategori = kategori?.filter((k) => k.jenis === jenis && !k.sistem && (k.aktif || k.id === kas?.kategori?.id)) ?? [];

  const kirim = form.handleSubmit(async (n) => {
    setGalat(null);
    const g = periksaLampiran(lampiran);
    if (g) {
      setGalatLampiran(g);
      return;
    }
    try {
      const hasil = kas ? await ubahKas(kas.id, n, lampiran) : await buatKas(n, lampiran, buku);
      await qc.invalidateQueries({ queryKey: kunciKas.semua });
      await qc.invalidateQueries({ queryKey: ['dashboard'] });
      toast(kas ? `Draft ${hasil.nomor} diperbarui.` : `Draft ${hasil.nomor} dibuat. Verifikasi agar masuk saldo.`);
      onTutup();
    } catch (err) {
      const { galat: ge, pesan } = terapkanGalatApi(err, form.setError, ['tanggal', 'jenis', 'kategori_id', 'nominal', 'keterangan']);
      const gl = ge.galatField('lampiran');
      if (gl) setGalatLampiran(gl);
      setGalat(pesan);
    }
  });

  return (
    <form onSubmit={kirim} noValidate className="space-y-4">
      {galat && <Alert nada="galat">{galat}</Alert>}
      <fieldset>
        <legend className="mb-1 block text-sm font-medium text-slate-700">Buku kas</legend>
        {kas ? (
          <p className="text-sm text-slate-700">
            {LABEL_BUKU[buku]} <span className="text-xs text-slate-500">(buku tidak dapat diganti setelah draft dibuat)</span>
          </p>
        ) : (
          <div className="grid grid-cols-2 gap-2">
            {BUKU_KAS.map((b) => (
              <label
                key={b}
                className={`cursor-pointer rounded-lg border p-2.5 text-sm ${buku === b ? 'border-brand-600 bg-brand-50 ring-1 ring-brand-600' : 'border-slate-200 hover:bg-slate-50'}`}
              >
                <input type="radio" name="buku" value={b} checked={buku === b} onChange={() => setBuku(b)} className="sr-only" />
                <span className="block font-semibold">{LABEL_BUKU[b]}</span>
                <span className="text-xs text-slate-500">{b === 'denda' ? 'Uang denda petugas (DM/DK)' : 'Kas umum RT (KM/KK)'}</span>
              </label>
            ))}
          </div>
        )}
      </fieldset>
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <Field label="Jenis" wajib galat={errors.jenis?.message}>
          <Select
            {...form.register('jenis', {
              onChange: () => form.setValue('kategori_id', ''),
            })}
          >
            <option value="keluar">Kas keluar</option>
            <option value="masuk">Kas masuk</option>
          </Select>
        </Field>
        <Field label="Tanggal" wajib galat={errors.tanggal?.message}>
          <Input type="date" {...form.register('tanggal')} />
        </Field>
        <Field label="Kategori" wajib galat={errors.kategori_id?.message}>
          <Select {...form.register('kategori_id')}>
            <option value="">— Pilih kategori —</option>
            {pilihanKategori.map((k) => (
              <option key={k.id} value={k.id}>
                {k.nama}
              </option>
            ))}
          </Select>
        </Field>
        <Field label="Nominal (Rp)" wajib galat={errors.nominal?.message} bantuan={Number.isFinite(nominal) ? formatRupiah(nominal) : undefined}>
          <Input type="number" inputMode="numeric" min={1} step={500} {...form.register('nominal', { valueAsNumber: true })} />
        </Field>
        <Field label="Keterangan" wajib galat={errors.keterangan?.message} className="sm:col-span-2">
          <Textarea rows={2} maxLength={500} {...form.register('keterangan')} />
        </Field>
        <Field
          label="Lampiran bukti"
          galat={galatLampiran ?? undefined}
          bantuan={kas?.ada_lampiran ? 'Sudah ada lampiran; pilih berkas baru untuk mengganti. JPG/PNG/PDF maks. 5 MB.' : 'Opsional. JPG, PNG, atau PDF maks. 5 MB.'}
          className="sm:col-span-2"
        >
          <Input
            type="file"
            accept=".jpg,.jpeg,.png,.pdf,image/jpeg,image/png,application/pdf"
            onChange={(e) => {
              const f = e.target.files?.[0] ?? null;
              setLampiran(f);
              setGalatLampiran(periksaLampiran(f));
            }}
          />
        </Field>
      </div>
      <p className="text-xs text-slate-500">Transaksi disimpan sebagai draft dan baru memengaruhi saldo setelah diverifikasi.</p>
      <div className="flex justify-end gap-2 border-t border-slate-100 pt-4">
        <Button varian="secondary" onClick={onTutup}>
          Batal
        </Button>
        <Button type="submit" memuat={isSubmitting}>
          Simpan draft
        </Button>
      </div>
    </form>
  );
}
