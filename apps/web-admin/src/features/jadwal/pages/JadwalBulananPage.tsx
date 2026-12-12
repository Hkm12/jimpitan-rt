import { useMemo, useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { Alert } from '@/components/ui/Alert';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { Field } from '@/components/ui/Field';
import { Input, Select } from '@/components/ui/Input';
import { PageHeader } from '@/components/ui/PageHeader';
import { Memuat } from '@/components/ui/Spinner';
import { KeadaanGalat } from '@/components/ui/States';
import { useToast } from '@/components/ui/toast-context';
import { cn } from '@/lib/cn';
import { formatTanggalPanjang, hariIniWib } from '@/lib/format';
import { keApiError } from '@/lib/http';
import { generateBulanan, gridBulanan, kunciJadwal } from '../api';
import type { BarisSabtu, GridBulanan, HasilGenerateBulanan, PilihanSel, ZonaWizard } from '../types';

const fmtBulan = new Intl.DateTimeFormat('id-ID', { month: 'long', year: 'numeric', timeZone: 'UTC' });

function labelBulan(nilai: string): string {
  const [t, b] = nilai.split('-').map(Number);
  return fmtBulan.format(new Date(Date.UTC(t, b - 1, 1)));
}

/** 12 pilihan bulan mulai bulan berjalan (wizard hanya melayani bulan berjalan + mendatang). */
function pilihanBulan(): string[] {
  const [t, b] = hariIniWib().slice(0, 7).split('-').map(Number);
  return Array.from({ length: 12 }, (_, i) => {
    const total = t * 12 + (b - 1) + i;
    return `${Math.floor(total / 12)}-${String((total % 12) + 1).padStart(2, '0')}`;
  });
}

const kunciSel = (tanggal: string, zonaId: string) => `${tanggal}|${zonaId}`;

/** Alasan sel terkunci (null = boleh diisi). Sabtu terjadwal tidak pernah ditimpa wizard. */
function alasanTerkunci(baris: BarisSabtu, zonaId: string): string | null {
  if (baris.sudah_lewat) return 'Sudah lewat';
  if (baris.periode?.status === 'ditutup') return `Periode ${baris.periode.kode} sudah ditutup`;
  if ((baris.terjadwal[zonaId]?.length ?? 0) > 0) return 'Sudah terjadwal';
  return null;
}

export default function JadwalBulananPage() {
  const bulanPilihan = useMemo(() => pilihanBulan(), []);
  const [bulan, setBulan] = useState(bulanPilihan[0]);
  const [pilihan, setPilihan] = useState<Record<string, string[]>>({});
  const [jamMulai, setJamMulai] = useState('19:30');
  const [jamSelesai, setJamSelesai] = useState('22:00');
  const [hasil, setHasil] = useState<HasilGenerateBulanan | null>(null);
  const [galatKirim, setGalatKirim] = useState<string | null>(null);
  const [mengirim, setMengirim] = useState(false);
  const qc = useQueryClient();
  const toast = useToast();

  const gridQ = useQuery({ queryKey: kunciJadwal.bulanan(bulan), queryFn: () => gridBulanan(bulan) });
  const grid: GridBulanan | undefined = gridQ.data;

  const namaPetugas = useMemo(() => {
    const peta = new Map<string, string>();
    for (const z of grid?.zona ?? []) for (const p of z.pool) peta.set(p.id, `${p.nama ?? '-'} (${p.kode_petugas})`);
    for (const s of grid?.sabtu ?? [])
      for (const daftar of Object.values(s.terjadwal)) for (const t of daftar) if (!peta.has(t.petugas_id)) peta.set(t.petugas_id, `${t.nama ?? '-'} (${t.kode_petugas ?? '-'})`);
    return peta;
  }, [grid]);

  const namaZona = useMemo(() => new Map((grid?.zona ?? []).map((z) => [z.id, z.nama])), [grid]);

  const ringkasan = useMemo(() => {
    let dipilih = 0;
    let sabtuTerisi = 0;
    let periodeBaru = 0;
    let periodeDipakai = 0;
    let sabtuLibur = 0;
    for (const s of grid?.sabtu ?? []) {
      let isiBaris = 0;
      for (const z of grid?.zona ?? []) {
        if (alasanTerkunci(s, z.id) === null) isiBaris += pilihan[kunciSel(s.tanggal, z.id)]?.length ?? 0;
      }
      dipilih += isiBaris;
      const sudahAda = Object.values(s.terjadwal).some((d) => d.length > 0);
      if (isiBaris > 0) {
        sabtuTerisi++;
        if (s.periode) periodeDipakai++;
        else periodeBaru++;
      } else if (!sudahAda && !s.sudah_lewat) {
        sabtuLibur++;
      }
    }
    return { dipilih, sabtuTerisi, periodeBaru, periodeDipakai, sabtuLibur };
  }, [grid, pilihan]);

  const ubahPilihan = (tanggal: string, zonaId: string, petugasId: string, dicentang: boolean) => {
    const k = kunciSel(tanggal, zonaId);
    setPilihan((lama) => {
      const sekarang = lama[k] ?? [];
      const berikut = dicentang ? [...sekarang, petugasId] : sekarang.filter((id) => id !== petugasId);
      return { ...lama, [k]: berikut };
    });
  };

  /** Salin pilihan Sabtu sebelumnya ke baris ini (baris pertama: dari Sabtu terakhir sebelum bulan ini). */
  const salinKe = (indeks: number) => {
    if (!grid) return;
    const target = grid.sabtu[indeks];
    setPilihan((lama) => {
      const berikut = { ...lama };
      for (const z of grid.zona) {
        if (alasanTerkunci(target, z.id) !== null) continue;
        let sumber: string[];
        if (indeks === 0) {
          sumber = (grid.sabtu_sebelumnya?.terjadwal[z.id] ?? []).map((t) => t.petugas_id);
        } else {
          sumber = lama[kunciSel(grid.sabtu[indeks - 1].tanggal, z.id)] ?? [];
        }
        const poolIds = new Set(z.pool.map((p) => p.id));
        berikut[kunciSel(target.tanggal, z.id)] = sumber.filter((id) => poolIds.has(id));
      }
      return berikut;
    });
  };

  const gantiBulan = (nilai: string) => {
    setBulan(nilai);
    setPilihan({});
    setHasil(null);
    setGalatKirim(null);
  };

  const generate = async () => {
    if (!grid) return;
    const sel: PilihanSel[] = [];
    for (const s of grid.sabtu)
      for (const z of grid.zona) {
        const ids = pilihan[kunciSel(s.tanggal, z.id)] ?? [];
        if (ids.length > 0 && alasanTerkunci(s, z.id) === null) sel.push({ tanggal: s.tanggal, zona_id: z.id, petugas_ids: ids });
      }
    setMengirim(true);
    setGalatKirim(null);
    try {
      const h = await generateBulanan(bulan, jamMulai || null, jamSelesai || null, sel);
      setHasil(h);
      setPilihan({});
      await qc.invalidateQueries({ queryKey: kunciJadwal.semua });
      toast(`Jadwal bulanan dibuat: ${h.dibuat.length} jadwal, ${h.dilewati.length} dilewati.`);
    } catch (err) {
      setGalatKirim(keApiError(err).pesan);
    } finally {
      setMengirim(false);
    }
  };

  return (
    <>
      <PageHeader
        judul="Jadwalkan 1 Bulan"
        deskripsi="Isi petugas untuk semua Sabtu dalam satu bulan sekaligus, per zona dari pool zona permanennya. Jadwal hasil generate sama seperti jadwal biasa dan dapat diubah lewat halaman Jadwal. Tidak ada push saat generate — petugas diingatkan pada hari tugasnya pukul 08:00."
      />

      <Card className="mb-4">
        <div className="flex flex-wrap items-end gap-3 px-4 py-3">
          <Field label="Bulan">
            <Select value={bulan} onChange={(e) => gantiBulan(e.target.value)} className="w-56">
              {bulanPilihan.map((b) => (
                <option key={b} value={b}>
                  {labelBulan(b)}
                </option>
              ))}
            </Select>
          </Field>
          <Field label="Jam mulai (seragam sebulan)">
            <Input type="time" value={jamMulai} onChange={(e) => setJamMulai(e.target.value)} className="w-36" />
          </Field>
          <Field label="Jam selesai">
            <Input type="time" value={jamSelesai} onChange={(e) => setJamSelesai(e.target.value)} className="w-36" />
          </Field>
          <div className="ml-auto pb-1">
            <Button onClick={generate} memuat={mengirim} disabled={!grid || ringkasan.dipilih === 0}>
              Buat jadwal bulan ini
            </Button>
          </div>
        </div>
        <div className="border-t border-slate-100 px-4 py-3 text-sm text-slate-600">
          <strong className="text-slate-800">Ringkasan:</strong> {ringkasan.dipilih} jadwal akan dibuat untuk {ringkasan.sabtuTerisi} Sabtu
          {' · '}periode baru {ringkasan.periodeBaru}, periode dipakai ulang {ringkasan.periodeDipakai}
          {' · '}
          {ringkasan.sabtuLibur} Sabtu kosong (libur, tidak dibuatkan apa pun).
        </div>
        {galatKirim && (
          <div className="px-4 pb-3">
            <Alert nada="galat">{galatKirim}</Alert>
          </div>
        )}
      </Card>

      {hasil && (
        <Card className="mb-4">
          <div className="px-4 py-3">
            <h2 className="text-sm font-semibold text-slate-800">Hasil generate {labelBulan(hasil.bulan)}</h2>
            <p className="mt-1 text-sm text-slate-600">
              {hasil.dibuat.length} jadwal dibuat · {hasil.dilewati.length} dilewati · periode baru {hasil.periode_baru}, periode dipakai ulang{' '}
              {hasil.periode_dipakai_ulang}.
            </p>
            {hasil.dilewati.length > 0 && (
              <ul className="mt-2 list-disc space-y-1 pl-5 text-sm text-amber-800">
                {hasil.dilewati.map((d, i) => (
                  <li key={i}>
                    {formatTanggalPanjang(d.tanggal)}
                    {d.zona_id ? ` · ${namaZona.get(d.zona_id) ?? ''}` : ''}
                    {d.petugas_id ? ` · ${namaPetugas.get(d.petugas_id) ?? d.petugas_id}` : ''} — {d.alasan}
                  </li>
                ))}
              </ul>
            )}
          </div>
        </Card>
      )}

      {gridQ.error ? (
        <KeadaanGalat galat={gridQ.error} onUlang={() => void gridQ.refetch()} />
      ) : gridQ.isPending || !grid ? (
        <Memuat />
      ) : (
        <Card>
          <div className="relative overflow-x-auto">
            <table className="w-full min-w-[900px] border-collapse text-sm">
              <thead>
                <tr className="bg-slate-50">
                  <th className="w-52 border-b border-slate-200 px-3 py-2 text-left text-xs font-semibold text-slate-600 uppercase">Sabtu</th>
                  {grid.zona.map((z) => (
                    <th key={z.id} className="border-b border-l border-slate-200 px-3 py-2 text-left text-xs font-semibold text-slate-600 uppercase">
                      {z.nama}
                      <span className="block font-normal normal-case text-slate-400">{z.pool.length} petugas di pool</span>
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {grid.sabtu.map((s, i) => (
                  <tr key={s.tanggal} className="align-top">
                    <th scope="row" className="border-b border-slate-100 px-3 py-2 text-left font-normal">
                      <span className="block font-medium text-slate-900">{formatTanggalPanjang(s.tanggal)}</span>
                      <span className="text-xs text-slate-500">
                        {s.periode ? `Periode ${s.periode.kode}${s.periode.status === 'ditutup' ? ' (ditutup)' : ''}` : 'Periode belum ada (dibuat saat generate)'}
                      </span>
                      <span className="mt-2 block">
                        <Button varian="secondary" ukuran="sm" onClick={() => salinKe(i)}>
                          {i === 0 ? 'Salin dari Sabtu terakhir sebelumnya' : 'Salin dari Sabtu sebelumnya'}
                        </Button>
                      </span>
                    </th>
                    {grid.zona.map((z) => (
                      <SelZona
                        key={z.id}
                        baris={s}
                        zona={z}
                        terpilih={pilihan[kunciSel(s.tanggal, z.id)] ?? []}
                        onUbah={(petugasId, dicentang) => ubahPilihan(s.tanggal, z.id, petugasId, dicentang)}
                      />
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Card>
      )}
    </>
  );
}

function SelZona({
  baris,
  zona,
  terpilih,
  onUbah,
}: {
  baris: BarisSabtu;
  zona: ZonaWizard;
  terpilih: string[];
  onUbah: (petugasId: string, dicentang: boolean) => void;
}) {
  const alasan = alasanTerkunci(baris, zona.id);
  if (alasan !== null) {
    const sudah = baris.terjadwal[zona.id] ?? [];
    return (
      <td className="border-b border-l border-slate-100 bg-slate-50 px-3 py-2">
        <span className="text-xs font-medium text-slate-500">{alasan}</span>
        {sudah.length > 0 && (
          <ul className="mt-1 space-y-0.5 text-sm text-slate-500">
            {sudah.map((t) => (
              <li key={t.petugas_id}>
                {t.nama ?? '-'} <span className="text-xs">({t.kode_petugas ?? '-'})</span>
              </li>
            ))}
          </ul>
        )}
      </td>
    );
  }
  if (zona.pool.length === 0) {
    return (
      <td className="border-b border-l border-slate-100 px-3 py-2 text-sm text-slate-400">
        Belum ada petugas di zona ini. Tetapkan penempatan zona permanen petugas di menu Petugas.
      </td>
    );
  }
  return (
    <td className={cn('border-b border-l border-slate-100 px-3 py-2')}>
      <div className="space-y-1.5">
        {zona.pool.map((p) => (
          <label key={p.id} className="flex cursor-pointer items-center gap-2 text-sm text-slate-700">
            <input
              type="checkbox"
              className="h-4 w-4 rounded border-slate-300 text-brand-700 accent-brand-700"
              checked={terpilih.includes(p.id)}
              onChange={(e) => onUbah(p.id, e.target.checked)}
            />
            <span>
              {p.nama ?? '-'} <span className="text-xs text-slate-400">({p.kode_petugas})</span>
            </span>
            {p.ketua && <Badge nada="teal">Ketua</Badge>}
          </label>
        ))}
      </div>
    </td>
  );
}
