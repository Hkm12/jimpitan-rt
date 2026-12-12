import { useCallback, useEffect, useMemo, useState } from 'react';
import { api, GalatJaringan, GalatServer } from '@/lib/api';
import { labelJam, labelTanggal, rupiah } from '@/lib/format';
import { LABEL_STATUS_REGU, anggotaTerurut, keteranganRumahDitarik, rumahBelumDitarik, rumahOleh } from '@/lib/regu';
import { LABEL_STATUS_TUGAS, hitungRekapLokal } from '@/lib/konteks';
import { dataLokal, useVersiData } from '@/lib/store';
import type { ReguResponsData } from '@/lib/types';
import { BagianSerahkanRegu } from '@/components/BagianSerahkanRegu';
import { Kartu, Lencana, PesanGalat } from '@/components/ui';

/**
 * Rekap Regu gabungan (K-36 + desain 2026-12-08) — port `ReguScreen` Android:
 * SATU layar rekap malam ini: kepala regu (total kelompok, sisa rumah, status
 * serahan), blok per petugas (jam absen, kehadiran terhitung, rumah yang ia
 * tarik, subtotal kecilnya), rumah belum ditarik, dan bagian "Tugas saya" di
 * kaki (bekas layar Rekap Tugas tersendiri, kini dilebur).
 * Data dari `GET /mobile/tugas/{id}/regu`, disegarkan berkala ±15 detik
 * selama layar terbuka (A-108). Online saja; tanpa cache lokal.
 */
export function ReguScreen({
  tugasId,
  pantau,
  onKembali,
}: {
  /** Mode normal: id tugas milik sendiri. */
  tugasId?: string;
  /**
   * Mode pantau ketua zona (Kunci Zona Permanen): hanya-lihat Rekap Regu
   * zonanya pada malam tertentu — tanpa Serahkan, foto, dan bagian pribadi.
   */
  pantau?: { periodeId: string; tanggal: string };
  onKembali: () => void;
}) {
  const modePantau = pantau != null;
  const versiData = useVersiData();
  const [data, setData] = useState<ReguResponsData | null>(null);
  const [memuat, setMemuat] = useState(true);
  const [galat, setGalat] = useState<string | null>(null);

  const muat = useCallback(async () => {
    try {
      const d = pantau
        ? await api.pantauanReguDetail(pantau.periodeId, pantau.tanggal)
        : await api.regu(tugasId!);
      setData(d);
      setGalat(null);
    } catch (e) {
      if (e instanceof GalatServer && e.status === 404) {
        setGalat(
          modePantau
            ? 'Pantauan untuk malam ini tidak tersedia.'
            : 'Data regu untuk tugas ini tidak ditemukan.',
        );
      } else if (e instanceof GalatJaringan) {
        setGalat('Data regu memerlukan koneksi internet dan belum pernah dimuat di perangkat ini.');
      } else if (e instanceof GalatServer) {
        setGalat(`Gagal memuat data regu: ${e.message}`);
      } else {
        setGalat('Gagal memuat data regu. Coba lagi.');
      }
    } finally {
      setMemuat(false);
    }
  }, [tugasId, pantau, modePantau]);

  useEffect(() => {
    void muat();
    // Segarkan berkala seperti Android, hanya saat tab terlihat.
    const id = setInterval(() => {
      if (document.visibilityState === 'visible') void muat();
    }, 15_000);
    return () => clearInterval(id);
  }, [muat]);

  // Bagian "Tugas saya": rekap pribadi dari data lokal perangkat (pull + outbox),
  // sama seperti aplikasi Android — tetap tampil walau angka regu dari server.
  const rekapSaya = useMemo(
    () =>
      !modePantau && tugasId && dataLokal.pull
        ? hitungRekapLokal(dataLokal.pull, dataLokal.outbox, tugasId)
        : null,
    // versiData berubah setiap data lokal berubah (useVersiData) → hitung ulang.
    [tugasId, versiData, modePantau],
  );

  const belum = data ? rumahBelumDitarik(data) : [];

  // Id petugas milik penampil (dari tugas saya di respons regu) — untuk
  // menyebut "Anda" pada rumah yang ia tarik sendiri, seperti Android.
  // Mode pantau ketua zona tidak punya tugas di respons ini → selalu nama.
  const petugasSayaId = data?.tugas_saya_id
    ? (data.anggota.find((a) => a.tugas_id === data.tugas_saya_id)?.petugas.id ?? null)
    : null;

  return (
    <div className="layar-masuk space-y-4">
      <div className="flex items-center gap-2">
        <button
          type="button"
          onClick={onKembali}
          className="min-h-[44px] flex-1 text-left text-base font-semibold text-brand-700"
        >
          ← Kembali
        </button>
        <button
          type="button"
          onClick={() => void muat()}
          disabled={memuat}
          className="min-h-[44px] rounded-lg px-4 font-semibold text-brand-700 active:bg-brand-50 disabled:opacity-50"
        >
          Segarkan
        </button>
      </div>

      <PesanGalat pesan={data ? null : galat} />
      {!data && !galat ? <p className="text-base text-slate-500">Memuat data regu…</p> : null}

      {data ? (
        <>
          {modePantau ? (
            <p className="rounded-xl bg-amber-50 px-4 py-3 text-base font-semibold text-amber-900 ring-1 ring-amber-200">
              Mode pantau — hanya lihat
            </p>
          ) : null}
          <Kartu>
            <div className="flex flex-wrap items-center gap-2">
              <h1 className="text-xl font-bold text-slate-900">{data.regu.nama}</h1>
              <Lencana warna="teal">{LABEL_STATUS_REGU[data.regu.status] ?? data.regu.status}</Lencana>
            </div>
            <p className="mt-1 text-base text-slate-700">{labelTanggal(data.regu.tanggal_tugas)}</p>
            <p className="text-sm text-slate-600">
              {[
                data.regu.zona?.nama ? `Zona ${data.regu.zona.nama}` : 'Semua zona',
                data.regu.periode?.kode ? `Periode ${data.regu.periode.kode}` : null,
              ]
                .filter(Boolean)
                .join(' · ')}
            </p>
            <dl className="mt-3 space-y-1.5 text-base">
              <div className="flex justify-between">
                <dt className="text-slate-600">Rumah sudah ditarik</dt>
                <dd className="angka font-bold">
                  {data.ringkasan.sudah_ditarik} dari {data.ringkasan.jumlah_rumah}
                </dd>
              </div>
              <div className="flex justify-between">
                <dt className="text-slate-600">Belum ditarik</dt>
                <dd className="angka font-bold">{data.ringkasan.belum_ditarik}</dd>
              </div>
              <div className="flex justify-between">
                <dt className="text-slate-600">Total tagihan regu</dt>
                <dd className="angka">{rupiah(data.ringkasan.total_tagihan)}</dd>
              </div>
              <div className="flex justify-between">
                <dt className="font-semibold text-slate-800">Total diterima regu</dt>
                <dd className="angka font-extrabold text-brand-700">{rupiah(data.ringkasan.total_diterima)}</dd>
              </div>
              {data.ringkasan.jumlah_konflik > 0 ? (
                <div className="flex justify-between text-red-700">
                  <dt>Konflik</dt>
                  <dd className="angka font-bold">{data.ringkasan.jumlah_konflik}</dd>
                </div>
              ) : null}
              <div className="flex justify-between">
                <dt className="text-slate-600">Anggota</dt>
                <dd className="text-right text-sm">
                  {data.ringkasan.anggota_sudah_absen}/{data.ringkasan.anggota_total} absen ·{' '}
                  {data.ringkasan.anggota_sudah_serah} serah · {data.ringkasan.anggota_diverifikasi} terverifikasi
                </dd>
              </div>
            </dl>
            {/* Sisa rumah selalu terlihat (desain 2026-12-08) — cermin ProgresRumahRegu Android. */}
            <div className="mt-3 border-t border-slate-200 pt-3">
              <p className="text-base font-bold text-slate-900">
                {data.ringkasan.belum_ditarik > 0
                  ? `Sisa ${data.ringkasan.belum_ditarik} rumah lagi`
                  : 'Semua rumah sudah tercatat'}
              </p>
              <div
                className="mt-2 h-2.5 overflow-hidden rounded-full bg-slate-200"
                role="progressbar"
                aria-valuenow={
                  data.ringkasan.jumlah_rumah > 0
                    ? Math.round((data.ringkasan.sudah_ditarik / data.ringkasan.jumlah_rumah) * 100)
                    : 0
                }
                aria-valuemin={0}
                aria-valuemax={100}
              >
                <div
                  className="h-full rounded-full bg-brand-600"
                  style={{
                    width: `${
                      data.ringkasan.jumlah_rumah > 0
                        ? (data.ringkasan.sudah_ditarik / data.ringkasan.jumlah_rumah) * 100
                        : 0
                    }%`,
                  }}
                />
              </div>
            </div>
          </Kartu>

          {/* Mode pantau: TIDAK ada aksi sama sekali — Serahkan & foto regu
              (keduanya di dalam BagianSerahkanRegu) tidak dirender. */}
          {!modePantau && tugasId ? (
            <BagianSerahkanRegu data={data} tugasId={tugasId} onBerubah={() => void muat()} />
          ) : null}

          <section aria-label="Anggota regu">
            <h2 className="mb-2 text-lg font-bold text-slate-900">Anggota regu</h2>
            <div className="space-y-2">
              {anggotaTerurut(data).map((a) => {
                const rumahSaya = rumahOleh(data, a.petugas.id);
                return (
                  <Kartu key={a.tugas_id} className="py-3">
                    <div className="flex flex-wrap items-center gap-2">
                      <p className="flex-1 font-bold text-slate-900">
                        {a.petugas.nama}
                        <span className="ml-1.5 text-sm font-medium text-slate-500">{a.petugas.kode_petugas}</span>
                        {a.tugas_id === data.tugas_saya_id ? (
                          <span className="ml-1.5 text-sm font-semibold text-brand-700">(Anda)</span>
                        ) : null}
                        {a.petugas.ketua_zona ? (
                          <span className="ml-1.5 align-middle">
                            <Lencana warna="kuning">Ketua {a.petugas.ketua_zona}</Lencana>
                          </span>
                        ) : null}
                      </p>
                      <span className="angka font-bold text-slate-900">{rupiah(a.total_diterima)}</span>
                    </div>
                    <p className="mt-1 text-sm text-slate-600">
                      {a.jumlah_rumah} rumah
                      {a.jumlah_konflik > 0 ? ` · ${a.jumlah_konflik} konflik` : ''}
                      {a.uang_diserahkan != null ? ` · Diserahkan ${rupiah(a.uang_diserahkan)}` : ''}
                    </p>
                    {a.absensi == null ? (
                      <p className="mt-1.5">
                        <Lencana warna="slate">Belum absen</Lencana>
                      </p>
                    ) : (
                      <>
                        <p className="mt-1 text-sm text-slate-600">
                          {[
                            a.absensi.waktu_masuk ? `Masuk ${labelJam(a.absensi.waktu_masuk)}` : 'Sudah absen',
                            a.absensi.waktu_pulang ? `Pulang ${labelJam(a.absensi.waktu_pulang)}` : 'Belum pulang',
                          ].join(' · ')}
                        </p>
                        <p className="mt-1.5 flex flex-wrap gap-1.5">
                          {a.absensi.dihitung_hadir != null ? (
                            <Lencana warna={a.absensi.dihitung_hadir ? 'teal' : 'merah'}>
                              {a.absensi.dihitung_hadir ? 'Dihitung hadir' : 'Tidak terhitung hadir'}
                            </Lencana>
                          ) : null}
                          {a.absensi.konfirmasi_manual ? (
                            <Lencana warna="biru">Konfirmasi bendahara</Lencana>
                          ) : null}
                          <Lencana
                            warna={
                              a.status_tugas === 'ditolak'
                                ? 'merah'
                                : a.status_tugas === 'berlangsung'
                                  ? 'biru'
                                  : 'slate'
                            }
                          >
                            {LABEL_STATUS_TUGAS[a.status_tugas] ?? a.status_tugas}
                          </Lencana>
                        </p>
                      </>
                    )}
                    {rumahSaya.length > 0 ? (
                      <ul className="mt-2 space-y-2 border-t border-slate-100 pt-2">
                        {rumahSaya.map((r) => {
                          // Paritas BarisRumahRegu Android (2026-12-09 malam):
                          // kode + nama KK, lalu "Ditarik oleh …" dan rincian
                          // nominal · status · jam pencatatan.
                          const ket = keteranganRumahDitarik(r, petugasSayaId);
                          return (
                            <li key={r.rumah_id} className="text-sm text-slate-700">
                              <div className="flex flex-wrap items-center gap-2">
                                <span className="font-semibold text-slate-900">
                                  {r.kode_rumah}
                                  {r.nama_kepala_keluarga ? ` · ${r.nama_kepala_keluarga}` : ''}
                                </span>
                                {r.ada_konflik ? <Lencana warna="merah">Konflik</Lencana> : null}
                              </div>
                              {ket ? (
                                <>
                                  <p className="mt-0.5 font-semibold text-slate-700">
                                    Ditarik oleh {ket.penarik}
                                  </p>
                                  <p className="angka text-slate-600">{ket.rincian}</p>
                                </>
                              ) : null}
                            </li>
                          );
                        })}
                      </ul>
                    ) : a.jumlah_rumah === 0 ? (
                      <p className="mt-2 text-sm text-slate-500">Belum menarik rumah.</p>
                    ) : null}
                  </Kartu>
                );
              })}
            </div>
          </section>

          {belum.length > 0 ? (
            <section aria-label="Rumah belum ditarik">
              <h2 className="mb-2 text-lg font-bold text-slate-900">Belum ditarik ({belum.length})</h2>
              <div className="space-y-2">
                {belum.map((r) => (
                  <Kartu key={r.rumah_id} className="py-3">
                    <div className="flex flex-wrap items-center gap-2">
                      <p className="font-bold text-slate-900">{r.kode_rumah}</p>
                      <Lencana warna="slate">Belum ditarik</Lencana>
                      {r.ada_konflik ? <Lencana warna="merah">Konflik</Lencana> : null}
                    </div>
                    {[r.alamat, r.nama_kepala_keluarga].filter(Boolean).length > 0 ? (
                      <p className="mt-0.5 text-sm text-slate-600">
                        {[r.alamat, r.nama_kepala_keluarga].filter(Boolean).join(' · ')}
                      </p>
                    ) : null}
                  </Kartu>
                ))}
              </div>
            </section>
          ) : null}

          {!modePantau ? (
          <section aria-label="Tugas saya">
            <h2 className="mb-2 text-lg font-bold text-slate-900">Tugas saya</h2>
            <Kartu>
              {rekapSaya ? (
                <dl className="space-y-2 text-base">
                  <div className="flex justify-between">
                    <dt className="text-slate-600">Rumah tercatat</dt>
                    <dd className="angka font-bold">{rekapSaya.jumlahRumah} rumah</dd>
                  </div>
                  <div className="flex justify-between">
                    <dt className="text-slate-600">Terkumpul</dt>
                    <dd className="angka">{rekapSaya.perStatus['terkumpul'] ?? 0}</dd>
                  </div>
                  <div className="flex justify-between">
                    <dt className="text-slate-600">Sebagian</dt>
                    <dd className="angka">{rekapSaya.perStatus['sebagian'] ?? 0}</dd>
                  </div>
                  <div className="flex justify-between">
                    <dt className="text-slate-600">Belum bayar</dt>
                    <dd className="angka">{rekapSaya.perStatus['belum_bayar'] ?? 0}</dd>
                  </div>
                  <div className="flex justify-between">
                    <dt className="text-slate-600">Tidak ada penghuni</dt>
                    <dd className="angka">{rekapSaya.perStatus['tidak_ada_penghuni'] ?? 0}</dd>
                  </div>
                  <div className="flex justify-between">
                    <dt className="text-slate-600">Input manual</dt>
                    <dd className="angka">{rekapSaya.jumlahInputManual}</dd>
                  </div>
                  <div className="flex justify-between">
                    <dt className="text-slate-600">Konflik</dt>
                    <dd className="angka">{rekapSaya.jumlahKonflik}</dd>
                  </div>
                  {rekapSaya.jumlahTertunda > 0 ? (
                    <div className="flex justify-between text-amber-700">
                      <dt>Belum terkirim ke server</dt>
                      <dd className="angka font-bold">{rekapSaya.jumlahTertunda}</dd>
                    </div>
                  ) : null}
                  <div className="flex justify-between border-t border-slate-200 pt-2">
                    <dt className="font-semibold text-slate-800">Total tagihan</dt>
                    <dd className="angka font-bold">{rupiah(rekapSaya.totalTagihan)}</dd>
                  </div>
                  <div className="flex justify-between">
                    <dt className="font-semibold text-slate-800">Total diterima</dt>
                    <dd className="angka font-extrabold text-brand-700">{rupiah(rekapSaya.totalDiterima)}</dd>
                  </div>
                </dl>
              ) : (
                <p className="text-base text-slate-600">Data lokal belum tersedia. Lakukan sinkronisasi.</p>
              )}
              <p className="mt-3 text-sm text-slate-500">
                Blok Anda selalu di atas. Angka per petugas hanya rincian — angka resmi regu adalah total kelompok.
              </p>
            </Kartu>
          </section>
          ) : null}

          {data.setoran.length > 0 ? (
            <section aria-label="Setoran regu">
              <h2 className="mb-2 text-lg font-bold text-slate-900">Setoran regu</h2>
              <div className="space-y-2">
                {data.setoran.map((s) => (
                  <Kartu key={s.id} className="py-3">
                    <p className="font-bold text-slate-900">
                      {s.kas_nomor ? `Kas ${s.kas_nomor}` : 'Setoran'} · {rupiah(s.uang_diterima_admin)}
                    </p>
                    <p className="mt-0.5 text-sm text-slate-600">
                      {s.jumlah_tugas} tugas · tercatat {rupiah(s.total_tercatat)}
                      {s.selisih !== 0 ? ` · selisih ${rupiah(s.selisih)}` : ' · tanpa selisih'}
                    </p>
                  </Kartu>
                ))}
              </div>
            </section>
          ) : null}
        </>
      ) : null}
    </div>
  );
}
