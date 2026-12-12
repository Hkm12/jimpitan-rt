import { useCallback, useEffect, useState } from 'react';
import { api, GalatJaringan, GalatServer } from '@/lib/api';
import { labelJam, labelTanggal, labelTanggalSingkat, rupiah } from '@/lib/format';
import { labelStatusDenda, labelStatusKehadiran } from '@/lib/rekapSaya';
import type { DendaItemData, RekapSayaData } from '@/lib/types';
import { Kartu, Lencana, PesanGalat, Tombol } from '@/components/ui';

/**
 * Rekap Saya (K-39) — port `RekapSayaScreen` Android: tunggakan denda,
 * ringkasan kehadiran, daftar denda (`GET /mobile/denda`), dan riwayat
 * jadwal (`GET /mobile/rekap-saya`). Online-first; tanpa cache lokal.
 */
export function RekapSayaScreen({ onKembali }: { onKembali: () => void }) {
  const [rekap, setRekap] = useState<RekapSayaData | null>(null);
  const [denda, setDenda] = useState<DendaItemData[] | null>(null);
  const [memuat, setMemuat] = useState(true);
  const [galat, setGalat] = useState<string | null>(null);

  const muat = useCallback(async () => {
    setMemuat(true);
    try {
      const [r, d] = await Promise.all([api.rekapSaya(), api.denda()]);
      setRekap(r);
      setDenda(d.denda);
      setGalat(null);
    } catch (e) {
      if (e instanceof GalatJaringan) {
        setGalat('Rekap Saya memerlukan koneksi internet dan belum pernah dimuat di perangkat ini.');
      } else if (e instanceof GalatServer) {
        setGalat(`Gagal memuat rekap: ${e.message}`);
      } else {
        setGalat('Gagal memuat rekap. Coba lagi.');
      }
    } finally {
      setMemuat(false);
    }
  }, []);

  useEffect(() => {
    void muat();
  }, [muat]);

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
          {memuat ? 'Memuat…' : 'Segarkan'}
        </button>
      </div>

      <PesanGalat pesan={rekap ? null : galat} />
      {rekap && galat ? (
        <p className="rounded-xl bg-amber-50 px-4 py-3 text-base text-amber-900 ring-1 ring-amber-200">
          Pembaruan gagal — menampilkan data terakhir yang berhasil dimuat.
        </p>
      ) : null}

      {!rekap && !galat ? <p className="text-base text-slate-500">Memuat rekap…</p> : null}

      {rekap ? (
        <>
          <Kartu className={rekap.denda.total_belum_dibayar > 0 ? 'bg-red-50 ring-red-200' : ''}>
            <h2 className="text-base font-semibold text-slate-800">Tunggakan denda</h2>
            <p
              className={`mt-1 text-4xl font-extrabold ${
                rekap.denda.total_belum_dibayar > 0 ? 'text-red-700' : 'text-slate-900'
              }`}
            >
              {rupiah(rekap.denda.total_belum_dibayar)}
            </p>
            <p className="mt-1 text-base text-slate-700">
              {rekap.denda.total_belum_dibayar > 0
                ? `${rekap.denda.jumlah_belum_dibayar} denda belum dibayar. Bayar ke bendahara/Admin.`
                : 'Tidak ada tunggakan denda.'}
            </p>
            {rekap.denda.total_lunas > 0 || rekap.denda.jumlah_dibebaskan > 0 ? (
              <p className="mt-1 text-sm text-slate-600">
                {[
                  rekap.denda.total_lunas > 0 ? `Sudah dibayar ${rupiah(rekap.denda.total_lunas)}` : null,
                  rekap.denda.jumlah_dibebaskan > 0 ? `${rekap.denda.jumlah_dibebaskan} dibebaskan` : null,
                ]
                  .filter(Boolean)
                  .join(' · ')}
              </p>
            ) : null}
          </Kartu>

          <Kartu>
            <h2 className="text-base font-bold text-slate-900">Kehadiran</h2>
            <div className="mt-2 grid grid-cols-3 text-center">
              <div>
                <p className="text-2xl font-extrabold text-slate-900">{rekap.kehadiran.hadir}</p>
                <p className="text-sm text-slate-600">Hadir</p>
              </div>
              <div>
                <p className="text-2xl font-extrabold text-slate-900">{rekap.kehadiran.tidak_hadir}</p>
                <p className="text-sm text-slate-600">Tidak hadir</p>
              </div>
              <div>
                <p className="text-2xl font-extrabold text-slate-900">
                  {rekap.kehadiran.persen_hadir == null ? '–' : `${rekap.kehadiran.persen_hadir}%`}
                </p>
                <p className="text-sm text-slate-600">% hadir</p>
              </div>
            </div>
            <p className="mt-2 text-sm text-slate-600">
              {rekap.kehadiran.jumlah_jadwal} jadwal selesai
              {rekap.kehadiran.akan_datang > 0 ? ` · ${rekap.kehadiran.akan_datang} akan datang` : ''}
              {rekap.kehadiran.dibatalkan > 0 ? ` · ${rekap.kehadiran.dibatalkan} dibatalkan` : ''}
            </p>
          </Kartu>

          <section aria-label="Daftar denda">
            <h2 className="mb-2 text-lg font-bold text-slate-900">Daftar denda</h2>
            {denda == null ? (
              <p className="text-base text-slate-500">Memuat daftar denda…</p>
            ) : denda.length === 0 ? (
              <p className="rounded-xl bg-slate-50 px-4 py-3 text-base text-slate-700 ring-1 ring-slate-200">
                Tidak ada denda.
              </p>
            ) : (
              <div className="space-y-2">
                {denda.map((d) => (
                  <Kartu key={d.id} className="py-3">
                    <div className="flex items-start gap-2">
                      <div className="min-w-0 flex-1">
                        <p className="font-bold text-slate-900">{labelTanggal(d.tanggal_tugas)}</p>
                        <p className="text-sm text-slate-600">
                          {[
                            d.periode?.kode ? `Periode ${d.periode.kode}` : null,
                            d.zona ?? null,
                          ]
                            .filter(Boolean)
                            .join(' · ') || '—'}
                        </p>
                      </div>
                      <p className="angka text-base font-bold text-slate-900">{rupiah(d.nominal)}</p>
                    </div>
                    <div className="mt-2 flex flex-wrap items-center gap-2">
                      <Lencana
                        warna={d.status === 'belum_dibayar' ? 'merah' : d.status === 'lunas' ? 'hijau' : 'slate'}
                      >
                        {labelStatusDenda(d.status)}
                      </Lencana>
                      {d.status === 'lunas' && d.dibayar_at ? (
                        <span className="text-sm text-slate-600">Dibayar {labelTanggalSingkat(d.dibayar_at)}</span>
                      ) : null}
                      {d.status === 'dibebaskan' && d.alasan_bebas ? (
                        <span className="text-sm text-slate-600">{d.alasan_bebas}</span>
                      ) : null}
                    </div>
                  </Kartu>
                ))}
              </div>
            )}
          </section>

          <section aria-label="Riwayat jadwal">
            <h2 className="text-lg font-bold text-slate-900">Riwayat jadwal</h2>
            <p className="mb-2 text-sm text-slate-600">
              {labelTanggalSingkat(rekap.dari)} – {labelTanggalSingkat(rekap.sampai)}
            </p>
            {rekap.riwayat.length === 0 ? (
              <p className="rounded-xl bg-slate-50 px-4 py-3 text-base text-slate-700 ring-1 ring-slate-200">
                Belum ada jadwal pada rentang ini.
              </p>
            ) : (
              <div className="space-y-2">
                {rekap.riwayat.map((j) => (
                  <Kartu key={j.jadwal_id} className="py-3">
                    <div className="flex items-start gap-2">
                      <p className="flex-1 font-bold text-slate-900">{labelTanggal(j.tanggal_tugas)}</p>
                      <Lencana
                        warna={
                          j.status === 'hadir'
                            ? 'teal'
                            : j.status === 'tidak_hadir'
                              ? 'merah'
                              : j.status === 'akan_datang'
                                ? 'kuning'
                                : 'slate'
                        }
                      >
                        {labelStatusKehadiran(j.status)}
                      </Lencana>
                    </div>
                    <p className="mt-1 text-sm text-slate-600">
                      {[
                        j.regu ? `Regu ${j.regu}` : null,
                        j.periode ? `Periode ${j.periode}` : null,
                        j.waktu_masuk ? `Masuk ${labelJam(j.waktu_masuk)}` : null,
                        j.waktu_pulang ? `Pulang ${labelJam(j.waktu_pulang)}` : null,
                        j.absen_offline ? 'Absen offline' : null,
                      ]
                        .filter(Boolean)
                        .join(' · ')}
                    </p>
                    {j.denda ? (
                      <p className="mt-1.5 text-sm font-medium text-slate-700">
                        Denda {rupiah(j.denda.nominal)} · {labelStatusDenda(j.denda.status)}
                        {j.denda.alasan_bebas ? ` · ${j.denda.alasan_bebas}` : ''}
                      </p>
                    ) : null}
                  </Kartu>
                ))}
              </div>
            )}
          </section>

          <Tombol varian="biasa" onClick={() => void muat()} disabled={memuat}>
            {memuat ? 'Memuat…' : 'Segarkan'}
          </Tombol>
        </>
      ) : null}
    </div>
  );
}
