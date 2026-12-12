import { useEffect, useState } from 'react';
import { api } from '@/lib/api';
import { labelTanggal } from '@/lib/format';
import { LABEL_STATUS_TUGAS, semuaKonteks } from '@/lib/konteks';
import { bacaSesi, dataLokal, useVersiData } from '@/lib/store';
import type { PantauanReguResponsData } from '@/lib/types';
import { Kartu, Lencana } from '@/components/ui';

/**
 * Tab Rekap — port `RekapTugasScreen` Android (AP-08): daftar tugas sendiri
 * dari data pull beserta statusnya; mengetuk satu tugas membuka REKAP
 * GABUNGAN malam itu (layar tumpuk `ReguScreen` — rekap regu + bagian
 * "Tugas saya"). Layar Rekap Tugas pribadi tersendiri sudah dilebur (2026-12-08).
 * Ketua zona mendapat seksi tambahan "Pantauan Zona" (Kunci Zona Permanen)
 * di atas daftar tugasnya.
 */
export function RekapTabScreen({
  onBukaRekap,
  onBukaPantau,
}: {
  onBukaRekap: (tugasId: string) => void;
  onBukaPantau: (periodeId: string, tanggal: string) => void;
}) {
  useVersiData();
  const pull = dataLokal.pull;
  const daftar = pull ? semuaKonteks(pull).filter((k) => k.tugas) : [];
  const ketuaZona = bacaSesi()?.profil.petugas?.ketua_zona ?? null;

  return (
    <div className="layar-masuk space-y-4">
      {ketuaZona ? (
        <SeksiPantauanKetua namaZona={ketuaZona.nama} onBukaPantau={onBukaPantau} />
      ) : null}

      {!pull ? (
        <p className="rounded-xl bg-slate-50 px-4 py-3 text-base text-slate-700 ring-1 ring-slate-200">
          Memuat data… lakukan sinkronisasi.
        </p>
      ) : daftar.length === 0 ? (
        <p className="rounded-xl bg-slate-50 px-4 py-3 text-base text-slate-700 ring-1 ring-slate-200">
          Belum ada tugas di perangkat. Lakukan sinkronisasi.
        </p>
      ) : (
        <div className="space-y-2">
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
      )}
    </div>
  );
}

/**
 * Seksi pantauan ketua zona: daftar malam dari `GET /mobile/pantauan-regu`,
 * dimuat saat tab dibuka. Galat apa pun (termasuk 404 — bukan ketua menurut
 * server) menyembunyikan seksi ini diam-diam; seksi ini murni tambahan.
 */
function SeksiPantauanKetua({
  namaZona,
  onBukaPantau,
}: {
  namaZona: string;
  onBukaPantau: (periodeId: string, tanggal: string) => void;
}) {
  const [data, setData] = useState<PantauanReguResponsData | null>(null);
  const [sembunyi, setSembunyi] = useState(false);

  useEffect(() => {
    let hidup = true;
    api
      .pantauanRegu()
      .then((d) => {
        if (hidup) setData(d);
      })
      .catch(() => {
        if (hidup) setSembunyi(true);
      });
    return () => {
      hidup = false;
    };
  }, []);

  if (sembunyi) return null;
  if (!data) {
    return (
      <section aria-label="Pantauan zona">
        <h2 className="mb-2 text-lg font-bold text-slate-900">Pantauan Zona {namaZona}</h2>
        <p className="text-base text-slate-500">Memuat daftar malam…</p>
      </section>
    );
  }

  return (
    <section aria-label="Pantauan zona">
      <h2 className="mb-2 text-lg font-bold text-slate-900">Pantauan Zona {data.zona.nama}</h2>
      {data.malam.length === 0 ? (
        <p className="rounded-xl bg-slate-50 px-4 py-3 text-base text-slate-700 ring-1 ring-slate-200">
          Belum ada malam tugas di zona ini.
        </p>
      ) : (
        <div className="space-y-2">
          {data.malam.map((m) => (
            <Kartu key={`${m.periode_id}-${m.tanggal}`} className="p-0">
              <button
                type="button"
                onClick={() => onBukaPantau(m.periode_id, m.tanggal)}
                className="flex w-full items-center gap-2 px-4 py-3 text-left active:bg-slate-50"
              >
                <span className="min-w-0 flex-1">
                  <span className="block text-base font-bold text-slate-900">
                    {labelTanggal(m.tanggal)}
                  </span>
                  <span className="mt-0.5 block text-sm text-slate-600">
                    Periode {m.periode_kode} · hanya lihat
                  </span>
                </span>
                <span className="text-3xl text-slate-400">›</span>
              </button>
            </Kartu>
          ))}
        </div>
      )}
    </section>
  );
}
