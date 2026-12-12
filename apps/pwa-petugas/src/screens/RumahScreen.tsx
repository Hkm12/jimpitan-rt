import { useState } from 'react';
import { RekapBulananView } from '@/screens/RekapBulananView';
import { ZonaSayaView } from '@/screens/ZonaSayaView';

/**
 * Tab Rumah dengan dua tampilan: "Rekap Bulanan" — tabel posisi bulanan
 * RESMI semua zona dari server, hanya-lihat (Kunci Zona Permanen,
 * 2026-12-09; menggantikan daftar "Tugas Malam Ini" — jalur catat manual
 * tetap ada lewat form kode rumah di layar Scan); "Zona Saya" — posisi
 * bulanan RESMI zona regu sendiri dari server (tidak berubah).
 */
export function RumahScreen() {
  const [tampilan, setTampilan] = useState<'rekap' | 'zona'>('rekap');
  return (
    <div className="layar-masuk space-y-3">
      <div className="flex gap-2" role="tablist" aria-label="Tampilan rumah">
        {(
          [
            ['rekap', 'Rekap Bulanan'],
            ['zona', 'Zona Saya'],
          ] as const
        ).map(([nilai, label]) => (
          <button
            key={nilai}
            type="button"
            role="tab"
            aria-selected={tampilan === nilai}
            onClick={() => setTampilan(nilai)}
            className={`min-h-[44px] flex-1 rounded-full px-3 text-sm font-semibold ring-1 ${
              tampilan === nilai ? 'bg-brand-600 text-white ring-brand-600' : 'bg-white text-slate-700 ring-slate-300'
            }`}
          >
            {label}
          </button>
        ))}
      </div>
      {tampilan === 'zona' ? <ZonaSayaView /> : <RekapBulananView />}
    </div>
  );
}
