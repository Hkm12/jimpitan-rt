import {
  namaBulanDepanLunas,
  namaBulanLunas,
  pecahanProgres,
  teksProgres,
} from '@/lib/aturan';
import { rupiah } from '@/lib/format';
import type { LunasPull } from '@/lib/types';

/**
 * Banner status lunas bulanan rumah di form pencatatan — setara BannerLunas Android:
 * - Lunas: banner hijau besar "SUDAH LUNAS — [bulan]" (+ status verifikasi Admin
 *   dan saldo bulan depan bila ada).
 * - Belum: kartu progres "RpX / RpTarget" dengan progress bar.
 */
export function BannerLunas({ status }: { status: LunasPull }) {
  if (status.lunas) {
    return (
      <div className="rounded-2xl bg-green-100 p-4 text-green-900 ring-1 ring-green-300">
        <p className="text-xl font-extrabold">✓ SUDAH LUNAS — {namaBulanLunas(status)}</p>
        <p className="mt-1 text-base">
          {status.terverifikasi
            ? 'Sudah diverifikasi Admin. Tagihan bulan ini selesai.'
            : `Sudah mencapai target ${rupiah(status.target)} (menunggu verifikasi Admin).`}
        </p>
        {status.saldo_bulan_depan > 0 ? (
          <p className="mt-1 text-base font-bold">
            Saldo {namaBulanDepanLunas(status)}: {rupiah(status.saldo_bulan_depan)}
          </p>
        ) : null}
        <p className="mt-1 text-sm">
          Pembayaran baru akan dicatat untuk {namaBulanDepanLunas(status)}.
        </p>
      </div>
    );
  }

  const persen = Math.round(pecahanProgres(status) * 100);
  return (
    <div className="rounded-2xl bg-white p-4 ring-1 ring-slate-200">
      <div className="flex items-baseline justify-between">
        <p className="text-base font-semibold text-slate-800">
          Jimpitan {namaBulanLunas(status)}
        </p>
        <p className="text-base font-bold text-slate-800">{persen}%</p>
      </div>
      <p className="mt-1 text-2xl font-bold text-slate-900">{teksProgres(status)}</p>
      <div
        className="mt-2.5 h-3 overflow-hidden rounded-full bg-slate-200"
        role="progressbar"
        aria-valuenow={persen}
        aria-valuemin={0}
        aria-valuemax={100}
        aria-label={`Progres jimpitan ${namaBulanLunas(status)}`}
      >
        <div
          className="h-full rounded-full bg-brand-500 transition-[width] duration-500"
          style={{ width: `${persen}%` }}
        />
      </div>
      {status.saldo_awal > 0 ? (
        <p className="mt-2 text-sm text-slate-600">
          Termasuk saldo bulan lalu {rupiah(status.saldo_awal)}.
        </p>
      ) : null}
    </div>
  );
}

/** Lencana lunas ringkas untuk daftar rumah. */
export function LencanaLunas({ status }: { status: LunasPull | undefined }) {
  if (!status) return null;
  if (status.lunas) {
    return (
      <span className="inline-flex items-center gap-1 rounded-full bg-green-100 px-2.5 py-1 text-xs font-bold text-green-800 ring-1 ring-green-300">
        ✓ Lunas{status.terverifikasi ? ' terverifikasi' : ''}
      </span>
    );
  }
  return (
    <span className="inline-flex items-center gap-1 rounded-full bg-slate-100 px-2.5 py-1 text-xs font-semibold text-slate-700 ring-1 ring-slate-300">
      {teksProgres(status)}
    </span>
  );
}
