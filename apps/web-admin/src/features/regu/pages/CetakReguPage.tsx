import { useQuery } from '@tanstack/react-query';
import { Link, useSearchParams } from 'react-router';
import { Button } from '@/components/ui/Button';
import { Memuat } from '@/components/ui/Spinner';
import { KeadaanGalat, KeadaanKosong } from '@/components/ui/States';
import { LABEL_STATUS } from '@/components/ui/status';
import { formatAngka, formatJam, formatRupiah, formatSelisih, formatTanggalPanjang } from '@/lib/format';
import { usePengaturanNilai } from '@/features/pengaturan/api';
import { KopLaporan, RingkasanLaporan } from '@/features/laporan/components/KopLaporan';
import { opsiPantau } from '../api';
import type { Regu } from '../types';

const KELAS_TABEL = 'w-full border-collapse text-sm [&_td]:border [&_td]:border-slate-300 [&_td]:px-2 [&_td]:py-1 [&_th]:border [&_th]:border-slate-300 [&_th]:bg-slate-100 [&_th]:px-2 [&_th]:py-1 [&_th]:text-left [&_th]:text-xs';

function LembarRegu({ r }: { r: Regu }) {
  const s = r.ringkasan;
  const belum = r.rumah.filter((x) => !x.sudah_ditarik);
  const totalSerah = r.anggota.reduce((n, a) => n + (a.uang_diserahkan ?? 0), 0);
  return (
    <section className="mb-6 break-inside-avoid-page rounded-lg border border-slate-300 p-4 print:rounded-none print:border-0 print:border-t-2 print:border-slate-800 print:px-0">
      <div className="mb-2 flex flex-wrap items-baseline justify-between gap-2">
        <h3 className="text-base font-bold text-slate-900">
          Regu {r.regu.nama} <span className="text-sm font-normal text-slate-600">({LABEL_STATUS(r.regu.status)})</span>
        </h3>
        <p className="text-lg font-bold tabular-nums">Total {formatRupiah(s.total_diterima)}</p>
      </div>
      <p className="mb-2 text-xs text-slate-600">
        {formatAngka(s.sudah_ditarik)} dari {formatAngka(s.jumlah_rumah)} rumah ditarik · belum {formatAngka(s.belum_ditarik)} · tagihan {formatRupiah(s.total_tagihan)}
        {s.jumlah_konflik > 0 && ` · ${s.jumlah_konflik} konflik`}
      </p>
      <table className={KELAS_TABEL}>
        <thead>
          <tr>
            <th>Petugas</th>
            <th>Status</th>
            <th className="text-right">Rumah</th>
            <th className="text-right">Tercatat</th>
            <th className="text-right">Diserahkan</th>
            <th>Paraf</th>
          </tr>
        </thead>
        <tbody>
          {r.anggota.map((a) => (
            <tr key={a.tugas_id}>
              <td>
                {a.petugas.nama} <span className="text-xs text-slate-500">{a.petugas.kode_petugas}</span>
              </td>
              <td className="text-xs">{LABEL_STATUS(a.status_tugas)}</td>
              <td className="angka">{formatAngka(a.jumlah_rumah)}</td>
              <td className="angka">{formatRupiah(a.total_diterima)}</td>
              <td className="angka">{a.uang_diserahkan === null ? '' : formatRupiah(a.uang_diserahkan)}</td>
              <td className="w-20" />
            </tr>
          ))}
          <tr className="font-semibold">
            <td colSpan={2}>Jumlah regu</td>
            <td className="angka">{formatAngka(r.anggota.reduce((n, a) => n + a.jumlah_rumah, 0))}</td>
            <td className="angka">{formatRupiah(s.total_diterima)}</td>
            <td className="angka">{formatRupiah(totalSerah)}</td>
            <td />
          </tr>
        </tbody>
      </table>

      {r.setoran.length > 0 && (
        <p className="mt-2 text-xs text-slate-700">
          Sudah disetor:{' '}
          {r.setoran
            .map((st) => `${st.kas_nomor ?? 'tanpa kas'} ${formatRupiah(st.uang_diterima_admin)}${st.selisih ? ` (${formatSelisih(st.selisih)})` : ''}`)
            .join('; ')}
        </p>
      )}

      <h4 className="mt-3 mb-1 text-sm font-semibold">Rumah belum ditarik ({belum.length})</h4>
      {belum.length === 0 ? (
        <p className="text-xs text-slate-600">Semua rumah sudah ditarik.</p>
      ) : (
        <ol className="grid grid-cols-1 gap-x-4 text-xs sm:grid-cols-2 print:grid-cols-3">
          {belum.map((x) => (
            <li key={x.rumah_id} className="truncate">
              <span className="font-semibold">{x.kode_rumah}</span> {x.nama_kepala_keluarga ?? x.alamat}
            </li>
          ))}
        </ol>
      )}
    </section>
  );
}

/**
 * Tampilan cetak ringkasan regu untuk pegangan bendahara (tanpa sidebar): per regu total,
 * anggota & totalnya, serta rumah yang belum ditarik.
 */
export default function CetakReguPage() {
  const [params] = useSearchParams();
  const param = { periode_id: params.get('periode_id') || undefined, tanggal: params.get('tanggal') || undefined };
  const q = useQuery(opsiPantau(param, false));
  const namaRt = usePengaturanNilai('rt.nama');
  const kembali = `/pantau?${params.toString()}`;

  const regu = q.data?.regu ?? [];
  const total = regu.reduce((n, r) => n + r.ringkasan.total_diterima, 0);
  const totalSetor = regu.reduce((n, r) => n + r.setoran.reduce((m, st) => m + st.uang_diterima_admin, 0), 0);

  return (
    <div className="min-h-screen bg-slate-100 print:bg-white">
      <div className="tanpa-cetak sticky top-0 z-10 border-b border-slate-200 bg-white px-4 py-3 shadow-xs">
        <div className="mx-auto flex max-w-[210mm] flex-wrap items-end justify-between gap-3">
          <div>
            <Link to={kembali} className="text-sm text-brand-700 hover:underline">
              ‹ Kembali ke Pantau
            </Link>
            <h1 className="text-lg font-semibold text-slate-900">Cetak Ringkasan Regu</h1>
          </div>
          <div className="flex gap-2">
            <Button varian="secondary" onClick={() => void q.refetch()} memuat={q.isFetching}>
              Muat ulang
            </Button>
            <Button onClick={() => window.print()} disabled={regu.length === 0}>
              Cetak / Simpan PDF
            </Button>
          </div>
        </div>
      </div>

      <main className="mx-auto max-w-[210mm] p-4 print:p-0">
        {q.isPending ? (
          <Memuat />
        ) : q.error ? (
          <KeadaanGalat galat={q.error} onUlang={() => void q.refetch()} />
        ) : regu.length === 0 || !q.data.tanggal ? (
          <KeadaanKosong judul="Tidak ada regu untuk dicetak" />
        ) : (
          <div className="area-cetak rounded-lg bg-white p-[10mm] shadow-sm print:shadow-none">
            <KopLaporan
              rt={namaRt ? String(namaRt) : 'RT'}
              judul="Ringkasan Penarikan per Regu"
              subjudul={`${formatTanggalPanjang(q.data.tanggal)} · periode ${q.data.periode?.kode ?? '-'}`}
            />
            <RingkasanLaporan
              item={[
                ['Jumlah regu', formatAngka(regu.length)],
                ['Total semua regu', formatRupiah(total)],
                ['Sudah disetor', formatRupiah(totalSetor)],
                ['Data per', `${formatJam(q.data.waktu_server)} WIB`],
              ]}
            />
            {regu.map((r) => (
              <LembarRegu key={r.regu.zona?.id ?? 'tanpa-zona'} r={r} />
            ))}
            <div className="mt-8 grid grid-cols-2 gap-8 text-center text-sm">
              <div>
                <p>Ketua regu / perwakilan,</p>
                <p className="mt-16 border-t border-slate-800 pt-1">(.................................)</p>
              </div>
              <div>
                <p>Bendahara,</p>
                <p className="mt-16 border-t border-slate-800 pt-1">(.................................)</p>
              </div>
            </div>
          </div>
        )}
      </main>
    </div>
  );
}
