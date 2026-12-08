import { labelTanggal } from '@/lib/format';
import { LABEL_STATUS_TUGAS, semuaKonteks } from '@/lib/konteks';
import { dataLokal, useVersiData } from '@/lib/store';
import { Kartu, Lencana } from '@/components/ui';

/**
 * Tab Rekap — port `RekapTugasScreen` Android (AP-08): daftar tugas sendiri
 * dari data pull beserta statusnya; mengetuk satu tugas membuka REKAP
 * GABUNGAN malam itu (layar tumpuk `ReguScreen` — rekap regu + bagian
 * "Tugas saya"). Layar Rekap Tugas pribadi tersendiri sudah dilebur (2026-12-08).
 */
export function RekapTabScreen({ onBukaRekap }: { onBukaRekap: (tugasId: string) => void }) {
  useVersiData();
  const pull = dataLokal.pull;
  const daftar = pull ? semuaKonteks(pull).filter((k) => k.tugas) : [];

  if (!pull) {
    return (
      <p className="rounded-xl bg-slate-50 px-4 py-3 text-base text-slate-700 ring-1 ring-slate-200">
        Memuat data… lakukan sinkronisasi.
      </p>
    );
  }
  if (daftar.length === 0) {
    return (
      <p className="rounded-xl bg-slate-50 px-4 py-3 text-base text-slate-700 ring-1 ring-slate-200">
        Belum ada tugas di perangkat. Lakukan sinkronisasi.
      </p>
    );
  }

  return (
    <div className="layar-masuk space-y-2">
      {daftar.map((k) => {
        const t = k.tugas!;
        const warna =
          t.status === 'ditolak'
            ? 'merah'
            : t.status === 'diverifikasi'
              ? 'teal'
              : t.status === 'diserahkan'
                ? 'kuning'
                : t.status === 'dibatalkan'
                  ? 'slate'
                  : 'biru';
        return (
          <Kartu key={t.id} className="p-0">
            <button
              type="button"
              onClick={() => onBukaRekap(t.id)}
              className="flex w-full items-center gap-2 px-4 py-3 text-left active:bg-slate-50"
            >
              <span className="min-w-0 flex-1">
                <span className="block text-base font-bold text-slate-900">
                  {labelTanggal(k.jadwal.tanggal_tugas)}
                </span>
                <span className="mt-1.5 block">
                  <Lencana warna={warna}>{LABEL_STATUS_TUGAS[t.status] ?? t.status}</Lencana>
                </span>
              </span>
              <span className="text-3xl text-slate-400">›</span>
            </button>
          </Kartu>
        );
      })}
    </div>
  );
}
