import { useState } from 'react';
import { Alert } from '@/components/ui/Alert';
import { Button } from '@/components/ui/Button';
import { Field } from '@/components/ui/Field';
import { Input, Select, Textarea } from '@/components/ui/Input';
import { Modal } from '@/components/ui/Modal';
import { formatRupiah } from '@/lib/format';
import { keApiError } from '@/lib/http';
import { pemutihanLunas } from '../api';
import { pilihanPemutihan, type PilihanPemutihan } from '../pemutihan';
import { NAMA_BULAN, type PosisiRumahBulanan } from '../types';

type Props = {
  /** Rumah sasaran; dialog terbuka selama tidak null. */
  posisi: PosisiRumahBulanan | null;
  /** Bulan yang sedang ditampilkan di halaman. */
  tahun: number;
  bulan: number;
  onTutup: () => void;
  /** Dipanggil setelah pemutihan tercatat (untuk refresh data & toast di halaman). */
  onSelesai: (pilihan: PilihanPemutihan, nominal: number | undefined) => Promise<void>;
};

/**
 * Dialog pemutihan kekurangan jimpitan satu rumah.
 * Admin memilih bulan (bulan diminta/tunggakan), nominal bawaan sebesar kekurangan
 * bulan itu (boleh diubah, dikosongkan berarti seluruhnya), dan alasan wajib.
 */
export function DialogPemutihan({ posisi, tahun, bulan, onTutup, onSelesai }: Props) {
  return (
    <Modal terbuka={posisi !== null} onTutup={onTutup} judul="Pemutihan kekurangan" ukuran="sm">
      {posisi && <IsiDialogPemutihan posisi={posisi} tahun={tahun} bulan={bulan} onTutup={onTutup} onSelesai={onSelesai} />}
    </Modal>
  );
}

function IsiDialogPemutihan({ posisi, tahun, bulan, onTutup, onSelesai }: Props & { posisi: PosisiRumahBulanan }) {
  const pilihan = pilihanPemutihan(posisi, tahun, bulan);
  // Bawaan: bulan yang sedang ditampilkan bila masih kurang, selain itu tunggakan terlama.
  const awal = pilihan.find((p) => p.tahun === tahun && p.bulan === bulan) ?? pilihan[0];
  const [kunciPilihan, setKunciPilihan] = useState(awal ? `${awal.tahun}-${awal.bulan}` : '');
  const [nominal, setNominal] = useState(awal ? String(awal.kekurangan) : '');
  const [alasan, setAlasan] = useState('');
  const [memproses, setMemproses] = useState(false);
  const [galat, setGalat] = useState<string | null>(null);
  const [galatNominal, setGalatNominal] = useState<string | undefined>();
  const [galatAlasan, setGalatAlasan] = useState<string | undefined>();

  const terpilih = pilihan.find((p) => `${p.tahun}-${p.bulan}` === kunciPilihan) ?? awal;

  const gantiPilihan = (kunci: string) => {
    setKunciPilihan(kunci);
    const p = pilihan.find((x) => `${x.tahun}-${x.bulan}` === kunci);
    if (p) setNominal(String(p.kekurangan));
    setGalatNominal(undefined);
  };

  const kirim = async (e: React.FormEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setGalat(null);
    setGalatNominal(undefined);
    setGalatAlasan(undefined);
    if (!terpilih) return;

    const teksNominal = nominal.trim();
    let nilaiNominal: number | undefined;
    if (teksNominal !== '') {
      nilaiNominal = Number(teksNominal);
      if (!Number.isInteger(nilaiNominal) || nilaiNominal <= 0) {
        setGalatNominal('Nominal harus bilangan bulat lebih dari 0, atau kosongkan untuk memutihkan seluruhnya.');
        return;
      }
      if (nilaiNominal > terpilih.kekurangan) {
        setGalatNominal(
          `Nominal tidak boleh melebihi kekurangan ${NAMA_BULAN[terpilih.bulan - 1]} ${terpilih.tahun} (${formatRupiah(terpilih.kekurangan)}).`,
        );
        return;
      }
    }
    if (alasan.trim() === '') {
      setGalatAlasan('Alasan pemutihan wajib diisi.');
      return;
    }

    setMemproses(true);
    try {
      await pemutihanLunas(posisi.rumah.id, terpilih.tahun, terpilih.bulan, alasan.trim(), nilaiNominal);
      await onSelesai(terpilih, nilaiNominal);
      onTutup();
    } catch (err) {
      const g = keApiError(err);
      const detailNominal = g.galatField('nominal');
      const detailAlasan = g.galatField('alasan');
      if (detailNominal) setGalatNominal(detailNominal);
      if (detailAlasan) setGalatAlasan(detailAlasan);
      if (!detailNominal && !detailAlasan) setGalat(g.pesan);
    } finally {
      setMemproses(false);
    }
  };

  return (
    <form onSubmit={kirim} className="space-y-4" noValidate>
      <p className="text-sm text-slate-600">
        Putihkan kekurangan rumah <strong>{posisi.rumah.kode_rumah}</strong>
        {posisi.rumah.nama_kepala_keluarga && <> ({posisi.rumah.nama_kepala_keluarga})</>}. Kekurangan yang diputihkan dianggap
        tertutup tanpa pembayaran dan tercatat beserta alasannya.
      </p>
      {galat && <Alert nada="galat">{galat}</Alert>}
      <Field label="Bulan yang diputihkan" wajib>
        <Select value={kunciPilihan} onChange={(e) => gantiPilihan(e.target.value)}>
          {pilihan.map((p) => (
            <option key={`${p.tahun}-${p.bulan}`} value={`${p.tahun}-${p.bulan}`}>
              {NAMA_BULAN[p.bulan - 1]} {p.tahun} — kekurangan {formatRupiah(p.kekurangan)}
              {p.tahun === tahun && p.bulan === bulan ? ' (bulan ini)' : ' (tunggakan)'}
            </option>
          ))}
        </Select>
      </Field>
      <Field
        label="Nominal pemutihan (Rp)"
        galat={galatNominal}
        bantuan={
          terpilih
            ? `Bawaan sebesar kekurangan bulan terpilih (${formatRupiah(terpilih.kekurangan)}). Ubah untuk pemutihan sebagian, atau kosongkan untuk memutihkan seluruhnya.`
            : undefined
        }
      >
        <Input
          type="number"
          inputMode="numeric"
          min={1}
          step={500}
          value={nominal}
          onChange={(e) => setNominal(e.target.value)}
          placeholder={terpilih ? String(terpilih.kekurangan) : undefined}
        />
      </Field>
      <Field label="Alasan pemutihan" wajib galat={galatAlasan} bantuan="Mis. rumah kosong, musibah, atau keputusan musyawarah RT.">
        <Textarea value={alasan} maxLength={255} onChange={(e) => setAlasan(e.target.value)} rows={3} />
      </Field>
      <div className="flex justify-end gap-2 pt-1">
        <Button varian="secondary" onClick={onTutup} disabled={memproses}>
          Batal
        </Button>
        <Button type="submit" varian="warning" memuat={memproses} data-fokus>
          Putihkan
        </Button>
      </div>
    </form>
  );
}
