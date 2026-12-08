import { useCallback, useEffect, useMemo, useState } from 'react';
import { api, GalatJaringan, GalatServer } from '@/lib/api';
import { labelJam, labelTanggal, rupiah } from '@/lib/format';
import {
  LABEL_FILTER_RUMAH_REGU,
  LABEL_STATUS_REGU,
  saringRumahRegu,
  type FilterRumahRegu,
} from '@/lib/regu';
import { LABEL_STATUS_TUGAS } from '@/lib/konteks';
import type { ReguResponsData } from '@/lib/types';
import { BagianSerahkanRegu } from '@/components/BagianSerahkanRegu';
import { gayaInput, Kartu, Lencana, PesanGalat } from '@/components/ui';

const FILTERS: FilterRumahRegu[] = ['semua', 'belum', 'sudah'];

/**
 * Regu Saya (K-36) — port `ReguScreen` Android: anggota regu dan totalnya,
 * rumah sudah/belum ditarik beserta pencatatnya, dan total regu.
 * Data dari `GET /mobile/tugas/{id}/regu`, disegarkan berkala ±15 detik
 * selama layar terbuka (A-108). Online saja; tanpa cache lokal.
 */
export function ReguScreen({
  tugasId,
  onKembali,
}: {
  tugasId: string;
  onKembali: () => void;
}) {
  const [data, setData] = useState<ReguResponsData | null>(null);
  const [memuat, setMemuat] = useState(true);
  const [galat, setGalat] = useState<string | null>(null);
  const [filter, setFilter] = useState<FilterRumahRegu>('semua');
  const [cari, setCari] = useState('');

  const muat = useCallback(async () => {
    try {
      const d = await api.regu(tugasId);
      setData(d);
      setGalat(null);
    } catch (e) {
      if (e instanceof GalatServer && e.status === 404) {
        setGalat('Data regu untuk tugas ini tidak ditemukan.');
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
  }, [tugasId]);

  useEffect(() => {
    void muat();
    // Segarkan berkala seperti Android, hanya saat tab terlihat.
    const id = setInterval(() => {
      if (document.visibilityState === 'visible') void muat();
    }, 15_000);
    return () => clearInterval(id);
  }, [muat]);

  const rumahTersaring = useMemo(
    () => (data ? saringRumahRegu(data.rumah, filter, cari) : []),
    [data, filter, cari],
  );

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

          <BagianSerahkanRegu data={data} tugasId={tugasId} onBerubah={() => void muat()} />

          <section aria-label="Anggota regu">
            <h2 className="mb-2 text-lg font-bold text-slate-900">Anggota regu</h2>
            <div className="space-y-2">
              {data.anggota.map((a) => (
                <Kartu key={a.tugas_id} className="py-3">
                  <div className="flex flex-wrap items-center gap-2">
                    <p className="flex-1 font-bold text-slate-900">
                      {a.petugas.nama}
                      <span className="ml-1.5 text-sm font-medium text-slate-500">{a.petugas.kode_petugas}</span>
                      {a.tugas_id === data.tugas_saya_id ? (
                        <span className="ml-1.5 text-sm font-semibold text-brand-700">(Anda)</span>
                      ) : null}
                    </p>
                    <Lencana warna={a.status_tugas === 'ditolak' ? 'merah' : a.status_tugas === 'berlangsung' ? 'biru' : 'slate'}>
                      {LABEL_STATUS_TUGAS[a.status_tugas] ?? a.status_tugas}
                    </Lencana>
                  </div>
                  <p className="mt-1 text-sm text-slate-600">
                    {a.absensi == null
                      ? 'Belum absen'
                      : [
                          a.absensi.waktu_masuk ? `Masuk ${labelJam(a.absensi.waktu_masuk)}` : 'Sudah absen',
                          a.absensi.waktu_pulang ? `Pulang ${labelJam(a.absensi.waktu_pulang)}` : null,
                        ]
                          .filter(Boolean)
                          .join(' · ')}
                    {' · '}
                    {a.jumlah_rumah} rumah · {rupiah(a.total_diterima)}
                    {a.jumlah_konflik > 0 ? ` · ${a.jumlah_konflik} konflik` : ''}
                    {a.uang_diserahkan != null ? ` · Diserahkan ${rupiah(a.uang_diserahkan)}` : ''}
                  </p>
                </Kartu>
              ))}
            </div>
          </section>

          <section aria-label="Rumah regu">
            <h2 className="mb-2 text-lg font-bold text-slate-900">Rumah</h2>
            <input
              className={gayaInput}
              value={cari}
              onChange={(e) => setCari(e.target.value)}
              placeholder="Cari kode rumah, alamat, nama KK, pencatat…"
              aria-label="Cari rumah regu"
            />
            <div className="mt-2 flex gap-2" role="tablist" aria-label="Filter rumah">
              {FILTERS.map((f) => (
                <button
                  key={f}
                  type="button"
                  role="tab"
                  aria-selected={filter === f}
                  onClick={() => setFilter(f)}
                  className={`min-h-[44px] flex-1 rounded-full px-3 text-sm font-semibold ring-1 ${
                    filter === f
                      ? 'bg-brand-600 text-white ring-brand-600'
                      : 'bg-white text-slate-700 ring-slate-300'
                  }`}
                >
                  {LABEL_FILTER_RUMAH_REGU[f]}
                  {f === 'semua'
                    ? ` (${data.rumah.length})`
                    : f === 'belum'
                      ? ` (${data.ringkasan.belum_ditarik})`
                      : ` (${data.ringkasan.sudah_ditarik})`}
                </button>
              ))}
            </div>
            <div className="mt-3 space-y-2">
              {rumahTersaring.length === 0 ? (
                <p className="rounded-xl bg-slate-50 px-4 py-3 text-base text-slate-700 ring-1 ring-slate-200">
                  Tidak ada rumah yang cocok dengan filter ini.
                </p>
              ) : (
                rumahTersaring.map((r) => (
                  <Kartu key={r.rumah_id} className="py-3">
                    <div className="flex flex-wrap items-center gap-2">
                      <p className="font-bold text-slate-900">{r.kode_rumah}</p>
                      <Lencana warna={r.sudah_ditarik ? 'hijau' : 'slate'}>
                        {r.sudah_ditarik ? 'Sudah ditarik' : 'Belum ditarik'}
                      </Lencana>
                      {r.ada_konflik ? <Lencana warna="merah">Konflik</Lencana> : null}
                    </div>
                    {[r.alamat, r.nama_kepala_keluarga].filter(Boolean).length > 0 ? (
                      <p className="mt-0.5 text-sm text-slate-600">
                        {[r.alamat, r.nama_kepala_keluarga].filter(Boolean).join(' · ')}
                      </p>
                    ) : null}
                    {r.pencatatan ? (
                      <p className="mt-1 text-sm font-medium text-slate-700">
                        {r.pencatatan.status} · {rupiah(r.pencatatan.nominal_diterima)} · oleh{' '}
                        {r.pencatatan.petugas.nama}
                        {r.pencatatan.metode_input === 'manual' ? ' · input manual' : ''}
                      </p>
                    ) : null}
                  </Kartu>
                ))
              )}
            </div>
          </section>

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
