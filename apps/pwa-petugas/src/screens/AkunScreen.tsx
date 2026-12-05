import { useState } from 'react';
import { api } from '@/lib/api';
import { deviceId, hapusToken, useVersiData, dataLokal } from '@/lib/store';
import type { ProfilPengguna } from '@/lib/types';
import { DialogKonfirmasi, Kartu, Tombol } from '@/components/ui';

/** Layar akun: profil petugas, ganti kata sandi, dan keluar. */
export function AkunScreen({
  profil,
  onGantiPassword,
  onKeluar,
}: {
  profil: ProfilPengguna;
  onGantiPassword: () => void;
  onKeluar: () => void;
}) {
  useVersiData();
  const [konfirmasiKeluar, setKonfirmasiKeluar] = useState(false);
  const tertunda = dataLokal.outbox.filter((e) => e.statusSync === 'tertunda').length;

  async function keluar() {
    try {
      await api.logout();
    } catch {
      // Offline atau token sudah tidak berlaku: tetap keluar di perangkat ini.
      // Outbox tidak dihapus — hanya akun yang sama yang dapat mengirimnya.
    }
    hapusToken();
    onKeluar();
  }

  return (
    <div className="layar-masuk space-y-4">
      <Kartu>
        <div className="flex items-center gap-3">
          <img src="/icons/icon-192.png" alt="" className="h-14 w-14 rounded-2xl" />
          <div>
            <p className="text-lg font-bold text-slate-900">{profil.nama}</p>
            <p className="text-sm text-slate-600">
              @{profil.username} · Petugas {profil.petugas?.kode_petugas ?? '-'}
            </p>
          </div>
        </div>
        <dl className="mt-4 space-y-1.5 text-sm text-slate-600">
          <div className="flex justify-between gap-4">
            <dt>ID perangkat</dt>
            <dd className="font-mono text-xs">{deviceId().slice(0, 13)}…</dd>
          </div>
          <div className="flex justify-between gap-4">
            <dt>Data menunggu terkirim</dt>
            <dd className="font-semibold">{tertunda} pencatatan</dd>
          </div>
        </dl>
      </Kartu>

      <Kartu className="space-y-3">
        <Tombol varian="biasa" onClick={onGantiPassword}>
          Ganti Kata Sandi
        </Tombol>
        <Tombol varian="bahaya" onClick={() => setKonfirmasiKeluar(true)}>
          Keluar
        </Tombol>
        {tertunda > 0 ? (
          <p className="text-sm text-amber-700">
            Catatan: masih ada {tertunda} pencatatan belum terkirim. Data itu tetap tersimpan di
            perangkat ini dan hanya dapat dikirim setelah Anda login kembali dengan akun yang sama.
          </p>
        ) : null}
      </Kartu>

      <Kartu>
        <h2 className="text-base font-bold text-slate-900">Tentang PWA Petugas</h2>
        <p className="mt-1 text-sm leading-relaxed text-slate-600">
          Aplikasi web ini dapat dipasang di layar utama iPhone &amp; Android. Berbeda dengan
          aplikasi Android, PWA tidak menerima notifikasi push di iPhone — periksa tugas dengan
          membuka aplikasi. Pencatatan tetap dapat dilakukan saat offline dan terkirim otomatis
          saat kembali online.
        </p>
      </Kartu>

      {konfirmasiKeluar ? (
        <DialogKonfirmasi
          judul="Keluar dari aplikasi?"
          isi="Anda perlu login kembali untuk bertugas. Data yang belum terkirim tetap tersimpan di perangkat ini."
          ya="Keluar"
          onYa={() => {
            setKonfirmasiKeluar(false);
            void keluar();
          }}
          onBatal={() => setKonfirmasiKeluar(false)}
        />
      ) : null}
    </div>
  );
}
