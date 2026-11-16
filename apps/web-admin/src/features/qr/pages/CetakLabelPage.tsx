import { useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { Link, useSearchParams } from 'react-router';
import { Alert } from '@/components/ui/Alert';
import { Button } from '@/components/ui/Button';
import { Checkbox, Select } from '@/components/ui/Input';
import { Memuat } from '@/components/ui/Spinner';
import { ItemFilter, KeadaanGalat, KeadaanKosong } from '@/components/ui/States';
import { useToast } from '@/components/ui/toast-context';
import { keApiError } from '@/lib/http';
import { formatAngka } from '@/lib/format';
import { useZona } from '@/features/rumah/api';
import { ambilLabel, kunciQr, tandaiDicetak } from '../api';
import { KartuLabel } from '../components/KartuLabel';
import { qrKeDataUrl } from '../lib';

/**
 * Halaman cetak label QR (A-98). QR dirender di browser lalu dicetak lewat dialog cetak
 * (A4, 3 kolom). Pilih "Simpan sebagai PDF" bila ingin berkas PDF.
 */
export default function CetakLabelPage() {
  const [params, setParams] = useSearchParams();
  const zonaId = params.get('zona_id') ?? '';
  const belumDicetak = params.get('belum_dicetak') === '1';
  const rumahId = (params.get('rumah') ?? '').split(',').filter(Boolean);
  const { data: zona } = useZona();
  const qc = useQueryClient();
  const toast = useToast();
  const [sudahCetak, setSudahCetak] = useState(false);
  const [menandai, setMenandai] = useState(false);
  const [galat, setGalat] = useState<string | null>(null);

  const filter = { zona_id: zonaId || undefined, belum_dicetak: belumDicetak || undefined, rumah_id: rumahId.length ? rumahId : undefined };
  const labelQ = useQuery({ queryKey: kunciQr.label(filter), queryFn: () => ambilLabel(filter) });
  const gambarQ = useQuery({
    queryKey: ['qr', 'gambar', labelQ.data?.label.map((l) => l.qr_id).join(',') ?? ''],
    queryFn: async () => {
      const daftar = labelQ.data?.label ?? [];
      const hasil = await Promise.all(daftar.map(async (l) => [l.qr_id, await qrKeDataUrl(l.isi_qr)] as const));
      return Object.fromEntries(hasil) as Record<string, string>;
    },
    enabled: Boolean(labelQ.data),
    staleTime: Infinity,
  });

  const atur = (kunci: string, nilai: string) => {
    const baru = new URLSearchParams(params);
    if (nilai) baru.set(kunci, nilai);
    else baru.delete(kunci);
    setParams(baru, { replace: true });
    setSudahCetak(false);
  };

  const label = labelQ.data?.label ?? [];
  const siap = label.length > 0 && gambarQ.isSuccess;

  const cetak = () => {
    window.print();
    setSudahCetak(true);
  };

  const tandai = async () => {
    setMenandai(true);
    setGalat(null);
    try {
      const h = await tandaiDicetak(label.map((l) => l.qr_id));
      await qc.invalidateQueries({ queryKey: kunciQr.semua });
      await qc.invalidateQueries({ queryKey: ['rumah'] });
      toast(`${h.jumlah} label ditandai sudah dicetak.`);
      setSudahCetak(false);
    } catch (err) {
      setGalat(keApiError(err).pesan);
    } finally {
      setMenandai(false);
    }
  };

  return (
    <div className="min-h-screen bg-slate-100 print:bg-white">
      <div className="tanpa-cetak sticky top-0 z-10 border-b border-slate-200 bg-white px-4 py-3 shadow-xs">
        <div className="mx-auto flex max-w-[210mm] flex-wrap items-end gap-3">
          <div className="w-full sm:w-auto">
            <Link to="/qr" className="text-sm text-brand-700 hover:underline">
              ‹ Kembali ke QR Rumah
            </Link>
            <h1 className="text-lg font-semibold text-slate-900">Cetak Label QR</h1>
          </div>
          {rumahId.length === 0 ? (
            <>
              <ItemFilter label="Zona">
                <Select value={zonaId} onChange={(e) => atur('zona_id', e.target.value)}>
                  <option value="">Semua zona</option>
                  {zona?.map((z) => (
                    <option key={z.id} value={z.id}>
                      {z.nama}
                    </option>
                  ))}
                </Select>
              </ItemFilter>
              <Checkbox className="pb-2.5" label="Hanya yang belum dicetak" checked={belumDicetak} onChange={(e) => atur('belum_dicetak', e.target.checked ? '1' : '')} />
            </>
          ) : (
            <p className="pb-2.5 text-sm text-slate-600">
              {rumahId.length} rumah terpilih ·{' '}
              <button type="button" className="text-brand-700 hover:underline" onClick={() => atur('rumah', '')}>
                tampilkan semua
              </button>
            </p>
          )}
          <div className="ml-auto flex flex-wrap gap-2">
            <Button varian="secondary" onClick={tandai} memuat={menandai} disabled={label.length === 0}>
              Tandai sudah dicetak ({formatAngka(label.length)})
            </Button>
            <Button onClick={cetak} disabled={!siap}>
              Cetak / Simpan PDF
            </Button>
          </div>
        </div>
        <div className="mx-auto mt-2 max-w-[210mm] space-y-2">
          {galat && <Alert nada="galat">{galat}</Alert>}
          {sudahCetak && (
            <Alert nada="info">
              Sudah selesai mencetak? Klik <strong>Tandai sudah dicetak</strong> agar label ini tidak muncul lagi pada filter “belum dicetak”.
            </Alert>
          )}
        </div>
      </div>

      <main className="mx-auto max-w-[210mm] p-4 print:p-0">
        {labelQ.isPending ? (
          <Memuat teks="Memuat data label…" />
        ) : labelQ.error ? (
          <KeadaanGalat galat={labelQ.error} onUlang={() => void labelQ.refetch()} />
        ) : label.length === 0 ? (
          <KeadaanKosong judul="Tidak ada label untuk dicetak">
            {belumDicetak ? 'Semua QR aktif sudah ditandai dicetak. Hapus centang “Hanya yang belum dicetak” untuk mencetak ulang.' : 'Belum ada QR aktif. Buat QR di halaman QR Rumah.'}
          </KeadaanKosong>
        ) : (
          <div className="area-cetak rounded-lg bg-white p-[8mm] shadow-sm print:shadow-none">
            <p className="tanpa-cetak mb-3 text-xs text-slate-500">
              {formatAngka(label.length)} label · Kertas A4, 3 kolom. Gunting mengikuti garis putus-putus.
            </p>
            <div className="lembar-label">
              {label.map((l) => (
                <KartuLabel key={l.qr_id} label={l} gambar={gambarQ.data?.[l.qr_id]} rt={labelQ.data.rt} />
              ))}
            </div>
          </div>
        )}
      </main>
    </div>
  );
}
