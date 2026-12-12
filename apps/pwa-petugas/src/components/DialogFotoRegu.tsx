import { useCallback, useEffect, useRef, useState } from 'react';
import { api, GalatJaringan, GalatServer } from '@/lib/api';
import { perkecilFoto } from '@/lib/foto';
import { PesanGalat, Tombol } from './ui';

type Tampilan =
  | 'tawaran'
  | 'memuat'
  | 'ada'
  | 'kosong'
  | 'kamera'
  | 'pratinjau'
  | 'mengunggah';

/**
 * Foto dokumentasi regu (desain 2026-12-08) — port langkah foto opsional
 * `BagianSerahkanRegu` Android: ambil dari kamera langsung di peramban,
 * diperkecil di perangkat (±1600px, JPEG), lalu diunggah ke endpoint yang sama.
 * Foto hanya dokumentasi Karang Taruna — boleh dilewati, tidak pernah
 * menghalangi penyerahan.
 */
export function DialogFotoRegu({
  tugasId,
  tawaran = false,
  onTutup,
  onBerubah,
}: {
  tugasId: string;
  /** Mode tawaran tepat setelah serahkan berhasil (judul + teks penawaran Android). */
  tawaran?: boolean;
  onTutup: () => void;
  /** Dipanggil setelah foto tersimpan agar layar regu memuat ulang data. */
  onBerubah: () => void;
}) {
  const [tampilan, setTampilan] = useState<Tampilan>(tawaran ? 'tawaran' : 'memuat');
  const [galat, setGalat] = useState<string | null>(null);
  const [urlFoto, setUrlFoto] = useState<string | null>(null);
  const [blobPratinjau, setBlobPratinjau] = useState<Blob | null>(null);
  const [tersimpan, setTersimpan] = useState(false);
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const aliranRef = useRef<MediaStream | null>(null);
  const berkasRef = useRef<HTMLInputElement | null>(null);
  const asalKameraRef = useRef<Tampilan>('kosong');

  const hentikanKamera = useCallback(() => {
    aliranRef.current?.getTracks().forEach((t) => t.stop());
    aliranRef.current = null;
  }, []);

  const pasangUrl = useCallback((url: string | null) => {
    setUrlFoto((lama) => {
      if (lama) URL.revokeObjectURL(lama);
      return url;
    });
  }, []);

  // Muat foto yang sudah ada (mode lihat/ganti).
  useEffect(() => {
    if (tawaran) return;
    let hidup = true;
    api
      .ambilFotoRegu(tugasId)
      .then((blob) => {
        if (!hidup) return;
        pasangUrl(URL.createObjectURL(blob));
        setTampilan('ada');
      })
      .catch((e: unknown) => {
        if (!hidup) return;
        if (e instanceof GalatServer && e.kode === 'FOTO_TIDAK_ADA') {
          setTampilan('kosong');
        } else if (e instanceof GalatJaringan) {
          setGalat('Foto memerlukan koneksi internet. Coba lagi saat online.');
          setTampilan('kosong');
        } else {
          setGalat(e instanceof GalatServer ? e.message : 'Gagal memuat foto regu.');
          setTampilan('kosong');
        }
      });
    return () => {
      hidup = false;
    };
  }, [tugasId, tawaran, pasangUrl]);

  // Kamera hidup hanya selama tampilan kamera.
  useEffect(() => {
    if (tampilan !== 'kamera') return;
    let hidup = true;
    (async () => {
      try {
        const aliran = await navigator.mediaDevices.getUserMedia({
          video: { facingMode: 'environment' },
          audio: false,
        });
        if (!hidup) {
          aliran.getTracks().forEach((t) => t.stop());
          return;
        }
        aliranRef.current = aliran;
        if (videoRef.current) {
          videoRef.current.srcObject = aliran;
          await videoRef.current.play().catch(() => undefined);
        }
      } catch {
        if (hidup) {
          setGalat(
            'Kamera tidak dapat dipakai (izin ditolak atau tidak ada kamera). Gunakan pilihan berkas foto di bawah.',
          );
        }
      }
    })();
    return () => {
      hidup = false;
      hentikanKamera();
    };
  }, [tampilan, hentikanKamera]);

  // Bersihkan URL objek saat dialog ditutup.
  useEffect(
    () => () => {
      if (urlFoto) URL.revokeObjectURL(urlFoto);
    },
    // Hanya saat unmount; pergantian URL ditangani pasangUrl.
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [],
  );

  function mulaiKamera(dari: Tampilan) {
    asalKameraRef.current = dari;
    setGalat(null);
    setTampilan('kamera');
  }

  async function jepret() {
    const video = videoRef.current;
    if (!video || video.videoWidth === 0) return;
    const canvas = document.createElement('canvas');
    canvas.width = video.videoWidth;
    canvas.height = video.videoHeight;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    ctx.drawImage(video, 0, 0);
    const mentah = await new Promise<Blob | null>((selesai) =>
      canvas.toBlob(selesai, 'image/jpeg', 0.92),
    );
    if (!mentah) {
      setGalat('Gagal mengambil foto. Coba lagi.');
      return;
    }
    try {
      const kecil = await perkecilFoto(mentah);
      setBlobPratinjau(kecil);
      pasangUrl(URL.createObjectURL(kecil));
      setTampilan('pratinjau');
    } catch {
      setGalat('Gagal memproses foto. Coba lagi.');
    }
  }

  async function berkasDipilih(berkas: File | null) {
    if (!berkas) return;
    try {
      const kecil = await perkecilFoto(berkas);
      setBlobPratinjau(kecil);
      pasangUrl(URL.createObjectURL(kecil));
      setGalat(null);
      setTampilan('pratinjau');
    } catch {
      setGalat('Berkas itu tidak dapat dibaca sebagai foto.');
    }
  }

  async function unggah() {
    if (!blobPratinjau) return;
    setTampilan('mengunggah');
    setGalat(null);
    try {
      await api.unggahFotoRegu(tugasId, blobPratinjau);
      setTersimpan(true);
      setTampilan('ada');
      onBerubah();
    } catch (e) {
      setGalat(
        e instanceof GalatJaringan
          ? 'Foto memerlukan koneksi internet. Coba lagi saat online.'
          : e instanceof GalatServer
            ? e.message
            : 'Gagal menyimpan foto. Coba lagi.',
      );
      setTampilan('pratinjau');
    }
  }

  const judul =
    tampilan === 'tawaran'
      ? 'Regu sudah diserahkan'
      : tampilan === 'ada' && tersimpan
        ? 'Foto tersimpan'
        : 'Foto dokumentasi regu';

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-slate-900/50 p-4 sm:items-center"
      role="dialog"
      aria-modal="true"
      aria-label={judul}
      onClick={onTutup}
    >
      <div
        className="dialog-masuk max-h-[90dvh] w-full max-w-md overflow-y-auto rounded-2xl bg-white p-5 shadow-xl"
        onClick={(e) => e.stopPropagation()}
      >
        <h2 className="text-lg font-bold text-slate-900">{judul}</h2>

        <div className="mt-3 space-y-4">
          <PesanGalat pesan={galat} />

          {tampilan === 'tawaran' ? (
            <>
              <p className="text-base text-slate-700">
                Mau sekalian foto bersama regu untuk dokumentasi Karang Taruna? Boleh dilewati —
                foto hanya dokumentasi kegiatan, bukan syarat apa pun.
              </p>
              <div className="grid grid-cols-2 gap-3">
                <Tombol varian="biasa" onClick={onTutup}>
                  Lewati
                </Tombol>
                <Tombol onClick={() => mulaiKamera('tawaran')}>Ambil foto</Tombol>
              </div>
            </>
          ) : null}

          {tampilan === 'memuat' ? (
            <p className="text-base text-slate-500">Memuat foto regu…</p>
          ) : null}

          {tampilan === 'kosong' ? (
            <>
              <p className="text-base text-slate-700">Regu ini belum memiliki foto dokumentasi.</p>
              <div className="grid grid-cols-2 gap-3">
                <Tombol varian="biasa" onClick={onTutup}>
                  Tutup
                </Tombol>
                <Tombol onClick={() => mulaiKamera('kosong')}>Ambil foto</Tombol>
              </div>
            </>
          ) : null}

          {tampilan === 'ada' && urlFoto ? (
            <>
              <img
                src={urlFoto}
                alt="Foto bersama regu"
                className="w-full rounded-xl ring-1 ring-slate-200"
              />
              {tersimpan ? (
                <p className="text-base font-medium text-green-800">
                  Foto regu tersimpan sebagai dokumentasi.
                </p>
              ) : null}
              <div className="grid grid-cols-2 gap-3">
                <Tombol varian="biasa" onClick={() => mulaiKamera('ada')}>
                  Ganti foto
                </Tombol>
                <Tombol onClick={onTutup}>Tutup</Tombol>
              </div>
            </>
          ) : null}

          {tampilan === 'kamera' ? (
            <>
              <video
                ref={videoRef}
                playsInline
                muted
                className="w-full rounded-xl bg-slate-900 ring-1 ring-slate-200"
                aria-label="Jendela kamera foto regu"
              />
              <Tombol onClick={() => void jepret()}>Ambil foto</Tombol>
              <label className="block">
                <span className="block cursor-pointer rounded-xl px-4 py-2 text-center text-base font-semibold text-brand-700 active:bg-brand-50">
                  Atau pilih dari berkas kamera
                </span>
                <input
                  ref={berkasRef}
                  type="file"
                  accept="image/*"
                  capture="environment"
                  className="hidden"
                  onChange={(e) => {
                    void berkasDipilih(e.target.files?.[0] ?? null);
                    e.target.value = '';
                  }}
                />
              </label>
              <Tombol varian="hantu" onClick={() => setTampilan(asalKameraRef.current)}>
                Batal
              </Tombol>
            </>
          ) : null}

          {tampilan === 'pratinjau' && urlFoto ? (
            <>
              <img
                src={urlFoto}
                alt="Pratinjau foto regu"
                className="w-full rounded-xl ring-1 ring-slate-200"
              />
              <div className="grid grid-cols-2 gap-3">
                <Tombol varian="biasa" onClick={() => mulaiKamera(asalKameraRef.current)}>
                  Ulangi
                </Tombol>
                <Tombol onClick={() => void unggah()}>Pakai foto ini</Tombol>
              </div>
            </>
          ) : null}

          {tampilan === 'mengunggah' ? (
            <p className="text-base text-slate-500">Menyimpan foto regu…</p>
          ) : null}
        </div>
      </div>
    </div>
  );
}
