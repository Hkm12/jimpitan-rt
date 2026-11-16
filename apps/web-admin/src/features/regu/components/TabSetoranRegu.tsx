import { useState } from 'react';
import { Link } from 'react-router';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { Memuat } from '@/components/ui/Spinner';
import { BarFilter, ItemFilter, KeadaanGalat } from '@/components/ui/States';
import { StatusBadge } from '@/components/ui/StatusBadge';
import { formatRupiah } from '@/lib/format';
import { usePantau } from '../api';
import { anggotaSiapSetor } from '../lib';
import type { Regu } from '../types';
import { DialogSetorRegu } from './DialogSetorRegu';
import { PilihTanggalRegu } from './PilihTanggalRegu';
import { TabelSetoranRegu } from './TabelSetoranRegu';

/**
 * Tab "Setoran regu" di halaman Verifikasi: regu pada tanggal terpilih yang punya anggota siap
 * disetor, tombol "Setor regu ini", dan riwayat setoran regu periode tersebut.
 */
export function TabSetoranRegu({ periodeId, halaman, onHalaman }: { periodeId: string; halaman: number; onHalaman: (h: number) => void }) {
  const [tanggal, setTanggal] = useState('');
  const [setor, setSetor] = useState<Regu | null>(null);
  const { data, isPending, error, refetch } = usePantau({ periode_id: periodeId || undefined, tanggal: tanggal || undefined });
  const reguDialog = setor ? (data?.regu.find((r) => r.regu.zona?.id === setor.regu.zona?.id) ?? setor) : null;
  const pantauKe = data?.periode && data.tanggal ? `/pantau?periode_id=${data.periode.id}&tanggal=${data.tanggal}` : '/pantau';

  return (
    <div className="space-y-4">
      <Card judul="Setor per regu" aksi={<Link to={pantauKe} className="text-sm font-medium text-brand-700 hover:underline">Buka Pantau Penarikan ›</Link>}>
        <BarFilter>
          <ItemFilter label="Tanggal penarikan" lebar="w-full sm:w-56">
            <PilihTanggalRegu data={data} nilai={tanggal || data?.tanggal || ''} onPilih={setTanggal} />
          </ItemFilter>
          <p className="w-full pb-1 text-xs text-slate-500 sm:w-auto sm:flex-1">
            Tugas yang sudah diserahkan dalam satu regu disetujui sekaligus dengan satu total uang dan menjadi satu kas masuk.
          </p>
        </BarFilter>
        {isPending ? (
          <Memuat />
        ) : error && !data ? (
          <div className="p-4">
            <KeadaanGalat galat={error} onUlang={() => void refetch()} />
          </div>
        ) : data.regu.length === 0 ? (
          <p className="px-4 py-8 text-center text-sm text-slate-500">Tidak ada regu pada tanggal ini.</p>
        ) : (
          <ul className="divide-y divide-slate-100">
            {data.regu.map((r) => {
              const siap = anggotaSiapSetor(r.anggota);
              const totalSiap = siap.reduce((n, a) => n + a.total_diterima, 0);
              return (
                <li key={r.regu.zona?.id ?? 'tanpa-zona'} className="flex flex-wrap items-center justify-between gap-3 px-4 py-3">
                  <div className="min-w-0">
                    <p className="flex flex-wrap items-center gap-2 font-medium text-slate-900">
                      Regu {r.regu.nama} <StatusBadge status={r.regu.status} />
                    </p>
                    <p className="text-xs text-slate-500">
                      Total regu {formatRupiah(r.ringkasan.total_diterima)} · serah {r.ringkasan.anggota_sudah_serah}/{r.ringkasan.anggota_total} · diverifikasi{' '}
                      {r.ringkasan.anggota_diverifikasi}
                    </p>
                  </div>
                  {siap.length > 0 ? (
                    <Button ukuran="sm" onClick={() => setSetor(r)}>
                      Setor regu ini ({siap.length} · {formatRupiah(totalSiap)})
                    </Button>
                  ) : (
                    <span className="text-xs text-slate-500">{r.regu.status === 'sudah_disetor' ? 'Sudah disetor semua' : 'Belum ada yang siap disetor'}</span>
                  )}
                </li>
              );
            })}
          </ul>
        )}
      </Card>
      <TabelSetoranRegu periodeId={periodeId} halaman={halaman} onHalaman={onHalaman} />
      <DialogSetorRegu regu={reguDialog} onTutup={() => setSetor(null)} />
    </div>
  );
}
