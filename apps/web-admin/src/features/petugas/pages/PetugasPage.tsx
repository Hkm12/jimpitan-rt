import { useState } from 'react';
import { keepPreviousData, useQuery, useQueryClient } from '@tanstack/react-query';
import { InputCari } from '@/components/InputCari';
import { ResetPasswordModal } from '@/components/ResetPasswordModal';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { DataTable } from '@/components/ui/DataTable';
import { DialogAksi } from '@/components/ui/DialogAksi';
import { Select } from '@/components/ui/Input';
import { PageHeader } from '@/components/ui/PageHeader';
import { Pagination } from '@/components/ui/Pagination';
import { BarFilter, ItemFilter, KeadaanGalat } from '@/components/ui/States';
import { AktifBadge } from '@/components/ui/StatusBadge';
import { useToast } from '@/components/ui/toast-context';
import { useFilterUrl } from '@/hooks/useFilterUrl';
import { formatWaktu } from '@/lib/format';
import { daftarPetugas, hapusPetugas, kunciPetugas, resetPasswordPetugas, ubahPetugas } from '../api';
import { FormPetugasModal } from '../components/FormPetugasModal';
import { PerangkatModal } from '../components/PerangkatModal';
import type { Petugas } from '../types';

export default function PetugasPage() {
  const { filter, halaman, atur } = useFilterUrl({ cari: '', aktif: '' });
  const qc = useQueryClient();
  const toast = useToast();
  const [form, setForm] = useState<{ petugas: Petugas | null } | null>(null);
  const [reset, setReset] = useState<Petugas | null>(null);
  const [perangkat, setPerangkat] = useState<Petugas | null>(null);
  const [status, setStatus] = useState<Petugas | null>(null);
  const [hapus, setHapus] = useState<Petugas | null>(null);

  const param = { cari: filter.cari, aktif: filter.aktif, halaman, per_halaman: 25 };
  const { data, isPending, error, refetch } = useQuery({
    queryKey: kunciPetugas.daftar(param),
    queryFn: () => daftarPetugas(param),
    placeholderData: keepPreviousData,
  });

  const segarkan = () => qc.invalidateQueries({ queryKey: kunciPetugas.semua });

  return (
    <>
      <PageHeader
        judul="Petugas"
        deskripsi="Akun petugas jimpitan untuk aplikasi Android."
        aksi={<Button onClick={() => setForm({ petugas: null })}>+ Tambah petugas</Button>}
      />
      <Card>
        <BarFilter>
          <ItemFilter label="Cari" lebar="w-full sm:w-64">
            <InputCari nilai={filter.cari} onCari={(cari) => atur({ cari })} placeholder="Nama, username, kode" />
          </ItemFilter>
          <ItemFilter label="Status akun">
            <Select value={filter.aktif} onChange={(e) => atur({ aktif: e.target.value })}>
              <option value="">Semua</option>
              <option value="1">Aktif</option>
              <option value="0">Nonaktif</option>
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
            kosong="Belum ada petugas."
            kolom={[
              { kunci: 'kode', judul: 'Kode', isi: (p) => <span className="font-semibold text-slate-900">{p.kode_petugas}</span> },
              {
                kunci: 'nama',
                judul: 'Nama',
                isi: (p) => (
                  <div>
                    <p className="font-medium">{p.nama}</p>
                    <p className="text-xs text-slate-500">@{p.username}</p>
                  </div>
                ),
              },
              {
                kunci: 'zona',
                judul: 'Zona',
                isi: (p) => (
                  <div>
                    <p>{p.zona?.nama ?? '-'}</p>
                    {p.ketua_zona && (
                      <Badge nada="teal" className="mt-1">
                        Ketua {p.ketua_zona.nama}
                      </Badge>
                    )}
                  </div>
                ),
              },
              { kunci: 'hp', judul: 'No. HP', sembunyiMobile: true, isi: (p) => p.no_hp ?? '-' },
              {
                kunci: 'status',
                judul: 'Status',
                isi: (p) => (
                  <div className="flex flex-wrap gap-1">
                    <AktifBadge aktif={p.aktif} />
                    {p.wajib_ganti_password && <Badge nada="kuning">Wajib ganti password</Badge>}
                  </div>
                ),
              },
              { kunci: 'login', judul: 'Login terakhir', sembunyiMobile: true, isi: (p) => formatWaktu(p.login_terakhir_at) },
              {
                kunci: 'aksi',
                judul: <span className="sr-only">Aksi</span>,
                className: 'text-right whitespace-nowrap',
                isi: (p) => (
                  <div className="flex flex-wrap justify-end gap-1">
                    <Button ukuran="sm" varian="ghost" onClick={() => setForm({ petugas: p })}>
                      Ubah
                    </Button>
                    <Button ukuran="sm" varian="ghost" onClick={() => setPerangkat(p)}>
                      Perangkat
                    </Button>
                    <Button ukuran="sm" varian="ghost" onClick={() => setReset(p)}>
                      Reset password
                    </Button>
                    <Button ukuran="sm" varian="ghost" onClick={() => setStatus(p)}>
                      {p.aktif ? 'Nonaktifkan' : 'Aktifkan'}
                    </Button>
                    <Button ukuran="sm" varian="ghost" className="text-red-700" onClick={() => setHapus(p)}>
                      Hapus
                    </Button>
                  </div>
                ),
              },
            ]}
          />
        )}
        <Pagination meta={data?.meta} onHalaman={(h) => atur({ halaman: h })} />
      </Card>

      <FormPetugasModal terbuka={form !== null} petugas={form?.petugas ?? null} onTutup={() => setForm(null)} />
      <PerangkatModal petugas={perangkat} onTutup={() => setPerangkat(null)} />
      <ResetPasswordModal
        nama={reset?.nama ?? null}
        onTutup={() => setReset(null)}
        onKirim={async (pw) => {
          await resetPasswordPetugas(reset!.id, pw);
          await segarkan();
          toast(`Password ${reset!.nama} direset.`);
        }}
      />
      <DialogAksi
        terbuka={status !== null}
        onTutup={() => setStatus(null)}
        judul={status?.aktif ? 'Nonaktifkan petugas' : 'Aktifkan petugas'}
        varian={status?.aktif ? 'warning' : 'primary'}
        labelKonfirmasi={status?.aktif ? 'Nonaktifkan' : 'Aktifkan'}
        pesan={
          status?.aktif
            ? `Nonaktifkan ${status.nama}? Semua sesi & perangkatnya dicabut dan ia tidak dapat login.`
            : `Aktifkan kembali akun ${status?.nama ?? ''}?`
        }
        onKonfirmasi={async () => {
          await ubahPetugas(status!.id, { aktif: !status!.aktif });
          await segarkan();
          toast(status!.aktif ? 'Petugas dinonaktifkan.' : 'Petugas diaktifkan.');
        }}
      />
      <DialogAksi
        terbuka={hapus !== null}
        onTutup={() => setHapus(null)}
        judul="Hapus petugas"
        varian="danger"
        labelKonfirmasi="Hapus"
        pesan={`Hapus akun ${hapus?.nama ?? ''} (${hapus?.kode_petugas ?? ''})? Riwayat jadwal & pencatatannya tetap tersimpan.`}
        onKonfirmasi={async () => {
          await hapusPetugas(hapus!.id);
          await segarkan();
          toast('Petugas dihapus.');
        }}
      />
    </>
  );
}
