import { useEffect, useMemo, useState } from 'react';
import { api, GalatJaringan, GalatServer } from '@/lib/api';
import { hariIniWib, labelTanggal, rupiah } from '@/lib/format';
import {
  angkaRibuan,
  barisZona,
  kunciBulan,
  pilihanBulan,
  tanggalSingkatDM,
  urutkanZona,
} from '@/lib/rekapBulanan';
import type {
  RekapBulananResponsData,
  RekapBulananRumahResponsData,
  RekapBulananZonaData,
} from '@/lib/types';
import { gayaInput, Kartu, Lencana, PesanGalat } from '@/components/ui';
import { KeteranganTunggakan } from '@/components/KeteranganTunggakan';
import { keteranganTampil } from '@/lib/keterangan';

const LABEL_STATUS_PENCATATAN: Record<string, string> = {
  terkumpul: 'Terkumpul',
  sebagian: 'Sebagian',
  belum_bayar: 'Belum bayar',
  tidak_ada_penghuni: 'Tidak ada penghuni',
};

/**
 * Rekap Bulanan (Kunci Zona Permanen, 2026-12-09) — tabel posisi bulanan
 * RESMI (terverifikasi) SEMUA zona, hanya-lihat: zona sendiri paling atas,
 * sel mingguan berisi nominal asli / "Kosong" / "–", keterangan LUNAS atau
 * Kurang. Menggantikan segmen "Tugas Malam Ini" di tab Rumah; segmen
 * "Zona Saya" tidak berubah. Data dari server saat dibuka; bukan realtime.
 */
export function RekapBulananView() {
  const [tahunIni, bulanIni] = useMemo(() => {
    const [t, b] = hariIniWib().split('-').map(Number);
    return [t, b] as const;
  }, []);
  const opsi = useMemo(() => pilihanBulan(tahunIni, bulanIni), [tahunIni, bulanIni]);
  const [pilihan, setPilihan] = useState(() => kunciBulan(tahunIni, bulanIni));
  const [tahun, bulan] = useMemo(() => {
    const [t, b] = pilihan.split('-').map(Number);
    return [t, b] as const;
  }, [pilihan]);

  const [data, setData] = useState<RekapBulananResponsData | null>(null);
  const [galat, setGalat] = useState<string | null>(null);
  const [rumahId, setRumahId] = useState<string | null>(null);
  const [detail, setDetail] = useState<RekapBulananRumahResponsData | null>(null);
  const [galatDetail, setGalatDetail] = useState<string | null>(null);

  useEffect(() => {
    let hidup = true;
    setData(null);
    setGalat(null);
    setRumahId(null);
    api
      .rekapBulanan(tahun, bulan)
      .then((d) => {
        if (hidup) setData(d);
      })
      .catch((e: unknown) => {
        if (!hidup) return;
        setGalat(
          e instanceof GalatJaringan
            ? 'Rekap Bulanan memerlukan koneksi internet. Data resmi hanya tersedia dari server.'
            : e instanceof GalatServer
              ? `Gagal memuat Rekap Bulanan: ${e.message}`
              : 'Gagal memuat Rekap Bulanan. Coba lagi.',
        );
      });
    return () => {
      hidup = false;
    };
  }, [tahun, bulan]);

  useEffect(() => {
    if (!rumahId) {
      setDetail(null);
      setGalatDetail(null);
      return;
    }
    let hidup = true;
    setDetail(null);
    setGalatDetail(null);
    api
      .rekapBulananRumah(rumahId, tahun, bulan)
      .then((d) => {
        if (hidup) setDetail(d);
      })
      .catch((e: unknown) => {
        if (!hidup) return;
        setGalatDetail(
          e instanceof GalatServer && e.status === 404
            ? 'Rumah ini tidak ditemukan.'
            : e instanceof GalatJaringan
              ? 'Rincian memerlukan koneksi internet.'
              : 'Gagal memuat rincian rumah. Coba lagi.',
        );
      });
    return () => {
      hidup = false;
    };
  }, [rumahId, tahun, bulan]);

  if (rumahId) {
    return (
      <div className="space-y-3">
        <button
          type="button"
          onClick={() => setRumahId(null)}
          className="min-h-[44px] text-base font-semibold text-brand-700"
        >
          ← Kembali ke Rekap Bulanan
        </button>
        <PesanGalat pesan={galatDetail} />
        {!detail && !galatDetail ? <p className="text-base text-slate-500">Memuat rincian…</p> : null}
        {detail ? <RincianRumahBulanan detail={detail} /> : null}
      </div>
    );
  }

  const zonaTerurut = data ? urutkanZona(data.zona, data.zona_saya_id) : [];

  return (
    <div className="space-y-4">
      <select
        className={gayaInput}
        value={pilihan}
        onChange={(e) => setPilihan(e.target.value)}
        aria-label="Pilih bulan rekap"
      >
        {opsi.map((o) => (
          <option key={kunciBulan(o.tahun, o.bulan)} value={kunciBulan(o.tahun, o.bulan)}>
            {o.label}
          </option>
        ))}
      </select>

      <PesanGalat pesan={galat} />
      {!data && !galat ? <p className="text-base text-slate-500">Memuat Rekap Bulanan…</p> : null}

      {data ? (
        <>
          <p className="text-sm text-slate-600">
            {data.data_resmi_sampai
              ? `Data terverifikasi per ${labelTanggal(data.data_resmi_sampai)}`
              : 'Belum ada data terverifikasi untuk bulan ini.'}
          </p>
          {zonaTerurut.length === 0 ? (
            <Kartu>
              <p className="text-base text-slate-600">Belum ada data zona untuk bulan ini.</p>
            </Kartu>
          ) : (
            zonaTerurut.map((z) => (
              <TabelZona
                key={z.zona.id}
                blok={z}
                minggu={data.minggu}
                zonaSaya={z.zona.id === data.zona_saya_id}
                onPilihRumah={setRumahId}
              />
            ))
          )}
        </>
      ) : null}
    </div>
  );
}

/** Kepala zona + tabel rumah satu zona; kolom Rumah menempel saat digeser. */
function TabelZona({
  blok,
  minggu,
  zonaSaya,
  onPilihRumah,
}: {
  blok: RekapBulananZonaData;
  minggu: RekapBulananResponsData['minggu'];
  zonaSaya: boolean;
  onPilihRumah: (rumahId: string) => void;
}) {
  const baris = barisZona(blok, minggu);
  return (
    <section aria-label={`Rekap ${blok.zona.nama}`}>
      <div className="mb-2 flex flex-wrap items-center gap-2">
        <h2 className="text-lg font-bold text-slate-900">{blok.zona.nama}</h2>
        {zonaSaya ? <Lencana warna="teal">ZONA SAYA</Lencana> : null}
        <span className="ml-auto text-sm text-slate-600">
          {blok.ringkasan.jumlah_lunas} lunas dari {blok.ringkasan.total_rumah}
        </span>
      </div>
      <div className="overflow-x-auto rounded-2xl bg-white shadow-sm ring-1 ring-slate-200">
        <table className="w-full border-collapse text-sm">
          <thead>
            <tr className="bg-brand-50 text-left">
              <th className="sticky left-0 z-10 min-w-28 bg-brand-50 px-3 py-2 font-semibold text-slate-700">
                Rumah
              </th>
              {minggu.map((m) => (
                <th key={m.periode_id} className="px-2 py-2 text-center font-semibold whitespace-nowrap text-slate-700">
                  {m.label}
                  <span className="block text-xs font-normal text-slate-500">
                    {tanggalSingkatDM(m.tanggal_sabtu)}
                  </span>
                </th>
              ))}
              <th className="px-2 py-2 text-center font-semibold whitespace-nowrap text-slate-700">Total</th>
              <th className="px-3 py-2 font-semibold whitespace-nowrap text-slate-700">Keterangan</th>
            </tr>
          </thead>
          <tbody>
            {baris.map(({ rumah: r, selTeks }) => (
              <tr
                key={r.rumah.id}
                onClick={() => onPilihRumah(r.rumah.id)}
                className="cursor-pointer border-t border-slate-100 active:bg-brand-50"
              >
                <th className="sticky left-0 z-10 bg-white px-3 py-2 text-left align-top">
                  <span className="block font-extrabold whitespace-nowrap text-slate-900">{r.rumah.kode_rumah}</span>
                  <span className="block text-xs font-normal text-slate-500">
                    {r.rumah.nama_kepala_keluarga ?? '—'}
                  </span>
                </th>
                {selTeks.map((teks, i) => (
                  <td
                    key={minggu[i].periode_id}
                    className={`px-2 py-2 text-center whitespace-nowrap ${
                      teks === 'Kosong' ? 'font-semibold text-amber-700' : 'text-slate-800'
                    }`}
                  >
                    {teks}
                  </td>
                ))}
                <td className="angka px-2 py-2 text-center font-bold whitespace-nowrap text-slate-900">
                  {angkaRibuan(r.terbayar_bulan_ini)}
                </td>
                {/* Dengan keterangan, sel melebar & kalimatnya membungkus di bawah
                    chip status; tanpa keterangan tampilannya persis seperti semula. */}
                <td
                  className={
                    keteranganTampil(r.keterangan).length > 0
                      ? 'min-w-44 max-w-60 px-3 py-2 align-top'
                      : 'px-3 py-2 whitespace-nowrap'
                  }
                >
                  {r.lunas ? (
                    <Lencana warna="hijau">LUNAS</Lencana>
                  ) : (
                    <Lencana warna="kuning">Kurang {angkaRibuan(r.kurang)}</Lencana>
                  )}
                  <KeteranganTunggakan keterangan={r.keterangan} />
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </section>
  );
}

/** Rincian satu rumah Rekap Bulanan — pola rincian Zona Saya, untuk zona mana pun. */
function RincianRumahBulanan({ detail }: { detail: RekapBulananRumahResponsData }) {
  const r = detail;
  return (
    <div className="space-y-3">
      <div>
        <h2 className="text-xl font-bold text-slate-900">
          {r.rumah.kode_rumah}
          {r.rumah.nama_kepala_keluarga ? ` · ${r.rumah.nama_kepala_keluarga}` : ''}
        </h2>
        {r.rumah.alamat ? <p className="text-base text-slate-600">{r.rumah.alamat}</p> : null}
      </div>

      <Kartu>
        <dl className="space-y-2 text-base">
          <div className="flex justify-between">
            <dt className="text-slate-600">Target bulan ini</dt>
            <dd className="angka">{rupiah(r.target)}</dd>
          </div>
          {r.saldo_awal > 0 ? (
            <div className="flex justify-between">
              <dt className="text-slate-600">Kredit bulan lalu</dt>
              <dd className="angka">{rupiah(r.saldo_awal)}</dd>
            </div>
          ) : null}
          <div className="flex justify-between">
            <dt className="text-slate-600">Terbayar bulan ini</dt>
            <dd className="angka">{rupiah(r.terbayar_bulan_ini)}</dd>
          </div>
          <div className="flex justify-between border-t border-slate-200 pt-2">
            <dt className="font-semibold text-slate-800">Total</dt>
            <dd className="angka font-bold">{rupiah(r.total)}</dd>
          </div>
        </dl>
        <p className="mt-3">
          {r.lunas ? (
            <Lencana warna="hijau">
              {r.status === 'lunas_terverifikasi' ? 'LUNAS — sudah disahkan Admin' : 'LUNAS'}
            </Lencana>
          ) : (
            <span className="text-base font-bold text-slate-900">
              Kurang {rupiah(r.kurang)} lagi untuk lunas bulan ini.
            </span>
          )}
        </p>
        <KeteranganTunggakan keterangan={r.keterangan} />
      </Kartu>

      <p className="rounded-xl bg-teal-50 px-4 py-3 text-sm text-teal-900 ring-1 ring-teal-200">
        {detail.data_resmi_sampai
          ? `Data resmi s.d. penarikan ${labelTanggal(detail.data_resmi_sampai)} yang sudah diverifikasi. ` +
            'Penarikan terbaru yang belum diverifikasi Admin belum termasuk.'
          : 'Belum ada penarikan terverifikasi untuk bulan ini.'}
      </p>

      <section aria-label="Riwayat bulan ini">
        <h3 className="mb-2 text-lg font-bold text-slate-900">Riwayat bulan ini</h3>
        {detail.riwayat.length === 0 ? (
          <p className="text-base text-slate-600">Belum ada pembayaran terverifikasi bulan ini.</p>
        ) : (
          <div className="space-y-2">
            {detail.riwayat.map((w) => (
              <Kartu key={w.id} className="py-3">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <p className="font-bold text-slate-900">
                      {[w.tanggal_tugas ? labelTanggal(w.tanggal_tugas) : null, w.periode?.kode]
                        .filter(Boolean)
                        .join(' · ')}
                    </p>
                    <p className="mt-0.5 flex flex-wrap items-center gap-1.5 text-sm text-slate-600">
                      <span>
                        {LABEL_STATUS_PENCATATAN[w.status] ?? w.status}
                        {w.petugas ? ` · ditarik oleh ${w.petugas.nama}` : ''}
                      </span>
                      {w.petugas?.ketua_zona ? (
                        <Lencana warna="kuning">Ketua {w.petugas.ketua_zona}</Lencana>
                      ) : null}
                    </p>
                  </div>
                  <span className="angka font-bold text-slate-900">{rupiah(w.nominal_diterima)}</span>
                </div>
              </Kartu>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
