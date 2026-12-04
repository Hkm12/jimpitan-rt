import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { gerakDikurangi } from '@/hooks/useCountUp';
import { formatAngka, formatRupiah } from '@/lib/format';
import type { DataDashboard } from '../types';

const WARNA = '#0f766e';

function ringkasRupiah(n: number): string {
  if (n >= 1_000_000) return `${(n / 1_000_000).toLocaleString('id-ID', { maximumFractionDigits: 1 })} jt`;
  if (n >= 1_000) return `${(n / 1_000).toLocaleString('id-ID', { maximumFractionDigits: 1 })} rb`;
  return String(n);
}

type IsiTooltip = { active?: boolean; payload?: Array<{ payload: DataDashboard['tren'][number] }> };

function KotakTooltip({ active, payload }: IsiTooltip) {
  if (!active || !payload?.length) return null;
  const d = payload[0].payload;
  return (
    <div className="rounded-md border border-slate-200 bg-white px-3 py-2 text-xs shadow-md">
      <p className="font-semibold text-slate-800">{d.kode}</p>
      <p className="text-slate-600">
        Terkumpul: <span className="font-medium text-slate-900">{formatRupiah(d.total_diterima)}</span>
      </p>
      <p className="text-slate-600">
        Rumah tercatat: <span className="font-medium text-slate-900">{formatAngka(d.rumah_tercatat)}</span>
      </p>
    </div>
  );
}

/** Tren jimpitan terkumpul 8 periode terakhir (satu seri, satu sumbu). */
export function GrafikTren({ data }: { data: DataDashboard['tren'] }) {
  if (data.length === 0) return <p className="py-10 text-center text-sm text-slate-500">Belum ada data periode.</p>;
  return (
    <div>
      <div className="h-64 w-full" role="img" aria-label="Grafik batang total jimpitan terkumpul per periode">
        <ResponsiveContainer width="100%" height="100%">
          <BarChart data={data} margin={{ top: 8, right: 8, left: 0, bottom: 0 }} barCategoryGap="28%">
            <CartesianGrid vertical={false} stroke="#e2e8f0" />
            <XAxis dataKey="kode" tickLine={false} axisLine={{ stroke: '#cbd5e1' }} tick={{ fontSize: 11, fill: '#64748b' }} tickFormatter={(k: string) => k.replace(/^\d{4}-/, '')} />
            <YAxis tickLine={false} axisLine={false} tick={{ fontSize: 11, fill: '#64748b' }} tickFormatter={ringkasRupiah} width={48} />
            <Tooltip content={<KotakTooltip />} cursor={{ fill: '#f1f5f9' }} />
            <Bar dataKey="total_diterima" name="Terkumpul" fill={WARNA} radius={[4, 4, 0, 0]} maxBarSize={36} isAnimationActive={!gerakDikurangi()} animationDuration={600} animationEasing="ease-out" />
          </BarChart>
        </ResponsiveContainer>
      </div>
      <details className="mt-2 text-xs text-slate-600">
        <summary className="cursor-pointer select-none text-slate-500 hover:text-slate-700">Lihat sebagai tabel</summary>
        <table className="mt-2 w-full">
          <thead>
            <tr className="text-left text-slate-500">
              <th className="py-1 font-medium">Periode</th>
              <th className="py-1 text-right font-medium">Rumah tercatat</th>
              <th className="py-1 text-right font-medium">Terkumpul</th>
            </tr>
          </thead>
          <tbody>
            {data.map((d) => (
              <tr key={d.kode} className="border-t border-slate-100">
                <td className="py-1">{d.kode}</td>
                <td className="angka py-1">{formatAngka(d.rumah_tercatat)}</td>
                <td className="angka py-1">{formatRupiah(d.total_diterima)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </details>
    </div>
  );
}
