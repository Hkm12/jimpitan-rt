import { useState } from 'react';
import { api, GalatJaringan, GalatServer } from '@/lib/api';
import { bunyikanSukses } from '@/lib/bunyi';
import { labelJam, rupiah } from '@/lib/format';
import { keadaanSerahkan } from '@/lib/regu';
import type { ReguResponsData } from '@/lib/types';
import { DialogFotoRegu } from './DialogFotoRegu';
import { DialogKonfirmasi, Kartu, PesanGalat, Tombol } from './ui';

/**
 * Serahkan Regu (desain 2026-12-08) — port `BagianSerahkanRegu` Android:
 * tombol aktif hanya setelah semua rumah tercatat (dibayar atau KOSONG) dan
 * tidak ada konflik; boleh ditekan anggota mana pun. Setelah diserahkan ada
 * langkah OPSIONAL foto bersama regu (dokumentasi — bisa dilewati).
 * Penyerahan selalu online; saat offline server tidak terjangkau dan petugas
 * menerima pesan manusiawi, bukan galat mentah.
 */
export function BagianSerahkanRegu({
  data,
  tugasId,
  onBerubah,
}: {
  data: ReguResponsData;
  tugasId: string;
  /** Muat ulang ringkasan regu setelah serahan/foto berubah. */
  onBerubah: () => void;
}) {
  const [proses, setProses] = useState(false);
  const [konfirmasi, setKonfirmasi] = useState(false);
  const [galat, setGalat] = useState<string | null>(null);
  const [dialogFoto, setDialogFoto] = useState<null | 'tawaran' | 'lihat'>(null);

  const s = data.ringkasan;
  const serahan = data.serahan;
  const keadaan = keadaanSerahkan(data);

  async function lakukanSerahkan() {
    setProses(true);
    setGalat(null);
    try {
      await api.serahkanRegu(tugasId);
      bunyikanSukses();
      onBerubah();
      setDialogFoto('tawaran');
    } catch (e) {
      if (e instanceof GalatJaringan) {
        setGalat('Serahkan Regu memerlukan koneksi internet. Coba lagi saat online.');
      } else if (e instanceof GalatServer) {
        setGalat(e.message);
        // Data mungkin sudah berubah di server (mis. anggota lain menyerahkan).
        onBerubah();
      } else {
        setGalat('Serahkan Regu gagal. Coba lagi.');
      }
    } finally {
      setProses(false);
    }
  }

  const tombolFoto = (
    <div className="mt-3">
      <Tombol varian="biasa" onClick={() => setDialogFoto('lihat')} disabled={proses}>
        {serahan?.ada_foto ? 'Lihat foto regu' : 'Tambah foto regu (opsional)'}
      </Tombol>
    </div>
  );

  return (
    <Kartu>
      <h2 className="text-lg font-bold text-slate-900">Serahkan Regu</h2>
      <PesanGalat pesan={galat} />

      {keadaan === 'sudah' && serahan ? (
        <>
          <p className="mt-1 text-base text-slate-700">
            Sudah diserahkan bersama oleh {serahan.diserahkan_oleh.nama ?? 'anggota regu'}
            {serahan.dibuat_at ? ` · ${labelJam(serahan.dibuat_at)}` : ''} dengan total{' '}
            {rupiah(serahan.total_tercatat)}. Menunggu verifikasi bendahara.
          </p>
          {tombolFoto}
        </>
      ) : keadaan === 'semua_serah' ? (
        <>
          <p className="mt-1 text-base text-slate-700">
            Semua anggota sudah menyerahkan tugasnya. Menunggu verifikasi bendahara.
          </p>
          {tombolFoto}
        </>
      ) : keadaan === 'bisa' ? (
        <>
          <p className="mt-1 text-base text-slate-700">
            Semua rumah sudah tercatat. Regu siap diserahkan — boleh oleh anggota mana pun.
          </p>
          <div className="mt-3">
            <Tombol onClick={() => setKonfirmasi(true)} disabled={proses}>
              {proses ? 'Menyerahkan…' : 'Serahkan Regu'}
            </Tombol>
          </div>
        </>
      ) : (
        <p className="mt-1 text-base text-slate-700">
          {s.jumlah_konflik > 0
            ? 'Masih ada pencatatan yang konflik. Serahkan Regu menunggu keputusan Admin.'
            : `Tombol aktif setelah semua rumah tercatat (dibayar atau kosong). Sisa ${s.belum_ditarik} rumah lagi.`}
        </p>
      )}

      {konfirmasi ? (
        <DialogKonfirmasi
          judul="Serahkan regu sekarang?"
          isi={
            `Semua rumah sudah tercatat. Menekan tombol ini menyerahkan tugas SELURUH anggota regu sekaligus ` +
            `(${s.anggota_total} petugas, total ${rupiah(s.total_diterima)}). Uang diserahkan bersama saat kumpul ` +
            `di rumah bendahara. Pastikan semua anggota sudah absen pulang.`
          }
          ya="Serahkan Regu"
          onYa={() => {
            setKonfirmasi(false);
            void lakukanSerahkan();
          }}
          onBatal={() => setKonfirmasi(false)}
        />
      ) : null}

      {dialogFoto ? (
        <DialogFotoRegu
          tugasId={tugasId}
          tawaran={dialogFoto === 'tawaran'}
          onTutup={() => setDialogFoto(null)}
          onBerubah={onBerubah}
        />
      ) : null}
    </Kartu>
  );
}
