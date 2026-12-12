import { useMemo, useState } from 'react';
import {
  catatanWajib,
  isiKonfirmasiBulanDepan,
  labelStatus,
  labelTombolSimpan,
  periksaPencatatan,
  perluKonfirmasiBulanDepan,
  pilihanStatus,
  sarankanStatus,
  STATUS_PENCATATAN,
} from '@/lib/aturan';
import { rupiah } from '@/lib/format';
import { bunyikanSukses } from '@/lib/bunyi';
import { buatEntri, dataPencatatan, ubahEntri, type DrafPencatatan } from '@/lib/outbox';
import { buatUuid, dataLokal } from '@/lib/store';
import { sinkronSekarang } from '@/lib/sync';
import type {
  EntriOutbox,
  LunasPull,
  PencatatanSayaPull,
  RumahPull,
} from '@/lib/types';
import { BannerLunas } from '@/components/BannerLunas';
import { DialogKonfirmasi, gayaInput, Kartu, Kolom, PesanGalat, Tombol } from '@/components/ui';

export type UbahPencatatan =
  | { sumber: 'outbox'; entri: EntriOutbox }
  | { sumber: 'server'; pencatatan: PencatatanSayaPull };

/** Preset nominal kelipatan Rp2.000 (aturan Ilham 2026-12-08). */
const PRESET_NOMINAL = [2000, 4000, 6000, 8000, 10000];

export interface PermintaanForm {
  rumah: RumahPull;
  metode: 'scan_qr' | 'manual';
  isiQr: string | null;
  /** Tugas aktif untuk pencatatan baru (tidak dipakai pada mode ubah server). */
  tugasId: string;
  peringatan: string[];
  ubah?: UbahPencatatan;
}

/**
 * Form pencatatan jimpitan — setara FormPencatatanScreen Android:
 * banner lunas/progres, aturan status vs nominal, catatan wajib, dan konfirmasi
 * "Catat untuk Bulan Depan" untuk rumah yang sudah lunas. Simpan selalu ke
 * outbox lokal dulu (offline-first), lalu sinkronisasi dicoba segera.
 */
export function FormPencatatanScreen({
  permintaan,
  lunas,
  onSelesai,
  onBatal,
}: {
  permintaan: PermintaanForm;
  lunas: LunasPull | null;
  onSelesai: (pesan: string) => void;
  onBatal: () => void;
}) {
  const { rumah, ubah } = permintaan;
  // Entri outbox yang dibuka untuk diubah selalu item pencatatan (bukan item
  // pembatalan) — dataPencatatan mengekstrak datanya dengan aman.
  const dataUbahOutbox = ubah?.sumber === 'outbox' ? dataPencatatan(ubah.entri.item) : null;
  const metode = ubah
    ? ubah.sumber === 'outbox'
      ? (dataUbahOutbox?.metode_input ?? permintaan.metode)
      : ubah.pencatatan.metode_input
    : permintaan.metode;

  const tagihan = ubah
    ? ubah.sumber === 'outbox'
      ? (dataUbahOutbox?.nominal_tagihan ?? rumah.nominal_default)
      : ubah.pencatatan.nominal_tagihan
    : rumah.nominal_default;

  const awalDiterima = ubah
    ? ubah.sumber === 'outbox'
      ? (dataUbahOutbox?.nominal_diterima ?? tagihan)
      : ubah.pencatatan.nominal_diterima
    : tagihan;
  const awalStatus = ubah
    ? ubah.sumber === 'outbox'
      ? (dataUbahOutbox?.status ?? sarankanStatus(tagihan, awalDiterima))
      : ubah.pencatatan.status
    : sarankanStatus(tagihan, awalDiterima);
  const awalCatatan = ubah
    ? ((ubah.sumber === 'outbox' ? dataUbahOutbox?.catatan : ubah.pencatatan.catatan) ?? '')
    : '';

  const [nominalMentah, setNominalMentah] = useState(String(awalDiterima));
  const [status, setStatus] = useState(awalStatus);
  const [catatan, setCatatan] = useState(awalCatatan);
  const [galat, setGalat] = useState<Record<string, string[]>>({});
  const [galatUmum, setGalatUmum] = useState<string | null>(null);
  const [konfirmasiBulanDepan, setKonfirmasiBulanDepan] = useState(false);
  const [menyimpan, setMenyimpan] = useState(false);

  const diterima = useMemo(() => {
    const n = Number(nominalMentah.replace(/[^0-9]/g, ''));
    return Number.isFinite(n) ? n : 0;
  }, [nominalMentah]);

  const pilihan = pilihanStatus(tagihan, diterima);
  const statusAktif = pilihan.includes(status) ? status : pilihan[0];
  const wajibCatatan = catatanWajib({ status: statusAktif, tagihan, diterima, metode, catatan });

  function gantiNominal(v: string) {
    setNominalMentah(v.replace(/[^0-9]/g, ''));
  }

  async function lakukanSimpan() {
    setMenyimpan(true);
    try {
      const sekarang = new Date();
      const drafDasar = {
        tugasId: permintaan.tugasId,
        rumahId: rumah.id,
        qrToken: permintaan.isiQr,
        nominalTagihan: tagihan,
        nominalDiterima: diterima,
        status: statusAktif,
        metodeInput: metode,
        catatan,
      } satisfies Partial<DrafPencatatan>;

      let entriBaru: EntriOutbox;
      if (ubah?.sumber === 'outbox') {
        // Sama seperti ubah() di Android: tugas, metode, QR, dan waktu catat asal
        // dipertahankan — yang berubah hanya nominal, status, dan catatan.
        entriBaru = ubahEntri(
          ubah.entri,
          {
            ...drafDasar,
            id: ubah.entri.id,
            tugasId: dataUbahOutbox?.tugas_id ?? permintaan.tugasId,
            qrToken: dataUbahOutbox?.qr_token ?? null,
            metodeInput: dataUbahOutbox?.metode_input ?? metode,
            dicatatAt: dataUbahOutbox
              ? new Date(dataUbahOutbox.dicatat_at_perangkat)
              : sekarang,
            versi: ubah.entri.item.versi,
          },
          sekarang,
        );
        await dataLokal.simpanOutbox(
          dataLokal.outbox.map((e) => (e.id === entriBaru.id ? entriBaru : e)),
        );
      } else if (ubah?.sumber === 'server') {
        const p = ubah.pencatatan;
        // QR asli tidak disimpan server di pull; ambil isi QR rumah saat ini dari data pull.
        const isiQrRumah =
          metode === 'scan_qr'
            ? (dataLokal.pull?.qr.find((q) => q.rumah_id === rumah.id && !q.dihapus)?.isi_qr ?? null)
            : null;
        entriBaru = buatEntri(
          {
            ...drafDasar,
            id: p.id,
            tugasId: p.tugas_id ?? permintaan.tugasId,
            qrToken: isiQrRumah,
            dicatatAt: p.dicatat_at_perangkat ? new Date(p.dicatat_at_perangkat) : sekarang,
            versi: p.versi + 1,
          },
          sekarang,
        );
        await dataLokal.simpanOutbox([
          ...dataLokal.outbox.filter((e) => e.id !== entriBaru.id),
          entriBaru,
        ]);
      } else {
        entriBaru = buatEntri(
          { ...drafDasar, id: buatUuid(), dicatatAt: sekarang, versi: 1 },
          sekarang,
        );
        await dataLokal.simpanOutbox([...dataLokal.outbox, entriBaru]);
      }

      // Momen kunci (desain 2026-12-08): bunyi sukses hanya saat catatan tersimpan.
      bunyikanSukses();
      void sinkronSekarang();
      onSelesai(
        navigator.onLine
          ? 'Pencatatan tersimpan dan sedang disinkronkan.'
          : 'Pencatatan tersimpan di perangkat. Akan terkirim otomatis saat online.',
      );
    } catch {
      setGalatUmum('Gagal menyimpan di perangkat. Coba lagi.');
      setMenyimpan(false);
    }
  }

  function simpan() {
    const hasil = periksaPencatatan({
      status: statusAktif,
      tagihan,
      diterima,
      metode,
      catatan,
    });
    setGalat(hasil);
    if (Object.keys(hasil).length > 0) return;
    if (!ubah && perluKonfirmasiBulanDepan(lunas, diterima)) {
      setKonfirmasiBulanDepan(true);
      return;
    }
    void lakukanSimpan();
  }

  return (
    <div className="layar-masuk space-y-4">
      <Kartu>
        <p className="text-sm font-semibold tracking-wide text-slate-500">RUMAH</p>
        <p className="mt-0.5 text-2xl font-extrabold text-slate-900">{rumah.kode_rumah}</p>
        <p className="text-sm text-slate-600">
          {[rumah.nama_kepala_keluarga, rumah.alamat, rumah.nomor_rumah ? `No. ${rumah.nomor_rumah}` : null]
            .filter(Boolean)
            .join(' · ') || '—'}
        </p>
        <p className="mt-1 text-sm text-slate-600">
          Tagihan periode ini: <span className="angka font-bold text-slate-900">{rupiah(tagihan)}</span>
          {' · '}
          {metode === 'scan_qr' ? 'Scan QR' : 'Input manual'}
          {ubah ? ' · Mengubah pencatatan' : ''}
        </p>
      </Kartu>

      {permintaan.peringatan.map((p) => (
        <p key={p} className="rounded-xl bg-amber-50 px-4 py-3 text-base text-amber-900 ring-1 ring-amber-200">
          ⚠ {p}
        </p>
      ))}

      {lunas ? <BannerLunas status={lunas} /> : null}

      <PesanGalat pesan={galatUmum} />

      <Kartu className="space-y-4">
        <Kolom label="Nominal diterima (Rp)" wajib galat={galat['nominal']?.[0] ?? null}>
          <input
            className={`${gayaInput} angka text-xl font-bold`}
            inputMode="numeric"
            value={nominalMentah}
            onChange={(e) => gantiNominal(e.target.value)}
            aria-label="Nominal diterima"
          />
          <span className="mt-1 block text-sm text-slate-500">{rupiah(diterima)}</span>
        </Kolom>

        {/* Preset nominal (aturan Ilham 2026-12-08): kelipatan Rp2.000 + Kosong.
            Kolom nominal di atas tetap bisa diisi bebas. */}
        <div className="flex flex-wrap gap-2" aria-label="Preset nominal">
          {PRESET_NOMINAL.map((n) => (
            <button
              key={n}
              type="button"
              onClick={() => gantiNominal(String(n))}
              aria-pressed={diterima === n}
              className={`min-h-[44px] rounded-full px-4 text-sm font-semibold ring-1 ${
                diterima === n
                  ? 'bg-brand-600 text-white ring-brand-600'
                  : 'bg-white text-slate-700 ring-slate-300 active:bg-brand-50'
              }`}
            >
              {rupiah(n)}
            </button>
          ))}
          <button
            type="button"
            onClick={() => gantiNominal(String(tagihan))}
            aria-pressed={diterima === tagihan && tagihan > 0}
            className={`min-h-[44px] rounded-full px-4 text-sm font-semibold ring-1 ${
              diterima === tagihan && tagihan > 0
                ? 'bg-brand-600 text-white ring-brand-600'
                : 'bg-white text-slate-700 ring-slate-300 active:bg-brand-50'
            }`}
          >
            Sesuai tagihan
          </button>
          <button
            type="button"
            onClick={() => gantiNominal('0')}
            aria-pressed={diterima === 0}
            className={`min-h-[44px] rounded-full px-4 text-sm font-semibold ring-1 ${
              diterima === 0
                ? 'bg-brand-600 text-white ring-brand-600'
                : 'bg-white text-slate-700 ring-slate-300 active:bg-brand-50'
            }`}
          >
            Kosong (Rp 0)
          </button>
        </div>

        <div>
          <span className="mb-1.5 block text-sm font-semibold text-slate-700">Status</span>
          <div className="grid grid-cols-1 gap-2">
            {pilihan.map((nilai) => (
              <button
                key={nilai}
                type="button"
                onClick={() => setStatus(nilai)}
                aria-pressed={statusAktif === nilai}
                className={`min-h-[52px] rounded-xl px-4 text-left text-base font-semibold ring-1 transition-colors ${
                  statusAktif === nilai
                    ? 'bg-brand-600 text-white ring-brand-600'
                    : 'bg-white text-slate-800 ring-slate-300 active:bg-brand-50'
                }`}
              >
                {STATUS_PENCATATAN.find((s) => s.nilai === nilai)?.label ?? labelStatus(nilai)}
              </button>
            ))}
          </div>
          {galat['status'] ? <p className="mt-1 text-sm text-red-700">{galat['status'][0]}</p> : null}
        </div>

        <Kolom label={wajibCatatan ? 'Catatan (wajib)' : 'Catatan'} wajib={wajibCatatan} galat={galat['catatan']?.[0] ?? null}>
          <textarea
            className={`${gayaInput} min-h-[84px] py-3`}
            value={catatan}
            onChange={(e) => setCatatan(e.target.value)}
            placeholder={wajibCatatan ? 'Tulis alasan/catatan…' : 'Catatan tambahan (opsional)'}
            maxLength={1000}
          />
        </Kolom>

        <Tombol onClick={simpan} disabled={menyimpan}>
          {menyimpan
            ? 'Menyimpan…'
            : labelTombolSimpan(lunas, { ubah: Boolean(ubah), nominalDiterima: diterima })}
        </Tombol>
        <Tombol varian="hantu" onClick={onBatal} disabled={menyimpan}>
          Batal
        </Tombol>
      </Kartu>

      {konfirmasiBulanDepan && lunas ? (
        <DialogKonfirmasi
          judul="Catat untuk bulan depan?"
          isi={isiKonfirmasiBulanDepan(lunas, diterima)}
          ya="Catat"
          onYa={() => {
            setKonfirmasiBulanDepan(false);
            void lakukanSimpan();
          }}
          onBatal={() => setKonfirmasiBulanDepan(false)}
        />
      ) : null}
    </div>
  );
}
