/** Menampilkan data_lama vs data_baru per kunci; nilai yang berubah disorot. */
export function DiffData({ lama, baru }: { lama: Record<string, unknown> | null; baru: Record<string, unknown> | null }) {
  const kunci = [...new Set([...Object.keys(lama ?? {}), ...Object.keys(baru ?? {})])].sort();
  if (kunci.length === 0) return <p className="text-xs text-slate-500">Tidak ada data perubahan.</p>;
  const tampil = (v: unknown) => (v === undefined ? '—' : typeof v === 'string' ? v : JSON.stringify(v));
  return (
    <div className="relative overflow-x-auto">
      <table className="w-full text-xs">
        <thead>
          <tr className="text-left text-slate-500">
            <th className="w-48 py-1 pr-3 font-medium">Kolom</th>
            <th className="py-1 pr-3 font-medium">Data lama</th>
            <th className="py-1 font-medium">Data baru</th>
          </tr>
        </thead>
        <tbody>
          {kunci.map((k) => {
            const a = lama?.[k];
            const b = baru?.[k];
            const beda = JSON.stringify(a) !== JSON.stringify(b);
            return (
              <tr key={k} className="border-t border-slate-100 align-top">
                <td className="py-1 pr-3 font-mono text-slate-600">{k}</td>
                <td className={`py-1 pr-3 font-mono break-all ${beda && lama ? 'bg-red-50 text-red-800' : 'text-slate-600'}`}>{lama ? tampil(a) : '—'}</td>
                <td className={`py-1 font-mono break-all ${beda && baru ? 'bg-emerald-50 text-emerald-800' : 'text-slate-600'}`}>{baru ? tampil(b) : '—'}</td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}
