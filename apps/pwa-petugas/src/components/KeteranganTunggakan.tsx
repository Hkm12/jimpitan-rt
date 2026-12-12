import { keteranganTampil } from '@/lib/keterangan';

/**
 * Baris-baris kecil keterangan tunggakan/kredit/pemutihan di bawah status
 * bulan ini. Status bulan ini tetap yang paling menonjol; keterangan hanya
 * catatan pendukung. Kosong/absen → tidak merender apa pun (tampilan lama
 * tidak berubah).
 */
export function KeteranganTunggakan({ keterangan }: { keterangan?: unknown }) {
  const baris = keteranganTampil(keterangan);
  if (baris.length === 0) return null;
  return (
    <div className="mt-1.5 space-y-0.5">
      {baris.map((k, i) => (
        <p key={i} className="text-xs leading-snug text-slate-500">
          {k}
        </p>
      ))}
    </div>
  );
}
