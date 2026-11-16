import { useQuery } from '@tanstack/react-query';
import { DataTable } from '@/components/ui/DataTable';
import { Modal } from '@/components/ui/Modal';
import { KeadaanGalat } from '@/components/ui/States';
import { StatusBadge } from '@/components/ui/StatusBadge';
import { formatWaktu } from '@/lib/format';
import type { Rumah } from '@/features/rumah/types';
import { kunciQr, riwayatQr } from '../api';

export function RiwayatQrModal({ rumah, onTutup }: { rumah: Rumah | null; onTutup: () => void }) {
  const { data, isPending, error } = useQuery({
    queryKey: kunciQr.riwayat(rumah?.id ?? ''),
    queryFn: () => riwayatQr(rumah!.id),
    enabled: rumah !== null,
  });
  return (
    <Modal terbuka={rumah !== null} onTutup={onTutup} judul={`Riwayat QR ${rumah?.kode_rumah ?? ''}`} ukuran="xl">
      {error ? (
        <KeadaanGalat galat={error} />
      ) : (
        <DataTable
          data={data}
          memuat={isPending}
          kunciBaris={(q) => q.id}
          kosong="Rumah ini belum pernah dibuatkan QR."
          kolom={[
            { kunci: 'versi', judul: 'Versi', isi: (q) => <span className="font-semibold">v{q.versi}</span> },
            { kunci: 'status', judul: 'Status', isi: (q) => <StatusBadge status={q.status} /> },
            { kunci: 'dibuat', judul: 'Dibuat', isi: (q) => formatWaktu(q.created_at) },
            { kunci: 'cetak', judul: 'Dicetak', isi: (q) => formatWaktu(q.dicetak_at) },
            {
              kunci: 'cabut',
              judul: 'Dicabut',
              isi: (q) =>
                q.dicabut_at ? (
                  <div className="text-xs">
                    <p>{formatWaktu(q.dicabut_at)}</p>
                    <p className="text-slate-500">{q.alasan_cabut}</p>
                  </div>
                ) : (
                  '-'
                ),
            },
          ]}
        />
      )}
    </Modal>
  );
}
