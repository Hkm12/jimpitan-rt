import { useState, type ReactNode } from 'react';
import { keApiError } from '@/lib/http';
import { Alert } from './Alert';
import { Button, type VarianTombol } from './Button';
import { Field } from './Field';
import { Textarea } from './Input';
import { Modal } from './Modal';

type Props = {
  terbuka: boolean;
  onTutup: () => void;
  judul: string;
  pesan?: ReactNode;
  labelKonfirmasi?: string;
  varian?: VarianTombol;
  /** Bila diisi, dialog menampilkan isian alasan/catatan. */
  labelAlasan?: string;
  alasanWajib?: boolean;
  bantuanAlasan?: string;
  maksAlasan?: number;
  onKonfirmasi: (alasan: string) => Promise<unknown>;
};

/**
 * Dialog konfirmasi tindakan (hapus, batalkan, cabut, balik, …) dengan isian alasan opsional.
 * Galat dari API (`error.pesan` dan `error.detail`) ditampilkan di dalam dialog.
 */
export function DialogAksi(props: Props) {
  // Konten dipasang ulang setiap kali dialog dibuka agar isian & galat kembali bersih.
  return (
    <Modal terbuka={props.terbuka} onTutup={props.onTutup} judul={props.judul} ukuran="sm">
      {props.terbuka && <IsiDialogAksi {...props} />}
    </Modal>
  );
}

function IsiDialogAksi({
  onTutup,
  pesan,
  labelKonfirmasi = 'Ya, lanjutkan',
  varian = 'primary',
  labelAlasan,
  alasanWajib = true,
  bantuanAlasan,
  maksAlasan = 255,
  onKonfirmasi,
}: Props) {
  const [alasan, setAlasan] = useState('');
  const [memproses, setMemproses] = useState(false);
  const [galat, setGalat] = useState<string | null>(null);
  const [galatAlasan, setGalatAlasan] = useState<string | undefined>();

  const kirim = async (e: React.FormEvent) => {
    e.preventDefault();
    // Hentikan agar submit tidak merambat (lewat portal React) ke form induk.
    e.stopPropagation();
    setGalat(null);
    setGalatAlasan(undefined);
    if (labelAlasan && alasanWajib && alasan.trim() === '') {
      setGalatAlasan(`${labelAlasan} wajib diisi.`);
      return;
    }
    setMemproses(true);
    try {
      await onKonfirmasi(alasan.trim());
      onTutup();
    } catch (err) {
      const g = keApiError(err);
      const detail = g.galatField('alasan') ?? g.galatField('catatan');
      if (detail) setGalatAlasan(detail);
      else setGalat(g.pesan);
    } finally {
      setMemproses(false);
    }
  };

  return (
    <form onSubmit={kirim} className="space-y-4" noValidate>
      {pesan && <div className="text-sm text-slate-600">{pesan}</div>}
      {galat && <Alert nada="galat">{galat}</Alert>}
      {labelAlasan && (
        <Field label={labelAlasan} wajib={alasanWajib} galat={galatAlasan} bantuan={bantuanAlasan}>
          <Textarea value={alasan} maxLength={maksAlasan} onChange={(e) => setAlasan(e.target.value)} rows={3} />
        </Field>
      )}
      <div className="flex justify-end gap-2 pt-1">
        <Button varian="secondary" onClick={onTutup} disabled={memproses}>
          Batal
        </Button>
        <Button type="submit" varian={varian} memuat={memproses} data-fokus>
          {labelKonfirmasi}
        </Button>
      </div>
    </form>
  );
}
