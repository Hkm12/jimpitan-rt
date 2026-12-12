import { useMemo, useState } from 'react';
import { labelStatus } from '@/lib/aturan';
import { labelTanggalSingkat, rupiah } from '@/lib/format';
import { tugasTerbuka } from '@/lib/konteks';
import {
  adalahItemBatalkan,
  buatEntriBatalkan,
  dataPencatatan,
  ubahJadiBatalkan,
} from '@/lib/outbox';
import { dataLokal, useVersiData } from '@/lib/store';
import { sinkronSekarang } from '@/lib/sync';
import type { EntriOutbox, PencatatanSayaPull, RumahPull } from '@/lib/types';
import { DialogKonfirmasi, Kartu, Lencana, Tombol } from '@/components/ui';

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
  /** Tombol Batalkan ditampilkan (koreksi diri sebelum tugas diserahkan). */
  bisaBatalkan: boolean;
}

/**
 * Riwayat pencatatan saya: gabungan data server (pull) + outbox lokal.
 * Termasuk "Batalkan" — koreksi diri oleh petugas sebelum tugas diserahkan
 * (desain 2026-12-08, paritas aplikasi Android): catatan yang belum pernah
 * terkirim dihapus dari perangkat; yang sudah di server dibatalkan lewat
 * item sinkronisasi `aksi: 'batalkan'`.
 */
export function RiwayatScreen({
  onUbah,
}: {
  onUbah: (rumah: RumahPull, entri: EntriOutbox) => void;
}) {
  useVersiData();
  const pull = dataLokal.pull;
  const [yangDibatalkan, setYangDibatalkan] = useState<BarisRiwayat | null>(null);

  const baris: BarisRiwayat[] = useMemo(() => {
    if (!pull) return [];
    const rumahPerId = new Map(pull.rumah.map((r) => [r.id, r]));
    const tugasPerId = new Map(pull.tugas.map((t) => [t.id, t]));
    const voidPerId = new Map(
      dataLokal.outbox.filter((e) => adalahItemBatalkan(e.item)).map((e) => [e.id, e]),
    );

    const dariServer: BarisRiwayat[] = pull.pencatatan
      .filter((p): p is PencatatanSayaPull => p.milik_saya === true)
      .map((p) => {
        const entriVoid = voidPerId.get(p.id);
        const voidTertunda = entriVoid && entriVoid.statusSync === 'tertunda';
        const voidGagal = entriVoid && entriVoid.statusSync === 'ditolak';
        const keadaanDasar =
          p.status_data === 'konflik'
            ? 'konflik'
            : p.status_data === 'dibatalkan'
              ? 'dibatalkan'
              : 'terkirim';
        return {
          id: p.id,
          rumah: rumahPerId.get(p.rumah_id) ?? null,
          nominalDiterima: p.nominal_diterima,
          status: p.status,
          metode: p.metode_input,
          waktu: p.dicatat_at_perangkat,
          keadaan: voidTertunda ? 'dibatalkan' : keadaanDasar,
          pesan: voidTertunda
            ? 'Dibatalkan oleh Anda — menunggu terkirim ke server.'
            : voidGagal
              ? (entriVoid.pesanSync ?? 'Pembatalan ditolak server.')
              : p.status_data === 'dibatalkan'
                ? p.alasan_batal
                : null,
          server: p,
          // Boleh dibatalkan selama tugas asal masih terbuka; void yang gagal
          // boleh dicoba lagi.
          bisaBatalkan:
            p.status_data !== 'dibatalkan' &&
            !voidTertunda &&
            tugasTerbuka(tugasPerId.get(p.tugas_id ?? '')?.status),
        };
      });
    const idServer = new Set(dariServer.map((b) => b.id));
    const dariOutbox: BarisRiwayat[] = dataLokal.outbox
      .filter((e) => !idServer.has(e.id) && !adalahItemBatalkan(e.item))
      .flatMap((e) => {
        const d = dataPencatatan(e.item);
        if (!d) return [];
        return [
          {
            id: e.id,
            rumah: rumahPerId.get(d.rumah_id) ?? null,
            nominalDiterima: d.nominal_diterima,
            status: d.status,
            metode: d.metode_input,
            waktu: d.dicatat_at_perangkat,
            keadaan: e.statusSync,
            pesan: e.pesanSync,
            entri: e,
            bisaBatalkan: true,
          },
        ];
      });
    return [...dariOutbox, ...dariServer].sort((a, b) =>
      (b.waktu ?? '').localeCompare(a.waktu ?? ''),
    );
  }, [pull]);

  async function lakukanBatalkan(b: BarisRiwayat) {
    const sekarang = new Date();
    if (b.entri) {
      const e = b.entri;
      const adaDiServer = pull?.pencatatan.some((p) => p.milik_saya === true && p.id === e.id);
      if (e.statusSync === 'tertunda' && e.percobaan === 0 && !adaDiServer) {
        // Belum pernah sampai server: cukup hapus dari perangkat (paritas Android).
        await dataLokal.simpanOutbox(dataLokal.outbox.filter((x) => x.id !== e.id));
      } else {
        const jadi = ubahJadiBatalkan(e, sekarang);
        await dataLokal.simpanOutbox(
          dataLokal.outbox.map((x) => (x.id === e.id ? jadi : x)),
        );
        void sinkronSekarang();
      }
      return;
    }
    if (b.server) {
      const p = b.server;
      const sudahAda = dataLokal.outbox.find(
        (x) => x.id === p.id && adalahItemBatalkan(x.item),
      );
      if (sudahAda) {
        // Void sebelumnya gagal: antrekan ulang.
        await dataLokal.simpanOutbox(
          dataLokal.outbox.map((x) =>
            x.id === p.id ? { ...sudahAda, statusSync: 'tertunda' as const, pesanSync: null } : x,
          ),
        );
      } else {
        await dataLokal.simpanOutbox([...dataLokal.outbox, buatEntriBatalkan(p, sekarang)]);
      }
      void sinkronSekarang();
    }
  }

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
        return (
          <Lencana warna="slate">
            {b.server && b.server.status_data === 'dibatalkan' && b.server.dibatalkan_via !== 'petugas'
              ? 'Dibatalkan Admin'
              : 'Dibatalkan sendiri'}
          </Lencana>
        );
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
          {b.pesan ? (
            <p
              className={`mt-1 text-sm ${
                b.keadaan === 'dibatalkan' && b.server?.status_data !== 'dibatalkan'
                  ? 'text-slate-600'
                  : 'text-red-700'
              }`}
            >
              {b.pesan}
            </p>
          ) : null}
          {b.entri && b.keadaan !== 'tertunda' && b.rumah ? (
            <div className="mt-3">
              <Tombol varian="biasa" onClick={() => onUbah(b.rumah!, b.entri!)}>
                Ubah &amp; Kirim Ulang
              </Tombol>
            </div>
          ) : null}
          {b.bisaBatalkan ? (
            <div className="mt-1 flex justify-end">
              <button
                type="button"
                onClick={() => setYangDibatalkan(b)}
                className="min-h-[44px] rounded-lg px-3 font-semibold text-red-700 active:bg-red-50"
              >
                Batalkan
              </button>
            </div>
          ) : null}
        </Kartu>
      ))}

      {yangDibatalkan ? (
        <DialogKonfirmasi
          judul="Batalkan pencatatan ini?"
          isi={
            `Catatan untuk rumah ${yangDibatalkan.rumah?.kode_rumah ?? '-'} (${rupiah(yangDibatalkan.nominalDiterima)}) akan dibatalkan ` +
            'dan rumah bisa dicatat ulang. Gunakan ini hanya untuk memperbaiki kesalahan catat.'
          }
          ya="Batalkan catatan"
          onYa={() => {
            const b = yangDibatalkan;
            setYangDibatalkan(null);
            void lakukanBatalkan(b);
          }}
          onBatal={() => setYangDibatalkan(null)}
        />
      ) : null}
    </div>
  );
}
