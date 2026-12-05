import { useCountUp } from '@/hooks/useCountUp';
import { formatAngka } from '@/lib/format';

/** Angka yang beranimasi (count-up) menuju nilainya setiap kali berubah. */
export function AngkaAnimasi({ nilai, format = formatAngka, durasi }: { nilai: number; format?: (n: number) => string; durasi?: number }) {
  const tampil = useCountUp(nilai, durasi);
  return <>{format(tampil)}</>;
}
