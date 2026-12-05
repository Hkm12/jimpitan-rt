import { useEffect, useRef, useState, type FormEvent } from 'react';
import { Html5Qrcode } from 'html5-qrcode';
import { rumahDariKode, rumahDariQr } from '@/lib/konteks';
import { dataLokal, useVersiData } from '@/lib/store';
import type { RumahPull } from '@/lib/types';
import { gayaInput, Kartu, Kolom, PesanGalat, Tombol } from '@/components/ui';

const ID_PEMBACA = 'pembaca-qr-petugas';

/**
 * Pindai QR rumah lewat kamera (html5-qrcode/getUserMedia).
 * Bila kamera tidak tersedia/ditolak, petugas memakai input kode rumah manual —
 * pencatatan dari jalur ini berstatus input manual (catatan wajib), sama seperti
 * memilih rumah dari daftar.
 */
export function ScanScreen({
  onCatat,
  onKembali,
}: {
  onCatat: (rumah: RumahPull, metode: 'scan_qr' | 'manual', isiQr: string | null) => void;
  onKembali?: () => void;
}) {
  useVersiData();
  const [galat, setGalat] = useState<string | null>(null);
  const [kameraSiap, setKameraSiap] = useState(false);
  const [kameraGagal, setKameraGagal] = useState(false);
  const [kode, setKode] = useState('');
  const pemindaiRef = useRef<Html5Qrcode | null>(null);
  const selesaiRef = useRef(false);

  useEffect(() => {
    const pemindai = new Html5Qrcode(ID_PEMBACA, { verbose: false });
    pemindaiRef.current = pemindai;
    let dibatalkan = false;

    pemindai
      .start(
        { facingMode: 'environment' },
        { fps: 10, qrbox: { width: 240, height: 240 } },
        (teks) => {
          if (selesaiRef.current) return;
          const pull = dataLokal.pull;
          const rumah = pull ? rumahDariQr(pull, teks) : null;
          if (!rumah) {
            setGalat('QR tidak dikenal. Pastikan QR rumah resmi NEXTARA, atau gunakan kode rumah manual di bawah.');
            return;
          }
          selesaiRef.current = true;
          void pemindai.stop().catch(() => undefined);
          // Getar singkat sebagai umpan balik pindai (bila perangkat mendukung).
          if (typeof navigator !== 'undefined' && 'vibrate' in navigator) navigator.vibrate(80);
          onCatat(rumah, 'scan_qr', teks);
        },
        () => undefined,
      )
      .then(() => {
        if (!dibatalkan) setKameraSiap(true);
      })
      .catch(() => {
        if (!dibatalkan) setKameraGagal(true);
      });

    return () => {
      dibatalkan = true;
      if (pemindaiRef.current) {
        void pemindaiRef.current.stop().catch(() => undefined);
        pemindaiRef.current = null;
      }
    };
    // onCatat sengaja tidak menjadi dependensi: pemindai dibuat sekali per layar.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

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
    <div className="layar-masuk space-y-4">
      {onKembali ? (
        <button
          type="button"
          onClick={onKembali}
          className="min-h-[44px] text-base font-semibold text-brand-700"
        >
          ← Kembali
        </button>
      ) : null}
      <PesanGalat pesan={galat} />
      <Kartu>
        <h2 className="text-lg font-bold text-slate-900">Pindai QR Rumah</h2>
        <p className="mt-1 text-sm text-slate-600">
          Arahkan kamera ke QR pada rumah warga. Memerlukan izin kamera dari peramban.
        </p>
        <div
          id={ID_PEMBACA}
          className="mt-3 overflow-hidden rounded-xl bg-slate-900 [&_video]:w-full"
          aria-label="Jendela kamera pemindai QR"
        />
        {!kameraSiap && !kameraGagal ? (
          <p className="mt-2 text-sm text-slate-500">Menyiapkan kamera…</p>
        ) : null}
        {kameraGagal ? (
          <p className="mt-2 rounded-lg bg-amber-50 px-3 py-2 text-sm text-amber-900 ring-1 ring-amber-200">
            Kamera tidak dapat dipakai (izin ditolak atau tidak ada kamera). Gunakan input kode
            rumah manual di bawah ini.
          </p>
        ) : null}
      </Kartu>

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
    </div>
  );
}
