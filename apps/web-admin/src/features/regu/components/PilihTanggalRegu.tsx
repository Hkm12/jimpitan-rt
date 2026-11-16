import { Select } from '@/components/ui/Input';
import { formatHariPendek, hariIniWib } from '@/lib/format';
import type { DataPantau } from '../types';

/** Pilihan tanggal penarikan dari `tanggal_tersedia` (tanggal yang punya jadwal). */
export function PilihTanggalRegu({ data, nilai, onPilih }: { data: DataPantau | undefined; nilai: string; onPilih: (t: string) => void }) {
  const hariIni = hariIniWib();
  const daftar = data?.tanggal_tersedia ?? [];
  return (
    <Select value={nilai} onChange={(e) => onPilih(e.target.value)} aria-label="Tanggal penarikan" disabled={daftar.length === 0}>
      {daftar.length === 0 && <option value="">{data ? 'Tidak ada jadwal' : 'Memuat…'}</option>}
      {daftar.map((t) => (
        <option key={t} value={t}>
          {formatHariPendek(t)}
          {t === hariIni ? ' (hari ini)' : ''}
        </option>
      ))}
    </Select>
  );
}
