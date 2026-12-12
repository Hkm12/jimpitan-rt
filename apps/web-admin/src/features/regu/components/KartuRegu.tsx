import { useState } from 'react';
import { Link } from 'react-router';
import { AngkaAnimasi } from '@/components/ui/AngkaAnimasi';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { StatusBadge } from '@/components/ui/StatusBadge';
import { LABEL_STATUS } from '@/components/ui/status';
import { cn } from '@/lib/cn';
import { formatAngka, formatJam, formatRupiah, formatSelisih, formatWaktu } from '@/lib/format';
import { anggotaSiapSetor, persen, saringRumah } from '../lib';
import type { AnggotaRegu, FilterRumah, Regu, RumahRegu } from '../types';
import { FotoReguModal } from './FotoReguModal';

const NADA_KARTU: Record<string, string> = {
  berlangsung: 'border-t-sky-500',
  siap_disetor: 'border-t-amber-500',
  sudah_disetor: 'border-t-emerald-600',
  tanpa_anggota: 'border-t-slate-300',
};

/** Bilah progres rumah sudah/belum ditarik. */
export function ProgresRumah({ sudah, total, className }: { sudah: number; total: number; className?: string }) {
  const p = persen(sudah, total);
  return (
    <div className={className}>
      <div className="h-2 w-full overflow-hidden rounded-full bg-slate-100" role="progressbar" aria-valuenow={p} aria-valuemin={0} aria-valuemax={100} aria-label="Rumah sudah ditarik">
        <div className="h-full rounded-full bg-brand-600 transition-[width] duration-500" style={{ width: `${Math.min(p, 100)}%` }} />
      </div>
    </div>
  );
}

function StatusAbsen({ a }: { a: AnggotaRegu }) {
  if (!a.absensi) return <Badge nada="abu">Belum absen</Badge>;
  if (a.absensi.status === 'masuk') return <Badge nada="biru">Masuk {formatJam(a.absensi.waktu_masuk)}</Badge>;
  return <StatusBadge status={a.absensi.status} />;
}

function DaftarAnggota({ anggota }: { anggota: AnggotaRegu[] }) {
  if (anggota.length === 0) return <p className="px-4 py-6 text-center text-sm text-slate-500">Belum ada petugas terjadwal.</p>;
  return (
    <ul className="divide-y divide-slate-100" aria-label="Anggota regu">
      {anggota.map((a) => (
        <li key={a.tugas_id} className="flex items-start justify-between gap-3 px-4 py-2.5">
          <div className="min-w-0">
            <p className="truncate text-sm font-medium text-slate-900">
              {a.petugas.nama} <span className="text-xs font-normal text-slate-500">{a.petugas.kode_petugas}</span>
            </p>
            <div className="mt-1 flex flex-wrap items-center gap-1">
              <StatusAbsen a={a} />
              <StatusBadge status={a.status_tugas} />
              {a.jumlah_konflik > 0 && <Badge nada="oranye">{a.jumlah_konflik} konflik</Badge>}
            </div>
            {a.uang_diserahkan !== null && (
              <p className="mt-1 text-xs text-slate-500">
                Serah {formatRupiah(a.uang_diserahkan)}
                {a.diserahkan_at && ` · ${formatJam(a.diserahkan_at)}`}
                {a.uang_diserahkan !== a.total_diterima && (
                  <span className={a.uang_diserahkan < a.total_diterima ? 'text-red-600' : 'text-emerald-700'}> ({formatSelisih(a.uang_diserahkan - a.total_diterima)})</span>
                )}
              </p>
            )}
          </div>
          <div className="shrink-0 text-right">
            <p className="text-sm font-semibold tabular-nums">{formatRupiah(a.total_diterima)}</p>
            <p className="text-xs text-slate-500 tabular-nums">{formatAngka(a.jumlah_rumah)} rumah</p>
          </div>
        </li>
      ))}
    </ul>
  );
}

function BarisRumah({ r }: { r: RumahRegu }) {
  const p = r.pencatatan;
  return (
    <li className={cn('flex items-start justify-between gap-3 px-4 py-2', r.ada_konflik && 'bg-orange-50/70')}>
      <div className="min-w-0">
        <p className="text-sm">
          <span className="font-semibold text-slate-900">{r.kode_rumah}</span>{' '}
          <span className="text-slate-600">{r.nama_kepala_keluarga ?? ''}</span>
        </p>
        <p className="truncate text-xs text-slate-500">{r.alamat}</p>
        <div className="mt-1 flex flex-wrap items-center gap-1">
          {p ? <StatusBadge status={p.status} /> : <Badge nada="abu">Belum ditarik</Badge>}
          {r.ada_konflik && <Badge nada="oranye">Konflik</Badge>}
          {r.status_hunian === 'kosong' && <Badge nada="kuning">Rumah kosong</Badge>}
        </div>
      </div>
      <div className="shrink-0 text-right">
        {p ? (
          <>
            <p className="text-sm font-semibold tabular-nums">{formatRupiah(p.nominal_diterima)}</p>
            <p className="max-w-32 truncate text-xs text-slate-500" title={`${p.petugas.nama ?? ''} ${formatWaktu(p.dicatat_at)}`}>
              {p.petugas.nama} · {formatJam(p.dicatat_at)}
            </p>
          </>
        ) : (
          <p className="text-xs text-slate-400 tabular-nums">tagihan {formatRupiah(r.nominal_default)}</p>
        )}
      </div>
    </li>
  );
}

export function DaftarRumahRegu({ rumah, idRegu }: { rumah: RumahRegu[]; idRegu: string }) {
  const [filter, setFilter] = useState<FilterRumah>('semua');
  const [cari, setCari] = useState('');
  const tampil = saringRumah(rumah, filter, cari);
  const jumlah = { semua: rumah.length, belum: rumah.filter((r) => !r.sudah_ditarik).length, sudah: rumah.filter((r) => r.sudah_ditarik).length };
  const pilihan: Array<[FilterRumah, string]> = [
    ['semua', 'Semua'],
    ['belum', 'Belum'],
    ['sudah', 'Sudah'],
  ];
  return (
    <div>
      <div className="flex flex-wrap items-center gap-2 border-b border-slate-100 px-4 py-2">
        <div className="inline-flex rounded-md bg-slate-100 p-0.5" role="group" aria-label="Saring rumah">
          {pilihan.map(([k, label]) => (
            <button
              key={k}
              type="button"
              aria-pressed={filter === k}
              onClick={() => setFilter(k)}
              className={cn('rounded px-2.5 py-1 text-xs font-medium', filter === k ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-600 hover:text-slate-900')}
            >
              {label} <span className="tabular-nums">({jumlah[k]})</span>
            </button>
          ))}
        </div>
        <input
          type="search"
          value={cari}
          onChange={(e) => setCari(e.target.value)}
          placeholder="Cari rumah / pencatat"
          aria-label="Cari rumah"
          className="h-8 min-w-0 flex-1 rounded-md border border-slate-300 px-2 text-xs focus:border-brand-600 focus:outline-none"
        />
      </div>
      {tampil.length === 0 ? (
        <p className="px-4 py-6 text-center text-sm text-slate-500">
          {filter === 'belum' && !cari ? 'Semua rumah sudah ditarik.' : 'Tidak ada rumah.'}
        </p>
      ) : (
        <ul id={`rumah-${idRegu}`} className="max-h-96 divide-y divide-slate-100 overflow-y-auto" aria-label="Daftar rumah">
          {tampil.map((r) => (
            <BarisRumah key={r.rumah_id} r={r} />
          ))}
        </ul>
      )}
    </div>
  );
}

/** Kartu satu regu di halaman Pantau. */
export function KartuRegu({ data, onSetor }: { data: Regu; onSetor: (r: Regu) => void }) {
  const { regu, ringkasan: s, anggota, rumah, setoran } = data;
  const [fotoId, setFotoId] = useState<string | null>(null);
  const siap = anggotaSiapSetor(anggota).length;
  const idRegu = regu.zona?.id ?? 'tanpa-zona';
  return (
    <section className={cn('rounded-lg border border-t-4 border-slate-200 bg-white shadow-xs', NADA_KARTU[regu.status])} aria-labelledby={`judul-${idRegu}`}>
      <header className="flex flex-wrap items-start justify-between gap-3 px-4 pt-4">
        <div className="min-w-0">
          <h2 id={`judul-${idRegu}`} className="flex flex-wrap items-center gap-2 text-base font-semibold text-slate-900">
            Regu {regu.nama} <StatusBadge status={regu.status} />
          </h2>
          <p className="mt-0.5 text-xs text-slate-500">
            {s.anggota_total} petugas · absen {s.anggota_sudah_absen} · serah {s.anggota_sudah_serah} · diverifikasi {s.anggota_diverifikasi}
          </p>
        </div>
        <div className="text-right">
          <p className="text-xs font-medium text-slate-500 uppercase">Total uang regu</p>
          <p className="text-3xl font-bold text-slate-900 tabular-nums" data-testid={`total-regu-${idRegu}`}>
            <AngkaAnimasi nilai={s.total_diterima} format={formatRupiah} />
          </p>
          {s.total_tagihan !== s.total_diterima && <p className="text-xs text-slate-500 tabular-nums">dari tagihan {formatRupiah(s.total_tagihan)}</p>}
        </div>
      </header>

      <div className="px-4 pt-3 pb-4">
        <div className="mb-1 flex flex-wrap items-baseline justify-between gap-2 text-sm">
          <p>
            <span className="font-semibold tabular-nums">
              <AngkaAnimasi nilai={s.sudah_ditarik} />
            </span>
            <span className="text-slate-500"> / {formatAngka(s.jumlah_rumah)} rumah ditarik</span>
          </p>
          <p className="text-xs text-slate-500">
            Belum <span className="font-semibold text-slate-800 tabular-nums">{formatAngka(s.belum_ditarik)}</span>
            {s.jumlah_konflik > 0 && <span className="ml-2 font-medium text-orange-700">{s.jumlah_konflik} konflik</span>}
          </p>
        </div>
        <ProgresRumah sudah={s.sudah_ditarik} total={s.jumlah_rumah} />
        <div className="mt-2 flex flex-wrap gap-1 text-xs">
          {Object.entries(s.per_status)
            .filter(([, n]) => n > 0)
            .map(([k, n]) => (
              <Badge key={k} nada="abu">
                {LABEL_STATUS(k)}: {n}
              </Badge>
            ))}
        </div>
        {data.serahan && (
          <div className="mt-3 flex flex-wrap items-center justify-between gap-2 rounded-md bg-slate-50 px-3 py-2">
            <p className="text-xs text-slate-600">
              Diserahkan bersama oleh <span className="font-medium text-slate-800">{data.serahan.diserahkan_oleh.nama ?? '-'}</span>
              {data.serahan.dibuat_at && <> · {formatJam(data.serahan.dibuat_at)}</>} · total {formatRupiah(data.serahan.total_tercatat)}
            </p>
            {data.serahan.ada_foto && (
              <Button ukuran="sm" varian="secondary" onClick={() => setFotoId(data.serahan!.id)}>
                Lihat foto regu
              </Button>
            )}
          </div>
        )}
      </div>

      {(siap > 0 || setoran.length > 0) && (
        <div className="flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 bg-slate-50/70 px-4 py-2.5">
          <p className="text-xs text-slate-600">
            {siap > 0 ? `${siap} petugas siap disetor ke bendahara.` : 'Semua yang sudah menyerahkan telah disetor.'}
          </p>
          {siap > 0 && (
            <Button ukuran="sm" onClick={() => onSetor(data)}>
              Setor regu ini
            </Button>
          )}
        </div>
      )}

      <div className="grid grid-cols-1 border-t border-slate-100 lg:grid-cols-2 lg:divide-x lg:divide-slate-100">
        <div>
          <h3 className="px-4 pt-3 pb-1 text-xs font-semibold tracking-wide text-slate-500 uppercase">Anggota & totalnya</h3>
          <DaftarAnggota anggota={anggota} />
          {setoran.length > 0 && (
            <div className="border-t border-slate-100 px-4 py-3">
              <h3 className="mb-1 text-xs font-semibold tracking-wide text-slate-500 uppercase">Setoran ke bendahara</h3>
              <ul className="space-y-1 text-sm">
                {setoran.map((st) => (
                  <li key={st.id} className="flex flex-wrap items-center justify-between gap-2">
                    <Link to={`/setoran-regu/${st.id}`} className="font-medium text-brand-700 hover:underline">
                      {st.kas_nomor ?? 'Tanpa kas'} · {st.jumlah_tugas} petugas
                    </Link>
                    <span className="tabular-nums">
                      {formatRupiah(st.uang_diterima_admin)}
                      {st.selisih !== 0 && <span className={st.selisih < 0 ? 'text-red-600' : 'text-emerald-700'}> ({formatSelisih(st.selisih)})</span>}
                    </span>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </div>
        <div className="border-t border-slate-100 lg:border-t-0">
          <h3 className="px-4 pt-3 pb-1 text-xs font-semibold tracking-wide text-slate-500 uppercase">Rumah</h3>
          <DaftarRumahRegu rumah={rumah} idRegu={idRegu} />
        </div>
      </div>
      <FotoReguModal serahanId={fotoId} onTutup={() => setFotoId(null)} />
    </section>
  );
}
