import { useEffect, useMemo, useState, type FormEvent } from 'react';
import { api, GalatJaringan, GalatServer } from '@/lib/api';
import { bunyikanSukses } from '@/lib/bunyi';
import { rupiah } from '@/lib/format';
import { hitungRekapLokal, semuaKonteks, LABEL_STATUS_TUGAS, type RekapLokal } from '@/lib/konteks';
import { dataLokal, useVersiData } from '@/lib/store';
import { sinkronSekarang } from '@/lib/sync';
import type { RekapRespons } from '@/lib/types';
import { DialogKonfirmasi, gayaInput, Kartu, Kolom, Lencana, PesanGalat, Tombol } from '@/components/ui';

/**
 * Rekap & penyerahan tugas (AP-08). Angka resmi diambil dari
 * `GET /mobile/tugas/{id}/rekap` saat online; saat offline ditampilkan
 * rekap lokal dari data pull + outbox. Penyerahan selalu online.
 */
export function RekapScreen({
  tugasId,
  onKembali,
  onSelesai,
}: {
  tugasId: string;
  onKembali: () => void;
  onSelesai: (pesan: string) => void;
}) {
  useVersiData();
  const pull = dataLokal.pull;
  const [server, setServer] = useState<RekapRespons | null>(null);
  const [gagalMuat, setGagalMuat] = useState(false);
  const [uang, setUang] = useState('');
  const [catatan, setCatatan] = useState('');
  const [galat, setGalat] = useState<string | null>(null);
  const [konfirmasi, setKonfirmasi] = useState(false);
  const [proses, setProses] = useState(false);

  const konteks = useMemo(
    () => (pull ? semuaKonteks(pull).find((k) => k.tugas?.id === tugasId) ?? null : null),
    [pull, tugasId],
  );
  const rekapLokal = useMemo(
    () => (pull ? hitungRekapLokal(pull, dataLokal.outbox, tugasId) : null),
    [pull, tugasId],
  );

  useEffect(() => {
    let hidup = true;
    api
      .rekap(tugasId)
      .then((r) => {
        if (!hidup) return;
        setServer(r);
        setUang(String(r.rekap.total_diterima));
      })
      .catch(() => {
        if (hidup) setGagalMuat(true);
      });
    return () => {
      hidup = false;
    };
  }, [tugasId]);

  // Samakan bentuk rekap server (snake_case) dengan rekap lokal untuk tampilan.
  const rekap: RekapLokal | null = server
    ? {
        jumlahRumah: server.rekap.jumlah_rumah,
        perStatus: server.rekap.per_status,
        totalTagihan: server.rekap.total_tagihan,
        totalDiterima: server.rekap.total_diterima,
        jumlahInputManual: server.rekap.jumlah_input_manual,
        jumlahKonflik: server.rekap.jumlah_konflik,
        jumlahTertunda: rekapLokal?.jumlahTertunda ?? 0,
      }
    : rekapLokal;
  const statusTugas = server?.tugas.status ?? konteks?.tugas?.status ?? '';
  const bisaSerahkan =
    (statusTugas === 'berlangsung' || statusTugas === 'ditolak') &&
    server !== null &&
    (rekapLokal?.jumlahTertunda ?? 0) === 0;

  async function lakukanSerahkan() {
    if (!server) return;
    setProses(true);
    setGalat(null);
    try {
      const jumlah = Number(uang.replace(/[^0-9]/g, ''));
      await api.serahkan(tugasId, {
        uang_diserahkan: Number.isFinite(jumlah) ? jumlah : 0,
        // Jumlah pencatatan yang ada di server (aktif + konflik), sama seperti Android (A-90).
        jumlah_pencatatan: server.rekap.jumlah_rumah + server.rekap.jumlah_konflik,
        catatan: catatan.trim() === '' ? null : catatan.trim(),
      });
      void sinkronSekarang();
      // Momen kunci (desain 2026-12-08): bunyi sukses saat serahan berhasil.
      bunyikanSukses();
      onSelesai('Tugas berhasil diserahkan ke Admin untuk diverifikasi.');
    } catch (e) {
      if (e instanceof GalatJaringan) setGalat('Penyerahan memerlukan koneksi internet.');
      else if (e instanceof GalatServer) setGalat(e.message);
      else setGalat('Penyerahan gagal. Coba lagi.');
      setProses(false);
    }
  }

  function kirim(ev: FormEvent) {
    ev.preventDefault();
    if (!bisaSerahkan) return;
    setKonfirmasi(true);
  }

  return (
    <div className="layar-masuk space-y-4">
      <button type="button" onClick={onKembali} className="min-h-[44px] text-base font-semibold text-brand-700">
        ← Kembali
      </button>

      <Kartu>
        <div className="flex flex-wrap items-center gap-2">
          <h1 className="text-xl font-bold text-slate-900">Rekap Tugas</h1>
          {statusTugas ? (
            <Lencana warna={statusTugas === 'berlangsung' ? 'teal' : statusTugas === 'ditolak' ? 'merah' : 'slate'}>
              {LABEL_STATUS_TUGAS[statusTugas] ?? statusTugas}
            </Lencana>
          ) : null}
          {!server ? <Lencana warna="kuning">Data lokal (offline)</Lencana> : null}
        </div>

        {server?.verifikasi_terakhir ? (
          <p className="mt-2 rounded-lg bg-slate-50 px-3 py-2 text-sm text-slate-700 ring-1 ring-slate-200">
            Verifikasi terakhir: <strong>{server.verifikasi_terakhir.keputusan}</strong>
            {server.verifikasi_terakhir.catatan ? ` — ${server.verifikasi_terakhir.catatan}` : ''}
          </p>
        ) : null}
        {gagalMuat && !server ? (
          <p className="mt-2 text-sm text-amber-700">
            Rekap resmi server belum dapat dimuat (offline). Angka di bawah dari data perangkat.
          </p>
        ) : null}

        {rekap ? (
          <dl className="mt-3 space-y-2 text-base">
            <div className="flex justify-between">
              <dt className="text-slate-600">Rumah tercatat</dt>
              <dd className="angka font-bold">{rekap.jumlahRumah} rumah</dd>
            </div>
            <div className="flex justify-between">
              <dt className="text-slate-600">Terkumpul</dt>
              <dd className="angka">{rekap.perStatus['terkumpul'] ?? 0}</dd>
            </div>
            <div className="flex justify-between">
              <dt className="text-slate-600">Sebagian</dt>
              <dd className="angka">{rekap.perStatus['sebagian'] ?? 0}</dd>
            </div>
            <div className="flex justify-between">
              <dt className="text-slate-600">Belum bayar</dt>
              <dd className="angka">{rekap.perStatus['belum_bayar'] ?? 0}</dd>
            </div>
            <div className="flex justify-between">
              <dt className="text-slate-600">Tidak ada penghuni</dt>
              <dd className="angka">{rekap.perStatus['tidak_ada_penghuni'] ?? 0}</dd>
            </div>
            <div className="flex justify-between">
              <dt className="text-slate-600">Input manual</dt>
              <dd className="angka">{rekap.jumlahInputManual}</dd>
            </div>
            <div className="flex justify-between">
              <dt className="text-slate-600">Konflik</dt>
              <dd className="angka">{rekap.jumlahKonflik}</dd>
            </div>
            {rekap.jumlahTertunda > 0 ? (
              <div className="flex justify-between text-amber-700">
                <dt>Belum terkirim ke server</dt>
                <dd className="angka font-bold">{rekap.jumlahTertunda}</dd>
              </div>
            ) : null}
            <div className="flex justify-between border-t border-slate-200 pt-2">
              <dt className="font-semibold text-slate-800">Total tagihan</dt>
              <dd className="angka font-bold">{rupiah(rekap.totalTagihan)}</dd>
            </div>
            <div className="flex justify-between">
              <dt className="font-semibold text-slate-800">Total diterima</dt>
              <dd className="angka font-extrabold text-brand-700">{rupiah(rekap.totalDiterima)}</dd>
            </div>
          </dl>
        ) : (
          <p className="mt-3 text-base text-slate-600">Memuat rekap…</p>
        )}
      </Kartu>

      {statusTugas === 'berlangsung' || statusTugas === 'ditolak' ? (
        <Kartu>
          <h2 className="text-lg font-bold text-slate-900">Serahkan ke Admin</h2>
          {(rekapLokal?.jumlahTertunda ?? 0) > 0 ? (
            <p className="mt-2 rounded-lg bg-amber-50 px-3 py-2 text-sm text-amber-900 ring-1 ring-amber-200">
              Masih ada pencatatan yang belum terkirim. Sinkronkan dulu sampai semua terkirim,
              baru tugas dapat diserahkan.
            </p>
          ) : !server ? (
            <p className="mt-2 rounded-lg bg-amber-50 px-3 py-2 text-sm text-amber-900 ring-1 ring-amber-200">
              Penyerahan memerlukan koneksi internet dan rekap resmi dari server.
            </p>
          ) : null}
          <form onSubmit={kirim} className="mt-3 space-y-4">
            <PesanGalat pesan={galat} />
            <Kolom label="Uang yang diserahkan (Rp)" wajib>
              <input
                className={`${gayaInput} angka text-xl font-bold`}
                inputMode="numeric"
                value={uang}
                onChange={(e) => setUang(e.target.value.replace(/[^0-9]/g, ''))}
              />
              <span className="mt-1 block text-sm text-slate-500">
                {rupiah(Number(uang.replace(/[^0-9]/g, '')) || 0)}
              </span>
            </Kolom>
            <Kolom label="Catatan untuk Admin">
              <textarea
                className={`${gayaInput} min-h-[72px] py-3`}
                value={catatan}
                onChange={(e) => setCatatan(e.target.value)}
                maxLength={500}
                placeholder="Opsional"
              />
            </Kolom>
            <Tombol type="submit" disabled={!bisaSerahkan || proses}>
              {proses ? 'Menyerahkan…' : 'Serahkan Tugas'}
            </Tombol>
          </form>
        </Kartu>
      ) : (
        <Kartu>
          <p className="text-base text-slate-600">
            Tugas ini sudah diserahkan dan tidak dapat diubah lagi dari perangkat.
          </p>
        </Kartu>
      )}

      {konfirmasi ? (
        <DialogKonfirmasi
          judul="Serahkan tugas?"
          isi="Setelah diserahkan, pencatatan pada tugas ini terkunci dan menunggu verifikasi Admin. Lanjutkan?"
          ya="Serahkan"
          onYa={() => {
            setKonfirmasi(false);
            void lakukanSerahkan();
          }}
          onBatal={() => setKonfirmasi(false)}
        />
      ) : null}
    </div>
  );
}
