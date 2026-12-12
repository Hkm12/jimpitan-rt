import { labelRelatif } from '@/lib/format';
import { dataLokal, useVersiData } from '@/lib/store';
import { ringkasStatusSinkron } from '@/lib/statusSinkron';
import { bacaStatusSinkron, sinkronSekarang, useStatusSinkron } from '@/lib/sync';
import { Kartu } from './ui';

/** Ikon putar (sinkron) bergaya garis, dipakai indikator & kartu sinkron. */
function IkonPutar({ className = 'h-6 w-6' }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 24 24"
      className={className}
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d="M21 12a9 9 0 1 1-2.64-6.36" />
      <path d="M21 3v6h-6" />
    </svg>
  );
}

function IkonAwanCek({ className = 'h-6 w-6' }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 24 24"
      className={className}
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d="M7 18h9.5a4 4 0 0 0 .9-7.9A6 6 0 0 0 5.7 8.6 4.5 4.5 0 0 0 7 18Z" />
      <path d="m9.5 14.5 2 2 3.5-3.5" />
    </svg>
  );
}

/**
 * Indikator sinkron di AppBar — port `IkonSinkron` Android: selalu terlihat,
 * berputar saat menyinkron, lencana jumlah antrean, merah saat gagal.
 * Mengetuknya menjalankan sinkronisasi sekarang.
 */
export function IndikatorSinkron({ onHasil }: { onHasil?: (pesan: string, galat: boolean) => void }) {
  useVersiData();
  const status = useStatusSinkron();
  const tertunda = dataLokal.outbox.filter((e) => e.statusSync === 'tertunda').length;
  const r = ringkasStatusSinkron({ sedang: status.sedang, galat: status.galat, jumlahTertunda: tertunda });

  async function ketuk() {
    if (status.sedang) return;
    await sinkronSekarang();
    if (onHasil) {
      // Umpan balik seperti `sinkronManual` Android: ringkasan hasil terakhir.
      const s = bacaStatusSinkron();
      if (s.galat) onHasil(`Sinkron gagal: ${s.galat}`, true);
      else onHasil(s.pesan ?? 'Sinkron selesai.', false);
    }
  }

  return (
    <button
      type="button"
      onClick={() => void ketuk()}
      disabled={status.sedang}
      aria-label={`Sinkron sekarang. ${r.label}`}
      title="Sinkron sekarang"
      className="relative flex h-11 w-11 items-center justify-center rounded-full text-white active:bg-white/15 disabled:opacity-70"
    >
      {r.keadaan === 'menyinkron' ? (
        <span className="animate-spin">
          <IkonPutar />
        </span>
      ) : r.keadaan === 'sinkron' ? (
        <IkonAwanCek />
      ) : (
        <span className={r.keadaan === 'gagal' ? 'text-red-300' : undefined}>
          <IkonPutar />
        </span>
      )}
      {r.lencana > 0 ? (
        <span className="absolute -top-0.5 -right-0.5 flex h-5 min-w-5 items-center justify-center rounded-full bg-amber-400 px-1 text-[11px] font-bold text-amber-950">
          {r.lencana}
        </span>
      ) : r.keadaan === 'gagal' ? (
        <span className="absolute -top-0.5 -right-0.5 flex h-5 w-5 items-center justify-center rounded-full bg-red-500 text-[11px] font-bold text-white">
          !
        </span>
      ) : null}
    </button>
  );
}

/**
 * Kartu sinkron — port `KartuSinkron` Android: status antrean, waktu sinkron
 * terakhir, pesan hasil terakhir, dan tombol "Sinkron sekarang". Bila
 * `onBukaStatus` diberikan, mengetuk kartu membuka layar Status Sinkronisasi.
 */
export function KartuSinkron({ onBukaStatus }: { onBukaStatus?: () => void }) {
  useVersiData();
  const status = useStatusSinkron();
  const tertunda = dataLokal.outbox.filter((e) => e.statusSync === 'tertunda').length;
  const r = ringkasStatusSinkron({ sedang: status.sedang, galat: status.galat, jumlahTertunda: tertunda });
  const terakhir = dataLokal.pullAt;

  const isi = (
    <>
      <div className="flex items-center gap-3">
        <span className={r.keadaan === 'gagal' ? 'text-red-600' : 'text-brand-700'}>
          {r.keadaan === 'menyinkron' ? (
            <span className="animate-spin">
              <IkonPutar className="h-8 w-8" />
            </span>
          ) : r.keadaan === 'sinkron' ? (
            <IkonAwanCek className="h-8 w-8" />
          ) : (
            <IkonPutar className="h-8 w-8" />
          )}
        </span>
        <div className="min-w-0 flex-1">
          <p className="text-base font-bold text-slate-900">{r.label}</p>
          <p className="text-sm text-slate-600">
            {terakhir ? `Sinkron terakhir: ${labelRelatif(terakhir)}` : 'Belum pernah sinkron'}
          </p>
        </div>
        {onBukaStatus ? <span className="text-2xl text-slate-400">›</span> : null}
      </div>
      {status.pesan ? (
        <p
          className={`mt-3 rounded-lg px-3 py-2 text-sm ring-1 ${
            status.galat
              ? 'bg-red-50 text-red-800 ring-red-200'
              : 'bg-amber-50 text-amber-900 ring-amber-200'
          }`}
        >
          {status.pesan}
        </p>
      ) : null}
      <button
        type="button"
        disabled={status.sedang}
        onClick={(e) => {
          e.stopPropagation();
          void sinkronSekarang();
        }}
        className="mt-3 flex min-h-[52px] w-full items-center justify-center gap-2 rounded-xl border border-slate-300 bg-white px-5 text-base font-semibold text-slate-800 active:bg-slate-100 disabled:opacity-50"
      >
        {status.sedang ? 'Menyinkronkan…' : 'Sinkron sekarang'}
      </button>
    </>
  );

  if (!onBukaStatus) return <Kartu>{isi}</Kartu>;
  return (
    <Kartu className="cursor-pointer" >
      <div
        role="button"
        tabIndex={0}
        aria-label="Buka status sinkronisasi"
        onClick={onBukaStatus}
        onKeyDown={(e) => {
          if (e.key === 'Enter') onBukaStatus();
        }}
      >
        {isi}
      </div>
    </Kartu>
  );
}
