import { useState, type FormEvent } from 'react';
import { rumahDariKode } from '@/lib/konteks';
import { dataLokal, useVersiData } from '@/lib/store';
import type { RumahPull } from '@/lib/types';
import { gayaInput, Kartu, Kolom, PesanGalat, Tombol } from './ui';

/**
 * Form input kode rumah manual — jalur pencatatan tanpa kamera.
 * Sengaja berada di bundle utama (bukan di chunk layar pindai) agar tetap
 * dapat dipakai sebagai cadangan error boundary bila modul pemindai gagal
 * dimuat: petugas tidak pernah berhadapan dengan layar kosong.
 * Pencatatan dari jalur ini berstatus input manual (catatan wajib di form).
 */
export function FormKodeManual({
  onCatat,
}: {
  onCatat: (rumah: RumahPull, metode: 'scan_qr' | 'manual', isiQr: string | null) => void;
}) {
  useVersiData();
  const [galat, setGalat] = useState<string | null>(null);
  const [kode, setKode] = useState('');

  function kirimKode(ev: FormEvent) {
    ev.preventDefault();
    const pull = dataLokal.pull;
    const rumah = pull ? rumahDariKode(pull, kode) : null;
    if (!rumah) {
      setGalat(`Kode rumah "${kode.trim()}" tidak ditemukan. Periksa kembali kode pada stiker rumah.`);
      return;
    }
    onCatat(rumah, 'manual', null);
  }

  return (
    <>
      <PesanGalat pesan={galat} />
      <Kartu>
        <h2 className="text-lg font-bold text-slate-900">Input Kode Rumah Manual</h2>
        <p className="mt-1 text-sm text-slate-600">
          Tanpa scan QR, pencatatan dianggap input manual dan catatan wajib diisi.
        </p>
        <form onSubmit={kirimKode} className="mt-3 space-y-3">
          <Kolom label="Kode rumah" wajib>
            <input
              className={gayaInput}
              value={kode}
              onChange={(e) => setKode(e.target.value)}
              placeholder="Contoh: A1"
              autoCapitalize="characters"
            />
          </Kolom>
          <Tombol type="submit">Lanjut ke Form Pencatatan</Tombol>
        </form>
      </Kartu>
    </>
  );
}
