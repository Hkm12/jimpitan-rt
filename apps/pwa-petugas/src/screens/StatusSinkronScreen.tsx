import { KartuSinkron } from '@/components/IndikatorSinkron';
import { labelRelatif } from '@/lib/format';
import { dataLokal, useVersiData } from '@/lib/store';
import { judulEntriOutbox, rincianAntrean } from '@/lib/statusSinkron';
import { useStatusSinkron } from '@/lib/sync';
import { Kartu, Lencana } from '@/components/ui';

/**
 * Status Sinkronisasi (AP-09) — port `StatusSinkronScreen` Android:
 * kartu sinkron, hasil putaran terakhir, dan rincian antrean outbox
 * (waktu dibuat, jumlah percobaan, pesan galat terakhir per entri).
 */
export function StatusSinkronScreen({ onKembali }: { onKembali: () => void }) {
  useVersiData();
  const status = useStatusSinkron();
  const outbox = dataLokal.outbox;
  const rincian = rincianAntrean(outbox);

  return (
    <div className="layar-masuk space-y-4">
      <button
        type="button"
        onClick={onKembali}
        className="min-h-[44px] text-base font-semibold text-brand-700"
      >
        ← Kembali
      </button>

      <KartuSinkron />

      {status.pesan ? (
        <p
          className={`rounded-xl px-4 py-3 text-base ring-1 ${
            status.galat
              ? 'bg-red-50 text-red-800 ring-red-200'
              : 'bg-amber-50 text-amber-900 ring-amber-200'
          }`}
          role="alert"
        >
          Hasil terakhir: {status.pesan}
        </p>
      ) : null}

      <section aria-label="Antrean data belum terkirim">
        <h2 className="mb-1 text-lg font-bold text-slate-900">Antrean data belum terkirim</h2>
        <p className="mb-2 text-sm text-slate-600">
          {rincian.total === 0
            ? 'Tidak ada antrean.'
            : `${rincian.tertunda} menunggu terkirim · ${rincian.konflik} konflik · ${rincian.ditolak} ditolak`}
        </p>
        <div className="space-y-2">
          {outbox.map((e) => (
            <Kartu key={e.id} className="py-3">
              <div className="flex items-start gap-2">
                <p className="flex-1 text-base font-semibold text-slate-900">{judulEntriOutbox(e)}</p>
                <Lencana
                  warna={e.statusSync === 'tertunda' ? 'kuning' : e.statusSync === 'konflik' ? 'biru' : 'merah'}
                >
                  {e.statusSync === 'tertunda'
                    ? 'Menunggu'
                    : e.statusSync === 'konflik'
                      ? 'Konflik'
                      : 'Ditolak'}
                </Lencana>
              </div>
              <p className="mt-1 text-sm whitespace-pre-line text-slate-600">
                {[
                  `Dibuat ${labelRelatif(e.dibuatAt)}`,
                  e.percobaan > 0 ? `Percobaan: ${e.percobaan}` : null,
                  e.pesanSync ? `Galat terakhir: ${e.pesanSync}` : null,
                ]
                  .filter(Boolean)
                  .join('\n')}
              </p>
            </Kartu>
          ))}
        </div>
      </section>
    </div>
  );
}
