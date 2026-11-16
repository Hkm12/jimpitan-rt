import { useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { Button } from '@/components/ui/Button';
import { DataTable } from '@/components/ui/DataTable';
import { DialogAksi } from '@/components/ui/DialogAksi';
import { Modal } from '@/components/ui/Modal';
import { KeadaanGalat } from '@/components/ui/States';
import { AktifBadge } from '@/components/ui/StatusBadge';
import { useToast } from '@/components/ui/toast-context';
import { formatWaktu } from '@/lib/format';
import { cabutPerangkat, daftarPerangkat, kunciPetugas } from '../api';
import type { Perangkat, Petugas } from '../types';

export function PerangkatModal({ petugas, onTutup }: { petugas: Petugas | null; onTutup: () => void }) {
  const qc = useQueryClient();
  const toast = useToast();
  const [cabut, setCabut] = useState<Perangkat | null>(null);
  const { data, isPending, error } = useQuery({
    queryKey: kunciPetugas.perangkat(petugas?.id ?? ''),
    queryFn: () => daftarPerangkat(petugas!.id),
    enabled: petugas !== null,
  });

  return (
    <Modal terbuka={petugas !== null} onTutup={onTutup} judul={`Perangkat ${petugas?.nama ?? ''}`} ukuran="xl">
      <p className="mb-3 text-sm text-slate-500">
        Satu akun petugas hanya aktif di satu HP. Cabut perangkat bila HP hilang/diganti; petugas harus login ulang.
      </p>
      {error ? (
        <KeadaanGalat galat={error} />
      ) : (
        <DataTable
          data={data}
          memuat={isPending}
          kunciBaris={(p) => p.id}
          kosong="Belum ada perangkat terdaftar."
          kolom={[
            {
              kunci: 'nama',
              judul: 'Perangkat',
              isi: (p) => (
                <div>
                  <p className="font-medium">{p.nama_perangkat ?? 'Tanpa nama'}</p>
                  <p className="text-xs break-all text-slate-500">{p.device_id}</p>
                </div>
              ),
            },
            { kunci: 'versi', judul: 'Versi app', isi: (p) => p.versi_aplikasi ?? '-' },
            { kunci: 'sync', judul: 'Sinkron terakhir', isi: (p) => formatWaktu(p.terakhir_sync_at) },
            { kunci: 'lihat', judul: 'Terakhir aktif', isi: (p) => formatWaktu(p.terakhir_dilihat_at) },
            {
              kunci: 'status',
              judul: 'Status',
              isi: (p) => (
                <div>
                  <AktifBadge aktif={p.aktif} />
                  {p.dicabut_at && <p className="mt-0.5 text-xs text-slate-500">Dicabut {formatWaktu(p.dicabut_at)}</p>}
                </div>
              ),
            },
            {
              kunci: 'aksi',
              judul: <span className="sr-only">Aksi</span>,
              className: 'text-right',
              isi: (p) =>
                p.aktif && (
                  <Button ukuran="sm" varian="danger" onClick={() => setCabut(p)}>
                    Cabut
                  </Button>
                ),
            },
          ]}
        />
      )}
      <DialogAksi
        terbuka={cabut !== null}
        onTutup={() => setCabut(null)}
        judul="Cabut perangkat"
        varian="danger"
        labelKonfirmasi="Cabut"
        pesan={`Cabut akses perangkat "${cabut?.nama_perangkat ?? cabut?.device_id ?? ''}"? Data yang belum tersinkron di HP tersebut tidak dapat dikirim lagi.`}
        onKonfirmasi={async () => {
          await cabutPerangkat(cabut!.id);
          await qc.invalidateQueries({ queryKey: kunciPetugas.perangkat(petugas!.id) });
          toast('Perangkat dicabut.');
        }}
      />
    </Modal>
  );
}
