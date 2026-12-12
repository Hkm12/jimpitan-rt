import { useEffect, useRef, useState } from 'react';
import { rumahDariQr } from '@/lib/konteks';
import { PengamanPemindai } from '@/lib/pemindai';
import { dataLokal, useVersiData } from '@/lib/store';
import type { RumahPull } from '@/lib/types';
import { Kartu, PesanGalat } from '@/components/ui';
import { FormKodeManual } from '@/components/FormKodeManual';

const ID_PEMBACA = 'pembaca-qr-petugas';

type KelasHtml5Qrcode = (typeof import('html5-qrcode'))['Html5Qrcode'];
type PemindaiQr = InstanceType<KelasHtml5Qrcode>;

/**
 * Pindai QR rumah lewat kamera (html5-qrcode/getUserMedia).
 * Bila kamera tidak tersedia/ditolak, petugas memakai input kode rumah manual —
 * pencatatan dari jalur ini berstatus input manual (catatan wajib), sama seperti
 * memilih rumah dari daftar.
 *
 * Ketahanan (insiden layar putih 2026-12-09):
 * - html5-qrcode dimuat dinamis di dalam effect dan semua inisialisasinya
 *   dibungkus try/catch: kegagalan memuat/memulai library hanya mematikan
 *   kamera (status kameraGagal), tidak pernah layar.
 * - stop() milik library MELEMPAR secara sinkron bila dipanggil saat tidak
 *   memindai / transisi berjalan. Semua penghentian kamera wajib lewat
 *   PengamanPemindai (satu pintu, tidak pernah melempar) — termasuk dari
 *   cleanup effect di bawah.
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
  // Senter (aturan Ilham 2026-12-08): hanya ditampilkan bila peramban/perangkat
  // benar-benar membuka kemampuan torch pada trek kamera (umumnya Chrome
  // Android); di iOS Safari tombolnya disembunyikan dengan anggun. Bawaan mati.
  const [senterAda, setSenterAda] = useState(false);
  const [senterNyala, setSenterNyala] = useState(false);
  const pemindaiRef = useRef<PemindaiQr | null>(null);
  const pengamanRef = useRef<PengamanPemindai | null>(null);
  const selesaiRef = useRef(false);

  useEffect(() => {
    let dibatalkan = false;

    void (async () => {
      let Html5Qrcode: KelasHtml5Qrcode;
      try {
        ({ Html5Qrcode } = await import('html5-qrcode'));
      } catch {
        if (!dibatalkan) setKameraGagal(true);
        return;
      }
      if (dibatalkan) return;

      let pemindai: PemindaiQr;
      try {
        pemindai = new Html5Qrcode(ID_PEMBACA, { verbose: false });
      } catch {
        if (!dibatalkan) setKameraGagal(true);
        return;
      }
      pemindaiRef.current = pemindai;
      const pengaman = new PengamanPemindai(pemindai);
      pengamanRef.current = pengaman;

      try {
        await pemindai.start(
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
            // Hentikan kamera lewat pengaman — stop() library dapat melempar
            // sinkron dan tidak boleh mengganggu navigasi ke form. Cleanup
            // effect memakai pengaman yang sama: penghentian hanya sekali.
            void pengamanRef.current?.hentikan();
            // Getar singkat sebagai umpan balik pindai (bila perangkat mendukung).
            if (typeof navigator !== 'undefined' && 'vibrate' in navigator) navigator.vibrate(80);
            onCatat(rumah, 'scan_qr', teks);
          },
          () => undefined,
        );
      } catch {
        if (!dibatalkan) setKameraGagal(true);
        return;
      }
      if (dibatalkan) {
        // Layar ditutup selagi start() masih berjalan: matikan kamera yang
        // baru menyala lewat pengaman agar tidak tertinggal menyala.
        void pengaman.hentikan();
        return;
      }
      setKameraSiap(true);
      try {
        const kemampuan = pemindai.getRunningTrackCapabilities() as MediaTrackCapabilities & {
          torch?: boolean;
        };
        if (kemampuan?.torch) setSenterAda(true);
      } catch {
        // Trek belum siap / tidak didukung: tombol senter tetap disembunyikan.
      }
    })();

    return () => {
      dibatalkan = true;
      // JANGAN memanggil stop() library langsung di sini: ia melempar sinkron
      // bila pemindai tidak sedang memindai, dan lemparan di cleanup effect
      // pernah mengosongkan seluruh aplikasi. PengamanPemindai tidak melempar.
      void pengamanRef.current?.hentikan();
      pengamanRef.current = null;
      pemindaiRef.current = null;
    };
    // onCatat sengaja tidak menjadi dependensi: pemindai dibuat sekali per layar.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  async function alihkanSenter() {
    const pemindai = pemindaiRef.current;
    if (!pemindai) return;
    const target = !senterNyala;
    try {
      await pemindai.applyVideoConstraints({
        advanced: [{ torch: target } as MediaTrackConstraintSet],
      });
      setSenterNyala(target);
    } catch {
      setGalat('Senter tidak dapat dinyalakan pada kamera ini.');
    }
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
        {kameraSiap && senterAda ? (
          <button
            type="button"
            onClick={() => void alihkanSenter()}
            aria-pressed={senterNyala}
            className={`mt-3 min-h-[48px] w-full rounded-xl px-4 text-base font-semibold ring-1 ${
              senterNyala
                ? 'bg-amber-400 text-slate-900 ring-amber-500'
                : 'bg-white text-slate-800 ring-slate-300 active:bg-slate-100'
            }`}
          >
            Senter: {senterNyala ? 'Nyala' : 'Mati'}
          </button>
        ) : null}
        {kameraGagal ? (
          <p className="mt-2 rounded-lg bg-amber-50 px-3 py-2 text-sm text-amber-900 ring-1 ring-amber-200">
            Kamera tidak dapat dipakai (izin ditolak atau tidak ada kamera). Gunakan input kode
            rumah manual di bawah ini.
          </p>
        ) : null}
      </Kartu>

      <FormKodeManual onCatat={onCatat} />
    </div>
  );
}
