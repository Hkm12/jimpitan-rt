import { useMemo } from 'react';
import { labelStatus } from '@/lib/aturan';
import { labelTanggalSingkat, rupiah } from '@/lib/format';
import { dataLokal, useVersiData } from '@/lib/store';
import type { EntriOutbox, PencatatanSayaPull, RumahPull } from '@/lib/types';
import { Kartu, Lencana, Tombol } from '@/components/ui';

interface BarisRiwayat {
  id: string;
  rumah: RumahPull | null;
  nominalDiterima: number;
  status: string;
  metode: string;
  waktu: string | null;
  /** terkirim (di server) | tertunda | konflik | ditolak | dibatalkan */
  keadaan: 'terkirim' | 'tertunda' | 'konflik' | 'ditolak' | 'dibatalkan';
  pesan: string | null;
  server?: PencatatanSayaPull;
  entri?: EntriOutbox;
}

/** Riwayat pencatatan saya: gabungan data server (pull) + outbox lokal. */
export function RiwayatScreen({
  onUbah,
}: {
  onUbah: (rumah: RumahPull, entri: EntriOutbox) => void;
}) {
  useVersiData();
  const pull = dataLokal.pull;

  const baris: BarisRiwayat[] = useMemo(() => {
    if (!pull) return [];
    const rumahPerId = new Map(pull.rumah.map((r) => [r.id, r]));
    const dariServer: BarisRiwayat[] = pull.pencatatan
      .filter((p): p is PencatatanSayaPull => p.milik_saya === true)
      .map((p) => ({
        id: p.id,
        rumah: rumahPerId.get(p.rumah_id) ?? null,
        nominalDiterima: p.nominal_diterima,
        status: p.status,
        metode: p.metode_input,
        waktu: p.dicatat_at_perangkat,
        keadaan:
          p.status_data === 'konflik'
            ? 'konflik'
            : p.status_data === 'dibatalkan'
              ? 'dibatalkan'
              : 'terkirim',
        pesan: p.status_data === 'dibatalkan' ? p.alasan_batal : null,
        server: p,
      }));
    const idServer = new Set(dariServer.map((b) => b.id));
    const dariOutbox: BarisRiwayat[] = dataLokal.outbox
      .filter((e) => !idServer.has(e.id))
      .map((e) => ({
        id: e.id,
        rumah: rumahPerId.get(e.item.data.rumah_id) ?? null,
        nominalDiterima: e.item.data.nominal_diterima,
        status: e.item.data.status,
        metode: e.item.data.metode_input,
        waktu: e.item.data.dicatat_at_perangkat,
        keadaan: e.statusSync,
        pesan: e.pesanSync,
        entri: e,
      }));
    return [...dariOutbox, ...dariServer].sort((a, b) =>
      (b.waktu ?? '').localeCompare(a.waktu ?? ''),
    );
  }, [pull]);

  if (!pull) {
    return (
      <Kartu>
        <p className="text-base text-slate-600">
          Riwayat belum tersedia. Lakukan sinkronisasi terlebih dahulu di Beranda.
        </p>
      </Kartu>
    );
  }

  if (baris.length === 0) {
    return (
      <Kartu>
        <p className="text-base text-slate-600">Belum ada pencatatan pada periode-periode terakhir.</p>
      </Kartu>
    );
  }

  const lencana = (b: BarisRiwayat) => {
    switch (b.keadaan) {
      case 'terkirim':
        return <Lencana warna="hijau">✓ Terkirim</Lencana>;
      case 'tertunda':
        return <Lencana warna="kuning">Menunggu terkirim</Lencana>;
      case 'konflik':
        return <Lencana warna="merah">Konflik</Lencana>;
      case 'ditolak':
        return <Lencana warna="merah">Ditolak</Lencana>;
      case 'dibatalkan':
        return <Lencana warna="slate">Dibatalkan Admin</Lencana>;
    }
  };

  return (
    <div className="layar-masuk space-y-3">
      {baris.map((b) => (
        <Kartu key={b.id}>
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-lg font-extrabold text-slate-900">
              {b.rumah?.kode_rumah ?? 'Rumah'}
            </span>
            {lencana(b)}
          </div>
          <p className="mt-1 text-sm text-slate-600">
            {labelStatus(b.status)} · <span className="angka font-semibold">{rupiah(b.nominalDiterima)}</span>
            {' · '}
            {b.metode === 'scan_qr' ? 'Scan QR' : 'Manual'} · {labelTanggalSingkat(b.waktu)}
          </p>
          {b.pesan ? <p className="mt-1 text-sm text-red-700">{b.pesan}</p> : null}
          {b.entri && b.keadaan !== 'tertunda' && b.rumah ? (
            <div className="mt-3">
              <Tombol varian="biasa" onClick={() => onUbah(b.rumah!, b.entri!)}>
                Ubah &amp; Kirim Ulang
              </Tombol>
            </div>
          ) : null}
        </Kartu>
      ))}
    </div>
  );
}
