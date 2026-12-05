import { useMemo, useState } from 'react';
import { hariIniWib } from '@/lib/format';
import { konteksUntukMencatat, petaLunas, statusCatatRumah } from '@/lib/konteks';
import { dataLokal, useVersiData } from '@/lib/store';
import type { RumahPull } from '@/lib/types';
import { LencanaLunas } from '@/components/BannerLunas';
import { gayaInput, Kartu, Lencana } from '@/components/ui';

/** Daftar rumah dari data pull (tersedia offline), dengan badge lunas & status tercatat. */
export function RumahScreen({
  onCatat,
}: {
  onCatat: (rumah: RumahPull, metode: 'scan_qr' | 'manual', isiQr: string | null) => void;
}) {
  useVersiData();
  const [cari, setCari] = useState('');
  const pull = dataLokal.pull;
  const hariIni = hariIniWib();

  const daftar = useMemo(() => {
    if (!pull) return [];
    const kata = cari.trim().toLowerCase();
    return pull.rumah
      .filter((r) => !r.dihapus)
      .filter(
        (r) =>
          !kata ||
          r.kode_rumah.toLowerCase().includes(kata) ||
          (r.nama_kepala_keluarga ?? '').toLowerCase().includes(kata) ||
          (r.alamat ?? '').toLowerCase().includes(kata),
      )
      .sort((a, b) => a.kode_rumah.localeCompare(b.kode_rumah));
  }, [pull, cari]);

  if (!pull) {
    return (
      <Kartu>
        <p className="text-base text-slate-600">
          Data rumah belum tersedia. Hubungkan ke internet lalu tekan Sinkron di Beranda.
        </p>
      </Kartu>
    );
  }

  const lunas = petaLunas(pull);
  const konteks = konteksUntukMencatat(pull, hariIni);
  const periodeId = konteks?.tugas?.periode_id ?? konteks?.jadwal.periode_id ?? null;
  const zonaNama = new Map(pull.zona.map((z) => [z.id, z.nama]));

  return (
    <div className="layar-masuk space-y-3">
      <input
        className={gayaInput}
        placeholder="Cari kode rumah, nama, atau alamat…"
        value={cari}
        onChange={(e) => setCari(e.target.value)}
        aria-label="Cari rumah"
      />
      {daftar.length === 0 ? (
        <Kartu>
          <p className="text-base text-slate-600">Tidak ada rumah yang cocok dengan pencarian.</p>
        </Kartu>
      ) : (
        daftar.map((r) => {
          const status = periodeId ? statusCatatRumah(pull, dataLokal.outbox, periodeId, r.id) : null;
          return (
            <button
              key={r.id}
              type="button"
              onClick={() => onCatat(r, 'manual', null)}
              className="block w-full rounded-2xl bg-white p-4 text-left shadow-sm ring-1 ring-slate-200 active:bg-brand-50"
            >
              <div className="flex flex-wrap items-center gap-2">
                <span className="text-lg font-extrabold text-slate-900">{r.kode_rumah}</span>
                <LencanaLunas status={lunas.get(r.id)} />
                {status?.sayaOutbox ? (
                  <Lencana warna={status.sayaOutbox.statusSync === 'tertunda' ? 'kuning' : 'merah'}>
                    {status.sayaOutbox.statusSync === 'tertunda'
                      ? 'Tercatat · menunggu terkirim'
                      : status.sayaOutbox.statusSync === 'konflik'
                        ? 'Konflik'
                        : 'Ditolak'}
                  </Lencana>
                ) : status?.sayaServer ? (
                  <Lencana warna={status.sayaServer.status_data === 'konflik' ? 'merah' : 'hijau'}>
                    {status.sayaServer.status_data === 'konflik' ? 'Konflik' : 'Sudah dicatat'}
                  </Lencana>
                ) : status?.lain ? (
                  <Lencana warna="biru">
                    Sudah ditarik {status.lain.petugas_nama ?? 'petugas lain'}
                  </Lencana>
                ) : null}
              </div>
              <p className="mt-1 text-sm text-slate-600">
                {[r.nama_kepala_keluarga, r.alamat, r.nomor_rumah ? `No. ${r.nomor_rumah}` : null]
                  .filter(Boolean)
                  .join(' · ') || '—'}
                {r.zona_id && zonaNama.get(r.zona_id) ? ` · ${zonaNama.get(r.zona_id)}` : ''}
              </p>
            </button>
          );
        })
      )}
    </div>
  );
}
