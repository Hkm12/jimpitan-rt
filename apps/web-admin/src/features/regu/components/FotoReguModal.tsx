import { useEffect, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Alert } from '@/components/ui/Alert';
import { Button } from '@/components/ui/Button';
import { Modal } from '@/components/ui/Modal';
import { Memuat } from '@/components/ui/Spinner';
import { simpanBlob } from '@/lib/http';
import { ambilFotoSerahan } from '../api';

/**
 * Mengambil foto serahan sebagai Blob lalu menyediakan object URL untuk ditampilkan.
 * Dipakai penampil modal dan ubin Galeri Absen (cache query yang sama: `foto-serahan`).
 */
export function useFotoSerahan(serahanId: string | null) {
  const { data, isPending, error } = useQuery({
    queryKey: ['foto-serahan', serahanId],
    queryFn: () => ambilFotoSerahan(serahanId as string),
    enabled: serahanId !== null,
    staleTime: 60_000,
  });
  const [url, setUrl] = useState<string | null>(null);

  useEffect(() => {
    if (!data) return;
    const u = URL.createObjectURL(data);
    setUrl(u);
    return () => URL.revokeObjectURL(u);
  }, [data]);

  return { blob: data, url, isPending, error };
}

/**
 * Penampil foto dokumentasi regu (desain 2026-12-08): foto bersama regu saat penyerahan,
 * ditempel petugas pada catatan serahan. Dokumentasi kegiatan, bukan bukti kehadiran.
 */
export function FotoReguModal({ serahanId, onTutup }: { serahanId: string | null; onTutup: () => void }) {
  const { blob, url, isPending, error } = useFotoSerahan(serahanId);

  const unduh = () => {
    if (!blob || !serahanId) return;
    simpanBlob(blob, `foto-regu-${serahanId}.${blob.type.includes('png') ? 'png' : 'jpg'}`);
  };

  return (
    <Modal
      terbuka={serahanId !== null}
      onTutup={onTutup}
      judul="Foto dokumentasi regu"
      ukuran="lg"
      kaki={
        url ? (
          <Button varian="secondary" ukuran="sm" onClick={unduh}>
            Unduh foto
          </Button>
        ) : undefined
      }
    >
      {isPending ? (
        <Memuat />
      ) : error ? (
        <Alert nada="galat">Foto tidak dapat dimuat.</Alert>
      ) : url ? (
        <img src={url} alt="Foto bersama regu saat penyerahan" className="max-h-[70vh] w-full rounded-md object-contain" />
      ) : null}
      <p className="mt-3 text-xs text-slate-500">Foto dokumentasi kegiatan regu saat penyerahan ke bendahara — bukan bukti kehadiran petugas.</p>
    </Modal>
  );
}
