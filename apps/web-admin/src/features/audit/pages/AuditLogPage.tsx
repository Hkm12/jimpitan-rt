import { Fragment, useState } from 'react';
import { keepPreviousData, useQuery } from '@tanstack/react-query';
import { InputCari } from '@/components/InputCari';
import { Badge } from '@/components/ui/Badge';
import { Card } from '@/components/ui/Card';
import { Input, Select } from '@/components/ui/Input';
import { PageHeader } from '@/components/ui/PageHeader';
import { Pagination } from '@/components/ui/Pagination';
import { Memuat } from '@/components/ui/Spinner';
import { BarFilter, ItemFilter, KeadaanGalat } from '@/components/ui/States';
import { useFilterUrl } from '@/hooks/useFilterUrl';
import { cn } from '@/lib/cn';
import { formatWaktu } from '@/lib/format';
import { DAFTAR_ENTITAS, daftarAudit, kunciAudit } from '../api';
import { DiffData } from '../components/DiffData';

export default function AuditLogPage() {
  const { filter, halaman, atur } = useFilterUrl({ aksi: '', entitas: '', entitas_id: '', dari: '', sampai: '' });
  const [buka, setBuka] = useState<number | null>(null);
  const param = { ...filter, halaman, per_halaman: 50 };
  const { data, isPending, error, refetch } = useQuery({
    queryKey: kunciAudit(param),
    queryFn: () => daftarAudit(param),
    placeholderData: keepPreviousData,
  });

  return (
    <>
      <PageHeader judul="Audit Log" deskripsi="Catatan semua perubahan data (hanya baca, tidak dapat diubah atau dihapus)." />
      <Card>
        <BarFilter>
          <ItemFilter label="Aksi (awalan)" lebar="w-full sm:w-48">
            <InputCari nilai={filter.aksi} onCari={(aksi) => atur({ aksi })} placeholder="mis. kas. atau rumah.ubah" />
          </ItemFilter>
          <ItemFilter label="Entitas">
            <Select value={filter.entitas} onChange={(e) => atur({ entitas: e.target.value })}>
              <option value="">Semua entitas</option>
              {DAFTAR_ENTITAS.map((e) => (
                <option key={e} value={e}>
                  {e}
                </option>
              ))}
            </Select>
          </ItemFilter>
          <ItemFilter label="Dari tanggal" lebar="w-[calc(50%-6px)] sm:w-40">
            <Input type="date" value={filter.dari} onChange={(e) => atur({ dari: e.target.value })} />
          </ItemFilter>
          <ItemFilter label="Sampai tanggal" lebar="w-[calc(50%-6px)] sm:w-40">
            <Input type="date" value={filter.sampai} onChange={(e) => atur({ sampai: e.target.value })} />
          </ItemFilter>
          {filter.entitas_id && (
            <button type="button" className="pb-2.5 text-xs text-brand-700 hover:underline" onClick={() => atur({ entitas_id: '' })}>
              Hapus filter ID {filter.entitas_id.slice(0, 8)}… ×
            </button>
          )}
        </BarFilter>
        {error ? (
          <div className="p-4">
            <KeadaanGalat galat={error} onUlang={() => void refetch()} />
          </div>
        ) : isPending ? (
          <Memuat />
        ) : (
          <div className="relative overflow-x-auto">
            <table className="min-w-full divide-y divide-slate-200 text-sm">
              <thead className="bg-slate-50 text-left text-xs font-semibold tracking-wide text-slate-600 uppercase">
                <tr>
                  <th className="px-3 py-2">Waktu</th>
                  <th className="px-3 py-2">Pelaku</th>
                  <th className="px-3 py-2">Aksi</th>
                  <th className="px-3 py-2">Entitas</th>
                  <th className="hidden px-3 py-2 md:table-cell">IP</th>
                  <th className="px-3 py-2">
                    <span className="sr-only">Detail</span>
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 bg-white">
                {data.data.length === 0 && (
                  <tr>
                    <td colSpan={6} className="px-3 py-10 text-center text-slate-500">
                      Tidak ada catatan.
                    </td>
                  </tr>
                )}
                {data.data.map((l) => (
                  <Fragment key={l.id}>
                    <tr className={cn('align-top hover:bg-slate-50', buka === l.id && 'bg-slate-50')}>
                      <td className="px-3 py-2 whitespace-nowrap">{formatWaktu(l.created_at)}</td>
                      <td className="px-3 py-2">
                        {l.pelaku ? (
                          <span>
                            {l.pelaku.nama} <span className="text-xs text-slate-500">({l.pelaku.peran === 'super_admin' ? 'admin' : 'petugas'})</span>
                          </span>
                        ) : (
                          <span className="text-slate-400">Sistem</span>
                        )}
                      </td>
                      <td className="px-3 py-2">
                        <Badge nada="biru">{l.aksi}</Badge>
                      </td>
                      <td className="px-3 py-2">
                        <span>{l.entitas}</span>
                        {l.entitas_id && (
                          <button
                            type="button"
                            className="block font-mono text-xs text-slate-500 hover:text-brand-700 hover:underline"
                            onClick={() => atur({ entitas_id: l.entitas_id ?? '', entitas: l.entitas })}
                            title="Tampilkan semua log entitas ini"
                          >
                            {l.entitas_id.length > 12 ? `${l.entitas_id.slice(0, 8)}…` : l.entitas_id}
                          </button>
                        )}
                      </td>
                      <td className="hidden px-3 py-2 font-mono text-xs text-slate-500 md:table-cell">{l.ip ?? '-'}</td>
                      <td className="px-3 py-2 text-right">
                        <button type="button" className="text-xs font-medium text-brand-700 hover:underline" onClick={() => setBuka(buka === l.id ? null : l.id)} aria-expanded={buka === l.id}>
                          {buka === l.id ? 'Tutup' : 'Detail'}
                        </button>
                      </td>
                    </tr>
                    {buka === l.id && (
                      <tr className="bg-slate-50">
                        <td colSpan={6} className="px-3 pb-3">
                          <DiffData lama={l.data_lama} baru={l.data_baru} />
                          {l.user_agent && <p className="mt-2 text-xs break-all text-slate-400">{l.user_agent}</p>}
                        </td>
                      </tr>
                    )}
                  </Fragment>
                ))}
              </tbody>
            </table>
          </div>
        )}
        <Pagination meta={data?.meta} onHalaman={(h) => atur({ halaman: h })} />
      </Card>
    </>
  );
}
