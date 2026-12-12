import { useEffect, useState } from 'react';
import { api, GalatJaringan, GalatServer } from '@/lib/api';
import { labelTanggal, namaBulan, rupiah } from '@/lib/format';
import { saringRumahZona } from '@/lib/zona';
import type { ZonaSayaResponsData, ZonaSayaRumahResponsData } from '@/lib/types';
import { gayaInput, Kartu, Lencana, PesanGalat } from '@/components/ui';
import { KeteranganTunggakan } from '@/components/KeteranganTunggakan';

const LABEL_STATUS_PENCATATAN: Record<string, string> = {
  terkumpul: 'Terkumpul',
  sebagian: 'Sebagian',
  belum_bayar: 'Belum bayar',
  tidak_ada_penghuni: 'Tidak ada penghuni',
};

/**
 * Zona Saya (desain 2026-12-08) — port tampilan Zona Saya Android: semua rumah
 * di zona regu sendiri dengan posisi bulanan RESMI (sudah diverifikasi Admin),
 * untuk menjawab pertanyaan warga di depan rumahnya. Diambil dari server saat
 * dibuka; bukan realtime. Hanya-baca — mencatat tetap lewat scan QR.
 */
export function ZonaSayaView() {
  const [data, setData] = useState<ZonaSayaResponsData | null>(null);
  const [galat, setGalat] = useState<string | null>(null);
  const [cari, setCari] = useState('');
  const [rumahId, setRumahId] = useState<string | null>(null);
  const [detail, setDetail] = useState<ZonaSayaRumahResponsData | null>(null);
  const [galatDetail, setGalatDetail] = useState<string | null>(null);

  useEffect(() => {
    let hidup = true;
    api
      .zonaSaya()
      .then((d) => {
        if (hidup) setData(d);
      })
      .catch((e: unknown) => {
        if (!hidup) return;
        setGalat(
          e instanceof GalatJaringan
            ? 'Zona Saya memerlukan koneksi internet. Data resmi hanya tersedia dari server.'
            : e instanceof GalatServer
              ? `Gagal memuat Zona Saya: ${e.message}`
              : 'Gagal memuat Zona Saya. Coba lagi.',
        );
      });
    return () => {
      hidup = false;
    };
  }, []);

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
      .zonaSayaRumah(rumahId)
      .then((d) => {
        if (hidup) setDetail(d);
      })
      .catch((e: unknown) => {
        if (!hidup) return;
        setGalatDetail(
          e instanceof GalatServer && e.status === 404
            ? 'Rumah ini tidak ada di zona Anda.'
            : e instanceof GalatJaringan
              ? 'Rincian memerlukan koneksi internet.'
              : 'Gagal memuat rincian rumah. Coba lagi.',
        );
      });
    return () => {
      hidup = false;
    };
  }, [rumahId]);

  if (rumahId) {
    return (
      <div className="space-y-3">
        <button
          type="button"
          onClick={() => setRumahId(null)}
          className="min-h-[44px] text-base font-semibold text-brand-700"
        >
          ← Kembali ke Zona Saya
        </button>
        <PesanGalat pesan={galatDetail} />
        {!detail && !galatDetail ? <p className="text-base text-slate-500">Memuat rincian…</p> : null}
        {detail ? <RincianRumahZona detail={detail} /> : null}
      </div>
    );
  }

  if (galat) return <PesanGalat pesan={galat} />;
  if (!data) return <p className="text-base text-slate-500">Memuat Zona Saya…</p>;

  if (!data.zona) {
    return (
      <Kartu>
        <p className="text-base text-slate-600">
          Anda belum memiliki zona tugas. Zona Saya tampil setelah Anda terjadwal dalam sebuah regu.
        </p>
      </Kartu>
    );
  }

  const hasil = saringRumahZona(data.rumah, cari);
  const labelBulan = namaBulan(`${data.tahun}-${String(data.bulan).padStart(2, '0')}`);

  return (
    <div className="space-y-3">
      <Kartu className="bg-brand-50 ring-brand-100">
        <p className="text-base font-bold text-slate-900">
          Zona {data.zona.nama} · {labelBulan}
        </p>
        <p className="mt-1 text-base text-slate-700">
          {data.ringkasan.jumlah_lunas} dari {data.ringkasan.total_rumah} rumah LUNAS · terkumpul{' '}
          {rupiah(data.ringkasan.total_terkumpul)}
        </p>
        <p className="text-sm text-slate-600">Target per rumah {rupiah(data.target)}</p>
      </Kartu>

      <p className="rounded-xl bg-teal-50 px-4 py-3 text-sm text-teal-900 ring-1 ring-teal-200">
        {data.data_resmi_sampai
          ? `Data resmi s.d. penarikan ${labelTanggal(data.data_resmi_sampai)} yang sudah diverifikasi. ` +
            'Penarikan yang belum diverifikasi Admin belum termasuk di sini.'
          : 'Belum ada penarikan terverifikasi di zona ini.'}
      </p>

      <input
        className={gayaInput}
        placeholder="Cari kode, nama, atau alamat…"
        value={cari}
        onChange={(e) => setCari(e.target.value)}
        aria-label="Cari rumah zona saya"
      />

      {hasil.length === 0 ? (
        <Kartu>
          <p className="text-base text-slate-600">Tidak ada rumah yang cocok dengan pencarian.</p>
        </Kartu>
      ) : (
        hasil.map((r) => (
          <button
            key={r.rumah.id}
            type="button"
            onClick={() => setRumahId(r.rumah.id)}
            className="block w-full rounded-2xl bg-white p-4 text-left shadow-sm ring-1 ring-slate-200 active:bg-brand-50"
          >
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-lg font-extrabold text-slate-900">{r.rumah.kode_rumah}</span>
              {r.lunas ? (
                <Lencana warna="hijau">{r.status === 'lunas_terverifikasi' ? 'LUNAS — disahkan Admin' : 'LUNAS'}</Lencana>
              ) : (
                <Lencana warna="merah">Kurang {rupiah(r.kurang)}</Lencana>
              )}
            </div>
            <p className="mt-1 text-sm text-slate-600">
              {[r.rumah.nama_kepala_keluarga, r.rumah.alamat].filter(Boolean).join(' · ') || '—'}
              {` · terbayar ${rupiah(r.total)} dari ${rupiah(r.target)}`}
            </p>
            <KeteranganTunggakan keterangan={r.keterangan} />
          </button>
        ))
      )}
    </div>
  );
}

function RincianRumahZona({ detail }: { detail: ZonaSayaRumahResponsData }) {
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
          : 'Belum ada penarikan terverifikasi di zona ini.'}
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
                    <p className="mt-0.5 text-sm text-slate-600">
                      {LABEL_STATUS_PENCATATAN[w.status] ?? w.status}
                      {w.petugas ? ` · ditarik oleh ${w.petugas.nama}` : ''}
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
