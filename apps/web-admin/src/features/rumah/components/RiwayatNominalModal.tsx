import { useQuery } from '@tanstack/react-query';
import { DataTable } from '@/components/ui/DataTable';
import { Modal } from '@/components/ui/Modal';
import { KeadaanGalat } from '@/components/ui/States';
import { formatRupiah, formatTanggal, formatWaktu } from '@/lib/format';
import { ambilRiwayatNominal, kunciRumah } from '../api';
import type { Rumah } from '../types';

export function RiwayatNominalModal({ rumah, onTutup }: { rumah: Rumah | null; onTutup: () => void }) {
  const { data, isPending, error } = useQuery({
    queryKey: kunciRumah.riwayatNominal(rumah?.id ?? ''),
    queryFn: () => ambilRiwayatNominal(rumah!.id),
    enabled: rumah !== null,
  });

  return (
    <Modal terbuka={rumah !== null} onTutup={onTutup} judul={`Riwayat nominal ${rumah?.kode_rumah ?? ''}`} ukuran="lg">
      {error ? (
        <KeadaanGalat galat={error} />
      ) : (
        <DataTable
          data={data}
          memuat={isPending}
          kunciBaris={(r) => r.id}
          kosong="Belum ada riwayat perubahan nominal."
          kolom={[
            { kunci: 'berlaku', judul: 'Berlaku mulai', isi: (r) => formatTanggal(r.berlaku_mulai) },
            { kunci: 'lama', judul: 'Lama', className: 'angka', isi: (r) => formatRupiah(r.nominal_lama) },
            { kunci: 'baru', judul: 'Baru', className: 'angka', isi: (r) => <span className="font-medium">{formatRupiah(r.nominal_baru)}</span> },
            { kunci: 'alasan', judul: 'Alasan', isi: (r) => r.alasan ?? '-' },
            {
              kunci: 'oleh',
              judul: 'Diubah oleh',
              isi: (r) => (
                <span>
                  {r.diubah_oleh ?? '-'}
                  <span className="block text-xs text-slate-500">{formatWaktu(r.created_at)}</span>
                </span>
              ),
            },
          ]}
        />
      )}
    </Modal>
  );
}
