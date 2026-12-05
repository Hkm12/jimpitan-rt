import { useCallback, useEffect, useMemo, useState } from 'react';
import { api, GalatJaringan, GalatServer } from '@/lib/api';
import { hariIniWib, labelJam, labelTanggal } from '@/lib/format';
import { konteksRelevan, konteksUntukMencatat, semuaKonteks, LABEL_STATUS_TUGAS } from '@/lib/konteks';
import { buatUuid, dataLokal, useVersiData } from '@/lib/store';
import { sinkronSekarang, useStatusSinkron } from '@/lib/sync';
import type { BerandaData, ProfilPengguna } from '@/lib/types';
import { Kartu, Lencana, PesanGalat, Tombol } from '@/components/ui';

interface BarisJadwal {
  jadwalId: string;
  tanggal: string;
  jamMulai: string | null;
  jamSelesai: string | null;
  zonaNama: string | null;
  tugasId: string | null;
  waktuMasuk: string | null;
  waktuPulang: string | null;
  statusAbsensi: string | null;
}

export function BerandaScreen({
  profil,
  onPindai,
  onPilihRumah,
  onBukaRekap,
}: {
  profil: ProfilPengguna;
  onPindai: () => void;
  onPilihRumah: () => void;
  onBukaRekap: (tugasId: string) => void;
}) {
  useVersiData();
  const statusSinkron = useStatusSinkron();
  const pull = dataLokal.pull;
  const [beranda, setBeranda] = useState<BerandaData | null>(null);
  const [galat, setGalat] = useState<string | null>(null);
  const [sibukAbsen, setSibukAbsen] = useState<string | null>(null);

  const muatBeranda = useCallback(async () => {
    try {
      setBeranda(await api.beranda());
    } catch {
      // Offline: abaikan, tampilan memakai data pull lokal.
    }
  }, []);

  useEffect(() => {
    void muatBeranda();
  }, [muatBeranda, statusSinkron.terakhirAt]);

  const hariIni = hariIniWib();

  const baris: BarisJadwal[] = useMemo(() => {
    if (beranda) {
      return beranda.jadwal.map((j) => ({
        jadwalId: j.id,
        tanggal: j.tanggal_tugas,
        jamMulai: j.jam_mulai,
        jamSelesai: j.jam_selesai,
        zonaNama: j.zona?.nama ?? null,
        tugasId: j.tugas?.id ?? null,
        waktuMasuk: j.absensi?.waktu_masuk ?? null,
        waktuPulang: j.absensi?.waktu_pulang ?? null,
        statusAbsensi: j.absensi?.status ?? null,
      }));
    }
    if (!pull) return [];
    return konteksRelevan(pull, hariIni).map((k) => ({
      jadwalId: k.jadwal.id,
      tanggal: k.jadwal.tanggal_tugas,
      jamMulai: k.jadwal.jam_mulai,
      jamSelesai: k.jadwal.jam_selesai,
      zonaNama: k.jadwal.zona?.nama ?? null,
      tugasId: k.tugas?.id ?? null,
      waktuMasuk: k.absensi?.waktu_masuk ?? null,
      waktuPulang: k.absensi?.waktu_pulang ?? null,
      statusAbsensi: k.absensi?.status ?? null,
    }));
  }, [beranda, pull, hariIni]);

  const konteksCatat = pull ? konteksUntukMencatat(pull, hariIni) : null;
  const konteksRelevanList = pull ? konteksRelevan(pull, hariIni) : [];
  const alasanCatat =
    konteksRelevanList[0]?.alasanTidakBisaMencatat ??
    'Anda tidak memiliki jadwal tugas hari ini, sehingga belum dapat mencatat jimpitan.';
  const tugasku = pull ? semuaKonteks(pull).filter((k) => k.tugas) : [];
  const tertunda = dataLokal.outbox.filter((e) => e.statusSync === 'tertunda').length;

  async function absen(aksi: 'masuk' | 'pulang', jadwalId: string) {
    setSibukAbsen(jadwalId + aksi);
    setGalat(null);
    try {
      if (aksi === 'masuk') await api.absenMasuk(buatUuid(), jadwalId);
      else await api.absenPulang(buatUuid(), jadwalId);
      await sinkronSekarang();
      await muatBeranda();
    } catch (e) {
      if (e instanceof GalatJaringan) setGalat('Absensi memerlukan koneksi internet. Coba lagi saat online.');
      else if (e instanceof GalatServer) setGalat(e.message);
      else setGalat('Absensi gagal. Coba lagi.');
    } finally {
      setSibukAbsen(null);
    }
  }

  return (
    <div className="layar-masuk space-y-4">
      <Kartu className="bg-brand-700 text-white ring-brand-800">
        <div className="flex items-center gap-3">
          <img src="/icons/icon-192.png" alt="" className="h-12 w-12 rounded-xl bg-white" />
          <div className="min-w-0">
            <p className="truncate text-lg font-bold">{profil.nama}</p>
            <p className="text-sm text-brand-100">
              Petugas {profil.petugas?.kode_petugas ?? ''} · {pull?.pengaturan.rt_nama ?? 'NEXTARA'}
            </p>
          </div>
        </div>
        <div className="mt-3 flex flex-wrap items-center gap-2 text-sm">
          <Lencana warna={statusSinkron.daring ? 'hijau' : 'kuning'}>
            {statusSinkron.daring ? 'Online' : 'Offline'}
          </Lencana>
          {tertunda > 0 ? <Lencana warna="kuning">{tertunda} menunggu terkirim</Lencana> : null}
          <span className="text-brand-100">
            {statusSinkron.sedang
              ? 'Menyinkronkan…'
              : dataLokal.pullAt
                ? `Sinkron terakhir ${labelJam(dataLokal.pullAt)}`
                : 'Belum pernah sinkron'}
          </span>
          <button
            type="button"
            onClick={() => void sinkronSekarang()}
            disabled={statusSinkron.sedang}
            className="ml-auto min-h-[44px] rounded-lg bg-white/15 px-4 font-semibold text-white active:bg-white/25 disabled:opacity-50"
          >
            Sinkron
          </button>
        </div>
        {statusSinkron.pesan ? <p className="mt-2 text-sm text-brand-100">{statusSinkron.pesan}</p> : null}
      </Kartu>

      <PesanGalat pesan={galat} />

      <section aria-label="Jadwal tugas">
        <h2 className="mb-2 text-lg font-bold text-slate-900">Jadwal Tugas</h2>
        {baris.length === 0 ? (
          <Kartu>
            <p className="text-base text-slate-600">
              Tidak ada jadwal tugas untuk hari ini. Jadwal dari Admin akan muncul di sini.
            </p>
          </Kartu>
        ) : (
          <div className="space-y-3">
            {baris.map((b) => (
              <Kartu key={b.jadwalId}>
                <div className="flex flex-wrap items-center gap-2">
                  <p className="text-base font-bold text-slate-900">{labelTanggal(b.tanggal)}</p>
                  {b.zonaNama ? <Lencana warna="teal">{b.zonaNama}</Lencana> : null}
                </div>
                <p className="mt-1 text-sm text-slate-600">
                  Pukul {b.jamMulai ?? '-'} – {b.jamSelesai ?? '-'}
                </p>
                <p className="mt-1 text-sm font-medium text-slate-700">
                  {b.waktuMasuk == null
                    ? 'Belum absen masuk'
                    : b.waktuPulang == null
                      ? `Sudah masuk pukul ${labelJam(b.waktuMasuk)}`
                      : `Selesai · masuk ${labelJam(b.waktuMasuk)} · pulang ${labelJam(b.waktuPulang)}`}
                  {b.statusAbsensi === 'perlu_tinjauan' ? ' (perlu tinjauan Admin)' : ''}
                </p>
                <div className="mt-3">
                  {b.waktuMasuk == null ? (
                    <Tombol
                      onClick={() => void absen('masuk', b.jadwalId)}
                      disabled={sibukAbsen !== null}
                    >
                      {sibukAbsen === b.jadwalId + 'masuk' ? 'Memproses…' : 'Absen Masuk'}
                    </Tombol>
                  ) : b.waktuPulang == null ? (
                    <Tombol
                      varian="biasa"
                      onClick={() => void absen('pulang', b.jadwalId)}
                      disabled={sibukAbsen !== null}
                    >
                      {sibukAbsen === b.jadwalId + 'pulang' ? 'Memproses…' : 'Absen Pulang'}
                    </Tombol>
                  ) : (
                    <p className="text-sm font-semibold text-green-700">✓ Absensi selesai</p>
                  )}
                </div>
              </Kartu>
            ))}
          </div>
        )}
      </section>

      <section aria-label="Mulai mencatat">
        <h2 className="mb-2 text-lg font-bold text-slate-900">Catat Jimpitan</h2>
        {konteksCatat ? (
          <div className="grid grid-cols-1 gap-3">
            <Tombol onClick={onPindai}>📷 Pindai QR Rumah</Tombol>
            <Tombol varian="biasa" onClick={onPilihRumah}>
              Pilih dari Daftar Rumah
            </Tombol>
          </div>
        ) : (
          <Kartu>
            <p className="text-base text-slate-700">{pull ? alasanCatat : 'Memuat data… lakukan sinkronisasi.'}</p>
          </Kartu>
        )}
      </section>

      {tugasku.length > 0 ? (
        <section aria-label="Tugas saya">
          <h2 className="mb-2 text-lg font-bold text-slate-900">Tugas Saya</h2>
          <div className="space-y-3">
            {tugasku.map((k) => (
              <Kartu key={k.tugas!.id}>
                <div className="flex flex-wrap items-center gap-2">
                  <p className="font-bold text-slate-900">{labelTanggal(k.jadwal.tanggal_tugas)}</p>
                  <Lencana warna={k.tugas!.status === 'berlangsung' ? 'teal' : k.tugas!.status === 'ditolak' ? 'merah' : 'slate'}>
                    {LABEL_STATUS_TUGAS[k.tugas!.status] ?? k.tugas!.status}
                  </Lencana>
                </div>
                {k.tugas!.keputusan_verifikasi === 'ditolak' && k.tugas!.catatan_verifikasi ? (
                  <p className="mt-1 text-sm text-red-700">
                    Ditolak Admin: {k.tugas!.catatan_verifikasi}
                  </p>
                ) : null}
                <div className="mt-3">
                  <Tombol varian="biasa" onClick={() => onBukaRekap(k.tugas!.id)}>
                    Rekap &amp; Serahkan
                  </Tombol>
                </div>
              </Kartu>
            ))}
          </div>
        </section>
      ) : null}
    </div>
  );
}
