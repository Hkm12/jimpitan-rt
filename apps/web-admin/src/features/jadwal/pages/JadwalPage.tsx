import { useMemo, useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { Alert } from '@/components/ui/Alert';
import { Button, TombolLink } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { Checkbox } from '@/components/ui/Input';
import { Field } from '@/components/ui/Field';
import { Modal } from '@/components/ui/Modal';
import { PageHeader } from '@/components/ui/PageHeader';
import { Memuat } from '@/components/ui/Spinner';
import { ItemFilter, KeadaanGalat, KeadaanKosong } from '@/components/ui/States';
import { StatusBadge } from '@/components/ui/StatusBadge';
import { useToast } from '@/components/ui/toast-context';
import { useFilterUrl } from '@/hooks/useFilterUrl';
import { cn } from '@/lib/cn';
import { keApiError } from '@/lib/http';
import { formatHariPendek, hariIniWib, rentangTanggal } from '@/lib/format';
import { usePilihanPetugas } from '@/features/petugas/api';
import type { Petugas } from '@/features/petugas/types';
import { pilihPeriodeBerjalan, usePilihanPeriode } from '@/features/jimpitan/api';
import { PilihPeriode } from '@/features/jimpitan/components/PilihPeriode';
import { labelPeriode } from '@/features/jimpitan/lib';
import type { Periode } from '@/features/jimpitan/types';
import { jadwalPeriode, kunciJadwal, salinJadwal } from '../api';
import { FormJadwalModal, type TargetJadwal } from '../components/FormJadwalModal';
import type { Jadwal } from '../types';

function ModalSalin({ ke, daftar, onTutup }: { ke: Periode; daftar: Periode[]; onTutup: () => void }) {
  const lain = daftar.filter((p) => p.id !== ke.id);
  const [dari, setDari] = useState(lain.find((p) => p.tanggal_mulai < ke.tanggal_mulai)?.id ?? lain[0]?.id ?? '');
  const [memuat, setMemuat] = useState(false);
  const [galat, setGalat] = useState<string | null>(null);
  const qc = useQueryClient();
  const toast = useToast();

  const kirim = async () => {
    setMemuat(true);
    setGalat(null);
    try {
      const h = await salinJadwal(dari, ke.id);
      await qc.invalidateQueries({ queryKey: kunciJadwal.semua });
      toast(`${h.disalin} jadwal disalin, ${h.dilewati} dilewati (bentrok/petugas nonaktif).`);
      onTutup();
    } catch (err) {
      const g = keApiError(err);
      setGalat(g.galatField('dari_periode_id') ?? g.pesan);
    } finally {
      setMemuat(false);
    }
  };

  return (
    <div className="space-y-4">
      <p className="text-sm text-slate-600">
        Jadwal disalin ke <strong>{ke.kode}</strong> dengan hari yang sama (Senin → Senin, dst.). Jadwal yang bentrok atau milik petugas nonaktif dilewati.
      </p>
      {galat && <Alert nada="galat">{galat}</Alert>}
      <Field label="Salin dari periode">
        <PilihPeriode daftar={lain} nilai={dari} onPilih={setDari} />
      </Field>
      <div className="flex justify-end gap-2">
        <Button varian="secondary" onClick={onTutup}>
          Batal
        </Button>
        <Button onClick={kirim} memuat={memuat} disabled={!dari}>
          Salin jadwal
        </Button>
      </div>
    </div>
  );
}

function Chip({ j, onKlik }: { j: Jadwal; onKlik: () => void }) {
  const batal = j.status === 'dibatalkan';
  const status = batal ? 'dibatalkan' : j.absensi?.status === 'perlu_tinjauan' ? 'perlu_tinjauan' : (j.tugas?.status ?? j.status);
  return (
    <button
      type="button"
      onClick={onKlik}
      className={cn(
        'w-full rounded-md border px-2 py-1.5 text-left text-xs transition-colors',
        batal ? 'border-slate-200 bg-slate-50 text-slate-400 line-through' : 'border-brand-200 bg-brand-50/60 text-slate-700 hover:bg-brand-50',
      )}
    >
      <span className="block font-medium tabular-nums">
        {j.jam_mulai ?? '--:--'}–{j.jam_selesai ?? '--:--'}
      </span>
      {j.zona && <span className="block truncate text-slate-500">{j.zona.nama}</span>}
      <span className="mt-1 block no-underline">
        <StatusBadge status={status} />
      </span>
    </button>
  );
}

export default function JadwalPage() {
  const { filter, atur } = useFilterUrl({ periode: '' });
  const periode = usePilihanPeriode();
  const petugasQ = usePilihanPetugas();
  const [target, setTarget] = useState<TargetJadwal | null>(null);
  const [salin, setSalin] = useState(false);
  const [tampilBatal, setTampilBatal] = useState(false);

  const aktif: Periode | undefined = filter.periode ? periode.data?.find((p) => p.id === filter.periode) : pilihPeriodeBerjalan(periode.data);
  const jadwalQ = useQuery({
    queryKey: kunciJadwal.periode(aktif?.id ?? ''),
    queryFn: () => jadwalPeriode(aktif!.id),
    enabled: Boolean(aktif),
  });

  const tanggal = useMemo(() => (aktif ? rentangTanggal(aktif.tanggal_mulai, aktif.tanggal_selesai) : []), [aktif]);
  const hariIni = hariIniWib();

  const { baris, sel } = useMemo(() => {
    const semua = (jadwalQ.data ?? []).filter((j) => tampilBatal || j.status !== 'dibatalkan');
    const peta = new Map<string, Jadwal[]>();
    for (const j of semua) {
      const k = `${j.petugas?.id}|${j.tanggal_tugas}`;
      peta.set(k, [...(peta.get(k) ?? []), j]);
    }
    const aktifPetugas: Array<Pick<Petugas, 'id' | 'kode_petugas' | 'nama'> & { aktif: boolean }> = (petugasQ.data ?? []).map((p) => ({
      id: p.id,
      kode_petugas: p.kode_petugas,
      nama: p.nama,
      aktif: p.aktif,
    }));
    // Tambahkan petugas yang punya jadwal tetapi tidak ada di daftar (mis. sudah dihapus).
    for (const j of semua) {
      if (j.petugas && !aktifPetugas.some((p) => p.id === j.petugas!.id)) {
        aktifPetugas.push({ id: j.petugas.id, kode_petugas: j.petugas.kode_petugas, nama: j.petugas.nama ?? '-', aktif: false });
      }
    }
    const tampil = aktifPetugas.filter((p) => p.aktif || semua.some((j) => j.petugas?.id === p.id));
    tampil.sort((a, b) => a.kode_petugas.localeCompare(b.kode_petugas));
    return { baris: tampil, sel: peta };
  }, [jadwalQ.data, petugasQ.data, tampilBatal]);

  const dapatDiubah = aktif?.status === 'dibuka';
  const jumlah = jadwalQ.data?.filter((j) => j.status === 'terjadwal').length ?? 0;

  return (
    <>
      <PageHeader
        judul="Jadwal Petugas"
        deskripsi="Klik sel untuk menambah jadwal, klik jadwal untuk mengubah atau membatalkan. Setiap jadwal otomatis membuat satu tugas."
        aksi={
          <span className="flex gap-2">
            <TombolLink to="/jadwal/bulanan">Jadwalkan 1 Bulan</TombolLink>
            {aktif && dapatDiubah && (
              <Button varian="secondary" onClick={() => setSalin(true)}>
                Salin dari periode lain
              </Button>
            )}
          </span>
        }
      />
      {periode.error ? (
        <KeadaanGalat galat={periode.error} onUlang={() => void periode.refetch()} />
      ) : periode.isPending ? (
        <Memuat />
      ) : !aktif ? (
        <KeadaanKosong judul="Belum ada periode">Buat periode di menu Jimpitan Mingguan terlebih dahulu.</KeadaanKosong>
      ) : (
        <Card>
          <div className="flex flex-wrap items-end gap-3 border-b border-slate-100 px-4 py-3">
            <ItemFilter label="Periode" lebar="w-full sm:w-96">
              <PilihPeriode daftar={periode.data} nilai={aktif.id} onPilih={(id) => atur({ periode: id })} />
            </ItemFilter>
            <Checkbox label="Tampilkan yang dibatalkan" checked={tampilBatal} onChange={(e) => setTampilBatal(e.target.checked)} className="pb-2.5" />
            <span className="pb-2.5 text-sm text-slate-500">{jumlah} jadwal aktif</span>
          </div>
          {!dapatDiubah && (
            <div className="px-4 pt-3">
              <Alert nada="info">Periode {aktif.kode} sudah ditutup; jadwal hanya dapat dilihat.</Alert>
            </div>
          )}
          {jadwalQ.error ? (
            <div className="p-4">
              <KeadaanGalat galat={jadwalQ.error} onUlang={() => void jadwalQ.refetch()} />
            </div>
          ) : jadwalQ.isPending || petugasQ.isPending ? (
            <Memuat />
          ) : baris.length === 0 ? (
            <div className="p-4">
              <KeadaanKosong judul="Belum ada petugas aktif">Tambahkan petugas di menu Petugas.</KeadaanKosong>
            </div>
          ) : (
            <div className="relative overflow-x-auto">
              <table className="w-full min-w-[900px] table-fixed border-collapse text-sm">
                <thead>
                  <tr className="bg-slate-50">
                    <th className="sticky left-0 z-10 w-40 border-b border-slate-200 bg-slate-50 px-3 py-2 text-left text-xs font-semibold text-slate-600 uppercase">
                      Petugas
                    </th>
                    {tanggal.map((t) => (
                      <th
                        key={t}
                        className={cn(
                          'border-b border-l border-slate-200 px-2 py-2 text-left text-xs font-semibold text-slate-600',
                          t === hariIni && 'bg-brand-50 text-brand-800',
                        )}
                      >
                        {formatHariPendek(t)}
                        {t === hariIni && <span className="ml-1 font-normal">(hari ini)</span>}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {baris.map((p) => (
                    <tr key={p.id} className="align-top">
                      <th scope="row" className="sticky left-0 z-10 border-b border-slate-100 bg-white px-3 py-2 text-left font-normal">
                        <span className="block font-medium text-slate-900">{p.nama}</span>
                        <span className="text-xs text-slate-500">
                          {p.kode_petugas}
                          {!p.aktif && ' · nonaktif'}
                        </span>
                      </th>
                      {tanggal.map((t) => {
                        const isi = sel.get(`${p.id}|${t}`) ?? [];
                        return (
                          <td key={t} className={cn('h-20 border-b border-l border-slate-100 p-1.5', t === hariIni && 'bg-brand-50/30')}>
                            <div className="space-y-1">
                              {isi.map((j) => (
                                <Chip key={j.id} j={j} onKlik={() => setTarget({ jadwal: j })} />
                              ))}
                              {dapatDiubah && p.aktif && (
                                <button
                                  type="button"
                                  onClick={() => setTarget({ baru: { petugas_id: p.id, tanggal: t } })}
                                  className="w-full rounded-md border border-dashed border-transparent py-1 text-xs text-slate-400 hover:border-slate-300 hover:text-brand-700"
                                  aria-label={`Tambah jadwal ${p.nama} ${formatHariPendek(t)}`}
                                >
                                  + Tambah
                                </button>
                              )}
                            </div>
                          </td>
                        );
                      })}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </Card>
      )}

      {aktif && (
        <FormJadwalModal
          target={target}
          periodeId={aktif.id}
          tanggal={tanggal}
          petugas={petugasQ.data ?? []}
          dapatDiubah={dapatDiubah}
          onTutup={() => setTarget(null)}
        />
      )}
      {aktif && periode.data && (
        <Modal terbuka={salin} onTutup={() => setSalin(false)} judul={`Salin jadwal ke ${labelPeriode(aktif)}`}>
          {salin && <ModalSalin ke={aktif} daftar={periode.data} onTutup={() => setSalin(false)} />}
        </Modal>
      )}
    </>
  );
}
