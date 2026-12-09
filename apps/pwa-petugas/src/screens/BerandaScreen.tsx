import { useCallback, useEffect, useMemo, useState } from 'react';
import { KartuSinkron } from '@/components/IndikatorSinkron';
import { api, GalatJaringan, GalatServer } from '@/lib/api';
import { hariIniWib, labelJam, labelTanggal, labelTanggalSingkat, rupiah } from '@/lib/format';
import {
  konteksRelevan,
  LABEL_STATUS_TUGAS,
  periodeBerjalan,
  ringkasanProgres,
  type KonteksTugas,
} from '@/lib/konteks';
import { bacaSesi, buatUuid, dataLokal, useVersiData } from '@/lib/store';
import { sinkronSekarang } from '@/lib/sync';
import { Kartu, Lencana, PesanGalat, Tombol } from '@/components/ui';

/**
 * Beranda petugas (AP-02) — tata letak sama dengan aplikasi Android:
 * tanggal & periode, peringatan denda, tombol besar Scan QR Rumah, kartu
 * jadwal (absensi + Rekap Regu), kartu progres periode, tombol Rekap Saya,
 * dan kartu sinkron. Data dari snapshot pull lokal.
 */
export function BerandaScreen({
  onPindai,
  onRekapSaya,
  onCaraPakai,
  onBukaRegu,
  onBukaStatusSinkron,
}: {
  onPindai: () => void;
  onRekapSaya: () => void;
  onCaraPakai: () => void;
  onBukaRegu: (tugasId: string) => void;
  onBukaStatusSinkron: () => void;
}) {
  useVersiData();
  const pull = dataLokal.pull;
  const [galat, setGalat] = useState<string | null>(null);
  const [sibukAbsen, setSibukAbsen] = useState<string | null>(null);
  const [tunggakan, setTunggakan] = useState(0);

  // Peringatan denda: ambil ringkasan rekap-saya saat online (best-effort).
  useEffect(() => {
    let hidup = true;
    api
      .rekapSaya()
      .then((r) => {
        if (hidup) setTunggakan(r.denda.total_belum_dibayar);
      })
      .catch(() => undefined);
    return () => {
      hidup = false;
    };
  }, []);

  const hariIni = hariIniWib();
  const konteks = useMemo(() => (pull ? konteksRelevan(pull, hariIni) : []), [pull, hariIni]);
  const periode = useMemo(() => (pull ? periodeBerjalan(pull, hariIni) : null), [pull, hariIni]);
  const progres = useMemo(
    () => (pull ? ringkasanProgres(pull, periode?.id ?? null) : null),
    [pull, periode],
  );
  const adaBisaMencatat = konteks.some((k) => k.bisaMencatat);

  const absen = useCallback(
    async (aksi: 'masuk' | 'pulang', jadwalId: string) => {
      setSibukAbsen(jadwalId + aksi);
      setGalat(null);
      try {
        if (aksi === 'masuk') await api.absenMasuk(buatUuid(), jadwalId);
        else await api.absenPulang(buatUuid(), jadwalId);
        await sinkronSekarang();
      } catch (e) {
        if (e instanceof GalatJaringan) setGalat('Absensi memerlukan koneksi internet. Coba lagi saat online.');
        else if (e instanceof GalatServer) setGalat(e.message);
        else setGalat('Absensi gagal. Coba lagi.');
      } finally {
        setSibukAbsen(null);
      }
    },
    [],
  );

  // Zona penempatan sendiri dari profil sesi — untuk chip "ZONA SAYA".
  const zonaSayaId = bacaSesi()?.profil.petugas?.zona?.id ?? null;

  return (
    <div className="layar-masuk space-y-4">
      <div>
        <h1 className="text-2xl font-bold text-slate-900">{labelTanggal(hariIni)}</h1>
        <p className="mt-0.5 text-base text-slate-600">
          {!pull
            ? 'Memuat data…'
            : periode == null
              ? 'Belum ada periode berjalan di perangkat. Lakukan sinkronisasi.'
              : `Periode ${periode.kode} (${labelTanggalSingkat(periode.tanggal_mulai)} – ${labelTanggalSingkat(periode.tanggal_selesai)})${periode.status === 'dibuka' ? '' : ' · DITUTUP'}`}
        </p>
      </div>

      <PesanGalat pesan={galat} />

      {tunggakan > 0 ? (
        <button
          type="button"
          onClick={onRekapSaya}
          className="flex w-full items-center gap-2.5 rounded-xl bg-red-100 px-4 py-3.5 text-left ring-1 ring-red-200 active:bg-red-200"
        >
          <span className="flex-1 text-base font-bold text-red-900">
            Tunggakan denda {rupiah(tunggakan)}
          </span>
          <span className="text-2xl text-red-900">›</span>
        </button>
      ) : null}

      <button
        type="button"
        onClick={onPindai}
        className="flex min-h-[72px] w-full items-center justify-center gap-3 rounded-xl bg-brand-600 px-5 text-[22px] font-semibold text-white shadow-sm active:bg-brand-700"
      >
        <svg
          viewBox="0 0 24 24"
          className="h-8 w-8"
          fill="none"
          stroke="currentColor"
          strokeWidth="2"
          strokeLinecap="round"
          strokeLinejoin="round"
          aria-hidden="true"
        >
          <path d="M4 8V5a1 1 0 0 1 1-1h3M16 4h3a1 1 0 0 1 1 1v3M20 16v3a1 1 0 0 1-1 1h-3M8 20H5a1 1 0 0 1-1-1v-3M4 12h16" />
        </svg>
        Scan QR Rumah
      </button>

      {!adaBisaMencatat && konteks.length > 0 ? (
        <p className="rounded-xl bg-amber-50 px-4 py-3 text-base text-amber-900 ring-1 ring-amber-200">
          {konteks[0].alasanTidakBisaMencatat ??
            'Lakukan absen masuk terlebih dahulu agar dapat mencatat jimpitan.'}
        </p>
      ) : null}

      <section aria-label="Jadwal tugas">
        <h2 className="mb-2 text-lg font-bold text-slate-900">Jadwal tugas</h2>
        {konteks.length === 0 ? (
          <p className="rounded-xl bg-slate-50 px-4 py-3 text-base text-slate-700 ring-1 ring-slate-200">
            Tidak ada jadwal tugas hari ini.
          </p>
        ) : (
          <div className="space-y-3">
            {konteks.map((k) => (
              <KartuJadwal
                key={k.jadwal.id}
                konteks={k}
                hariIni={hariIni}
                sibuk={sibukAbsen}
                onAbsen={(aksi) => void absen(aksi, k.jadwal.id)}
                onBukaRegu={onBukaRegu}
              />
            ))}
          </div>
        )}
      </section>

      {progres ? (
        <Kartu>
          <h2 className="text-base font-bold text-slate-900">Progres malam ini</h2>
          {progres.perZona.length === 0 ? (
            <p className="mt-2 text-base text-slate-600">
              Data zona belum tersedia. Lakukan sinkronisasi untuk melihat progres per zona.
            </p>
          ) : (
            <div className="mt-3 space-y-3">
              {progres.perZona.map((z) => {
                const rasioZona = z.total > 0 ? z.tercatat / z.total : 0;
                return (
                  <div key={z.zona_id}>
                    <div className="flex flex-wrap items-center gap-2">
                      <p className="flex-1 text-base font-semibold text-slate-800">{z.nama}</p>
                      {z.zona_id === zonaSayaId ? <Lencana warna="teal">ZONA SAYA</Lencana> : null}
                      <p className="text-sm text-slate-600">
                        {z.tercatat} dari {z.total} rumah
                      </p>
                    </div>
                    <div
                      className="mt-1.5 h-2.5 overflow-hidden rounded-full bg-slate-200"
                      role="progressbar"
                      aria-valuenow={Math.round(rasioZona * 100)}
                      aria-valuemin={0}
                      aria-valuemax={100}
                      aria-label={`Progres ${z.nama}`}
                    >
                      <div
                        className="h-full rounded-full bg-brand-600"
                        style={{ width: `${rasioZona * 100}%` }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          )}
          <p className="mt-3 text-base text-slate-700">Pencatatan saya: {progres.jumlahCatatanSaya} rumah</p>
          <p className="text-xl font-bold text-slate-900">Uang diterima saya: {rupiah(progres.totalUangSaya)}</p>
        </Kartu>
      ) : null}

      <Tombol varian="biasa" onClick={onRekapSaya}>
        Rekap Saya (absensi &amp; denda)
      </Tombol>

      <Tombol varian="biasa" onClick={onCaraPakai}>
        Cara Pakai Aplikasi
      </Tombol>

      <KartuSinkron onBukaStatus={onBukaStatusSinkron} />
    </div>
  );
}

/** Kartu jadwal + status absensi + tombol absen & Rekap Regu — port `KartuJadwal` Android. */
function KartuJadwal({
  konteks: k,
  hariIni,
  sibuk,
  onAbsen,
  onBukaRegu,
}: {
  konteks: KonteksTugas;
  hariIni: string;
  sibuk: string | null;
  onAbsen: (aksi: 'masuk' | 'pulang') => void;
  onBukaRegu: (tugasId: string) => void;
}) {
  const j = k.jadwal;
  const kemarin = j.tanggal_tugas !== hariIni;
  const jam = [j.jam_mulai, j.jam_selesai].filter(Boolean).join('–');
  const sibukSaya = sibuk !== null && sibuk.startsWith(j.id);

  return (
    <Kartu>
      <div className="flex items-start gap-2">
        <p className="flex-1 text-base font-bold text-slate-900">
          {kemarin ? 'Tugas kemarin · ' : ''}
          {labelTanggal(j.tanggal_tugas)}
        </p>
        {k.tugas ? (
          <Lencana warna={k.tugas.status === 'ditolak' ? 'merah' : 'teal'}>
            {(LABEL_STATUS_TUGAS[k.tugas.status] ?? k.tugas.status).split(',')[0]}
          </Lencana>
        ) : null}
      </div>
      <p className="mt-1 text-sm text-slate-600">
        {[jam ? `Jam ${jam}` : null, `Zona: ${j.zona?.nama ?? 'semua'}`, j.catatan]
          .filter(Boolean)
          .join(' · ')}
      </p>
      <p className="mt-3 text-base font-medium text-slate-800">
        {k.sudahPulang ? '✓ ' : k.sudahMasuk ? '◐ ' : '○ '}
        {[
          k.labelStatusAbsensi,
          k.absensi?.waktu_masuk ? `Masuk ${labelJam(k.absensi.waktu_masuk)}` : null,
          k.absensi?.waktu_pulang ? `Pulang ${labelJam(k.absensi.waktu_pulang)}` : null,
        ]
          .filter(Boolean)
          .join(' · ')}
      </p>
      <div className="mt-3 space-y-2">
        {!k.sudahMasuk ? (
          <Tombol onClick={() => onAbsen('masuk')} disabled={sibukSaya}>
            {sibuk === j.id + 'masuk' ? 'Memproses…' : 'Absen masuk'}
          </Tombol>
        ) : !k.sudahPulang ? (
          <Tombol varian="biasa" onClick={() => onAbsen('pulang')} disabled={sibukSaya}>
            {sibuk === j.id + 'pulang' ? 'Memproses…' : 'Absen pulang'}
          </Tombol>
        ) : null}
        {k.tugas ? (
          <Tombol varian="biasa" onClick={() => onBukaRegu(k.tugas!.id)}>
            Rekap Regu
          </Tombol>
        ) : null}
      </div>
    </Kartu>
  );
}
