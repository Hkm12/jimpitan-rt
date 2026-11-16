import { useState } from 'react';
import { Alert } from '@/components/ui/Alert';
import { Button } from '@/components/ui/Button';
import { Field } from '@/components/ui/Field';
import { Input } from '@/components/ui/Input';
import { Modal } from '@/components/ui/Modal';
import { keApiError } from '@/lib/http';
import { formatRupiah, formatTanggal, hariIniWib } from '@/lib/format';
import { bayarDenda } from '../api';
import type { Denda } from '../types';

type Props = { denda: Denda | null; onTutup: () => void; onSelesai: (hasil: Denda) => void | Promise<void> };

/** Konfirmasi "Tandai lunas": tanggal bayar (bawaan hari ini) → kas masuk "Denda petugas". */
export function DialogBayarDenda({ denda, onTutup, onSelesai }: Props) {
  return (
    <Modal terbuka={denda !== null} onTutup={onTutup} judul="Tandai denda lunas" ukuran="sm">
      {denda && <IsiBayar denda={denda} onTutup={onTutup} onSelesai={onSelesai} />}
    </Modal>
  );
}

function IsiBayar({ denda, onTutup, onSelesai }: { denda: Denda; onTutup: () => void; onSelesai: Props['onSelesai'] }) {
  const [tanggal, setTanggal] = useState(hariIniWib());
  const [memproses, setMemproses] = useState(false);
  const [galat, setGalat] = useState<string | null>(null);
  const [galatTanggal, setGalatTanggal] = useState<string | undefined>();

  const kirim = async (e: React.FormEvent) => {
    e.preventDefault();
    setGalat(null);
    setGalatTanggal(undefined);
    if (!tanggal) {
      setGalatTanggal('Tanggal bayar wajib diisi.');
      return;
    }
    setMemproses(true);
    try {
      const hasil = await bayarDenda(denda.id, tanggal);
      await onSelesai(hasil);
      onTutup();
    } catch (err) {
      const g = keApiError(err);
      const f = g.galatField('tanggal');
      if (f) setGalatTanggal(f);
      else setGalat(g.pesan);
    } finally {
      setMemproses(false);
    }
  };

  return (
    <form onSubmit={kirim} className="space-y-4" noValidate>
      <p className="text-sm text-slate-600">
        Denda <strong>{formatRupiah(denda.nominal)}</strong> milik <strong>{denda.petugas?.nama}</strong> (jadwal {formatTanggal(denda.tanggal_tugas)}) dicatat
        lunas dan otomatis menjadi <strong>kas masuk terverifikasi</strong> kategori “Denda petugas”.
      </p>
      {galat && <Alert nada="galat">{galat}</Alert>}
      <Field label="Tanggal bayar" wajib galat={galatTanggal} bantuan="Menjadi tanggal transaksi kas.">
        <Input type="date" value={tanggal} max={hariIniWib()} onChange={(e) => setTanggal(e.target.value)} />
      </Field>
      <div className="flex justify-end gap-2 pt-1">
        <Button varian="secondary" onClick={onTutup} disabled={memproses}>
          Batal
        </Button>
        <Button type="submit" memuat={memproses} data-fokus>
          Tandai lunas
        </Button>
      </div>
    </form>
  );
}
