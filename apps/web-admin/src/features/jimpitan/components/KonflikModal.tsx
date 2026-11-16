import { useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { Alert } from '@/components/ui/Alert';
import { Button } from '@/components/ui/Button';
import { Field } from '@/components/ui/Field';
import { Input } from '@/components/ui/Input';
import { Modal } from '@/components/ui/Modal';
import { Memuat } from '@/components/ui/Spinner';
import { StatusBadge } from '@/components/ui/StatusBadge';
import { useToast } from '@/components/ui/toast-context';
import { cn } from '@/lib/cn';
import { kosongJadiNull } from '@/lib/form';
import { keApiError } from '@/lib/http';
import { formatRupiah, formatWaktu } from '@/lib/format';
import { kunciJimpitan, daftarPencatatan, selesaikanKonflik } from '../api';
import { LABEL_METODE, type Pencatatan } from '../types';

/** Admin memilih SATU pencatatan yang berlaku untuk rumah+periode berkonflik (A-24); sisanya dibatalkan. */
export function KonflikModal({ pencatatan, onTutup }: { pencatatan: Pencatatan | null; onTutup: () => void }) {
  return (
    <Modal terbuka={pencatatan !== null} onTutup={onTutup} judul={`Selesaikan konflik rumah ${pencatatan?.rumah?.kode_rumah ?? ''}`} ukuran="lg">
      {pencatatan && <IsiKonflik acuan={pencatatan} onTutup={onTutup} />}
    </Modal>
  );
}

function IsiKonflik({ acuan, onTutup }: { acuan: Pencatatan; onTutup: () => void }) {
  const qc = useQueryClient();
  const toast = useToast();
  const filter = { periode_id: acuan.periode?.id, rumah_id: acuan.rumah?.id, per_halaman: 50 };
  const { data, isPending, error } = useQuery({
    queryKey: kunciJimpitan.daftarPencatatan(filter),
    queryFn: () => daftarPencatatan(filter),
  });
  const kandidat = data?.data.filter((p) => p.status_data !== 'dibatalkan') ?? [];
  const [pilihan, setPilihan] = useState<string>('');
  const [catatan, setCatatan] = useState('');
  const [memuat, setMemuat] = useState(false);
  const [galat, setGalat] = useState<string | null>(null);

  const kirim = async () => {
    if (!pilihan) {
      setGalat('Pilih satu pencatatan yang berlaku.');
      return;
    }
    setMemuat(true);
    setGalat(null);
    try {
      await selesaikanKonflik(pilihan, kosongJadiNull(catatan));
      await qc.invalidateQueries({ queryKey: kunciJimpitan.pencatatan });
      await qc.invalidateQueries({ queryKey: kunciJimpitan.periode });
      await qc.invalidateQueries({ queryKey: ['dashboard'] });
      toast('Konflik diselesaikan.');
      onTutup();
    } catch (err) {
      setGalat(keApiError(err).pesan);
    } finally {
      setMemuat(false);
    }
  };

  if (isPending) return <Memuat />;
  if (error) return <Alert nada="galat">{keApiError(error).pesan}</Alert>;

  return (
    <div className="space-y-4">
      <p className="text-sm text-slate-600">
        {acuan.rumah?.alamat}. Pilih pencatatan yang benar; pencatatan lain untuk rumah ini di periode {acuan.periode?.kode} akan dibatalkan.
      </p>
      {galat && <Alert nada="galat">{galat}</Alert>}
      <fieldset className="space-y-2">
        <legend className="sr-only">Pencatatan yang berlaku</legend>
        {kandidat.map((p) => (
          <label
            key={p.id}
            className={cn(
              'flex cursor-pointer gap-3 rounded-lg border p-3 text-sm',
              pilihan === p.id ? 'border-brand-600 bg-brand-50 ring-1 ring-brand-600' : 'border-slate-200 hover:bg-slate-50',
            )}
          >
            <input type="radio" name="pilihan" value={p.id} checked={pilihan === p.id} onChange={() => setPilihan(p.id)} className="mt-1 accent-brand-700" />
            <div className="flex-1">
              <div className="flex flex-wrap items-center gap-2">
                <span className="font-medium">
                  {p.petugas?.nama} ({p.petugas?.kode_petugas})
                </span>
                <StatusBadge status={p.status_data} />
                <StatusBadge status={p.status} />
              </div>
              <p className="mt-1 text-slate-600">
                Diterima <strong>{formatRupiah(p.nominal_diterima)}</strong> dari tagihan {formatRupiah(p.nominal_tagihan)} · {LABEL_METODE[p.metode_input]} ·{' '}
                {formatWaktu(p.dicatat_at_perangkat)}
              </p>
              {p.catatan && <p className="mt-1 text-xs text-slate-500">Catatan: {p.catatan}</p>}
            </div>
          </label>
        ))}
      </fieldset>
      <Field label="Catatan keputusan" bantuan="Opsional, tersimpan di alasan pembatalan & audit log.">
        <Input value={catatan} maxLength={255} onChange={(e) => setCatatan(e.target.value)} />
      </Field>
      <div className="flex justify-end gap-2">
        <Button varian="secondary" onClick={onTutup}>
          Batal
        </Button>
        <Button onClick={kirim} memuat={memuat} disabled={!pilihan}>
          Tetapkan yang berlaku
        </Button>
      </div>
    </div>
  );
}
