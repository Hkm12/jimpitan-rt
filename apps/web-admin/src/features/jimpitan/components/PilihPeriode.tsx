import { Select } from '@/components/ui/Input';
import { labelPeriode } from '../lib';
import type { Periode } from '../types';

export function PilihPeriode({
  daftar,
  nilai,
  onPilih,
  denganSemua,
}: {
  daftar: Periode[] | undefined;
  nilai: string;
  onPilih: (id: string) => void;
  denganSemua?: string;
}) {
  return (
    <Select value={nilai} onChange={(e) => onPilih(e.target.value)} aria-label="Periode">
      {denganSemua !== undefined && <option value="">{denganSemua}</option>}
      {!daftar && <option value={nilai}>Memuat…</option>}
      {daftar?.map((p) => (
        <option key={p.id} value={p.id}>
          {labelPeriode(p)}
        </option>
      ))}
    </Select>
  );
}
