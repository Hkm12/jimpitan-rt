import { useState } from 'react';
import { keepPreviousData, useQuery, useQueryClient } from '@tanstack/react-query';
import { Link, useNavigate } from 'react-router';
import { Alert } from '@/components/ui/Alert';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { DataTable } from '@/components/ui/DataTable';
import { Field } from '@/components/ui/Field';
import { Input, Select } from '@/components/ui/Input';
import { Modal } from '@/components/ui/Modal';
import { PageHeader } from '@/components/ui/PageHeader';
import { Pagination } from '@/components/ui/Pagination';
import { BarFilter, ItemFilter, KeadaanGalat } from '@/components/ui/States';
import { StatusBadge } from '@/components/ui/StatusBadge';
import { useToast } from '@/components/ui/toast-context';
import { useFilterUrl } from '@/hooks/useFilterUrl';
import { keApiError } from '@/lib/http';
import { formatAngka, formatRupiah, formatTanggal, hariIniWib } from '@/lib/format';
import { buatPeriode, daftarPeriode, kunciJimpitan } from '../api';

function ModalBuatPeriode({ terbuka, onTutup }: { terbuka: boolean; onTutup: () => void }) {
  const [tanggal, setTanggal] = useState(hariIniWib());
  const [memuat, setMemuat] = useState(false);
  const [galat, setGalat] = useState<string | null>(null);
  const qc = useQueryClient();
  const toast = useToast();
  const navigate = useNavigate();

  const kirim = async (e: React.FormEvent) => {
    e.preventDefault();
    setGalat(null);
    setMemuat(true);
    try {
      const p = await buatPeriode(tanggal || undefined);
      await qc.invalidateQueries({ queryKey: kunciJimpitan.periode });
      toast(`Periode ${p.kode} siap.`);
      onTutup();
      navigate(`/jimpitan/${p.id}`);
    } catch (err) {
      const g = keApiError(err);
      setGalat(g.galatField('tanggal') ?? g.pesan);
    } finally {
      setMemuat(false);
    }
  };

  return (
    <Modal terbuka={terbuka} onTutup={onTutup} judul="Buat periode" ukuran="sm">
      <form onSubmit={kirim} className="space-y-4">
        {galat && <Alert nada="galat">{galat}</Alert>}
        <Field label="Tanggal dalam minggu periode" bantuan="Periode = Senin s.d. Minggu (WIB) yang memuat tanggal ini. Bila sudah ada, periode tersebut yang dibuka.">
          <Input type="date" value={tanggal} onChange={(e) => setTanggal(e.target.value)} />
        </Field>
        <div className="flex justify-end gap-2">
          <Button varian="secondary" onClick={onTutup}>
            Batal
          </Button>
          <Button type="submit" memuat={memuat}>
            Buat periode
          </Button>
        </div>
      </form>
    </Modal>
  );
}

export default function PeriodePage() {
  const { filter, halaman, atur } = useFilterUrl({ status: '' });
  const [buat, setBuat] = useState(false);
  const param = { status: filter.status, halaman, per_halaman: 20 };
  const { data, isPending, error, refetch } = useQuery({
    queryKey: kunciJimpitan.daftarPeriode(param),
    queryFn: () => daftarPeriode(param),
    placeholderData: keepPreviousData,
  });

  return (
    <>
      <PageHeader
        judul="Jimpitan Mingguan"
        deskripsi="Satu periode = satu minggu (Senin–Minggu WIB). Periode dibuat otomatis oleh server; dapat juga dibuat manual."
        aksi={<Button onClick={() => setBuat(true)}>+ Buat periode</Button>}
      />
      <Card>
        <BarFilter>
          <ItemFilter label="Status">
            <Select value={filter.status} onChange={(e) => atur({ status: e.target.value })}>
              <option value="">Semua</option>
              <option value="dibuka">Dibuka</option>
              <option value="ditutup">Ditutup</option>
            </Select>
          </ItemFilter>
        </BarFilter>
        {error ? (
          <div className="p-4">
            <KeadaanGalat galat={error} onUlang={() => void refetch()} />
          </div>
        ) : (
          <DataTable
            data={data?.data}
            memuat={isPending}
            kunciBaris={(p) => p.id}
            kosong="Belum ada periode."
            kolom={[
              {
                kunci: 'kode',
                judul: 'Periode',
                isi: (p) => (
                  <Link to={`/jimpitan/${p.id}`} className="font-semibold text-brand-700 hover:underline">
                    {p.kode}
                  </Link>
                ),
              },
              { kunci: 'tanggal', judul: 'Tanggal', isi: (p) => `${formatTanggal(p.tanggal_mulai)} – ${formatTanggal(p.tanggal_selesai)}` },
              { kunci: 'status', judul: 'Status', isi: (p) => <StatusBadge status={p.status} /> },
              { kunci: 'tercatat', judul: 'Rumah tercatat', className: 'angka', isi: (p) => formatAngka(p.ringkasan?.jumlah_tercatat) },
              { kunci: 'total', judul: 'Total diterima', className: 'angka', isi: (p) => formatRupiah(p.ringkasan?.total_diterima) },
              {
                kunci: 'konflik',
                judul: 'Konflik',
                className: 'text-right',
                isi: (p) => (p.ringkasan?.jumlah_konflik ? <Badge nada="oranye">{p.ringkasan.jumlah_konflik}</Badge> : <span className="text-slate-400">0</span>),
              },
              {
                kunci: 'aksi',
                judul: <span className="sr-only">Aksi</span>,
                className: 'text-right',
                isi: (p) => (
                  <Link to={`/jimpitan/${p.id}`} className="text-sm font-medium text-brand-700 hover:underline">
                    Detail ›
                  </Link>
                ),
              },
            ]}
          />
        )}
        <Pagination meta={data?.meta} onHalaman={(h) => atur({ halaman: h })} />
      </Card>
      <ModalBuatPeriode key={String(buat)} terbuka={buat} onTutup={() => setBuat(false)} />
    </>
  );
}
