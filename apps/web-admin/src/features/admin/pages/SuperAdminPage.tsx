import { useState } from 'react';
import { keepPreviousData, useQuery, useQueryClient } from '@tanstack/react-query';
import { InputCari } from '@/components/InputCari';
import { ResetPasswordModal } from '@/components/ResetPasswordModal';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { DataTable } from '@/components/ui/DataTable';
import { DialogAksi } from '@/components/ui/DialogAksi';
import { PageHeader } from '@/components/ui/PageHeader';
import { Pagination } from '@/components/ui/Pagination';
import { BarFilter, ItemFilter, KeadaanGalat } from '@/components/ui/States';
import { AktifBadge } from '@/components/ui/StatusBadge';
import { useToast } from '@/components/ui/toast-context';
import { useFilterUrl } from '@/hooks/useFilterUrl';
import { formatWaktu } from '@/lib/format';
import { useSaya } from '@/features/auth/hooks';
import { daftarAdmin, hapusAdmin, kunciAdmin, resetPasswordAdmin, ubahAdmin } from '../api';
import { FormAdminModal } from '../components/FormAdminModal';
import type { SuperAdmin } from '../types';

export default function SuperAdminPage() {
  const { filter, halaman, atur } = useFilterUrl({ cari: '' });
  const { data: saya } = useSaya();
  const qc = useQueryClient();
  const toast = useToast();
  const [form, setForm] = useState<{ admin: SuperAdmin | null } | null>(null);
  const [reset, setReset] = useState<SuperAdmin | null>(null);
  const [status, setStatus] = useState<SuperAdmin | null>(null);
  const [hapus, setHapus] = useState<SuperAdmin | null>(null);

  const param = { cari: filter.cari, halaman, per_halaman: 25 };
  const { data, isPending, error, refetch } = useQuery({
    queryKey: kunciAdmin.daftar(param),
    queryFn: () => daftarAdmin(param),
    placeholderData: keepPreviousData,
  });
  const segarkan = () => qc.invalidateQueries({ queryKey: kunciAdmin.semua });

  return (
    <>
      <PageHeader
        judul="Super Admin"
        deskripsi="Semua Super Admin memiliki hak akses yang sama. Minimal harus ada satu Super Admin aktif."
        aksi={<Button onClick={() => setForm({ admin: null })}>+ Tambah admin</Button>}
      />
      <Card>
        <BarFilter>
          <ItemFilter label="Cari" lebar="w-full sm:w-64">
            <InputCari nilai={filter.cari} onCari={(cari) => atur({ cari })} placeholder="Nama atau username" />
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
            kunciBaris={(a) => a.id}
            kolom={[
              {
                kunci: 'nama',
                judul: 'Nama',
                isi: (a) => (
                  <div>
                    <p className="font-medium text-slate-900">
                      {a.nama} {a.id === saya?.id && <Badge nada="teal">Anda</Badge>}
                    </p>
                    <p className="text-xs text-slate-500">@{a.username}</p>
                  </div>
                ),
              },
              { kunci: 'email', judul: 'Email', sembunyiMobile: true, isi: (a) => a.email ?? '-' },
              {
                kunci: 'status',
                judul: 'Status',
                isi: (a) => (
                  <div className="flex flex-wrap gap-1">
                    <AktifBadge aktif={a.aktif} />
                    {a.wajib_ganti_password && <Badge nada="kuning">Wajib ganti password</Badge>}
                  </div>
                ),
              },
              { kunci: 'login', judul: 'Login terakhir', sembunyiMobile: true, isi: (a) => formatWaktu(a.login_terakhir_at) },
              {
                kunci: 'aksi',
                judul: <span className="sr-only">Aksi</span>,
                className: 'text-right whitespace-nowrap',
                isi: (a) => (
                  <div className="flex flex-wrap justify-end gap-1">
                    <Button ukuran="sm" varian="ghost" onClick={() => setForm({ admin: a })}>
                      Ubah
                    </Button>
                    <Button ukuran="sm" varian="ghost" onClick={() => setReset(a)}>
                      Reset password
                    </Button>
                    <Button ukuran="sm" varian="ghost" onClick={() => setStatus(a)}>
                      {a.aktif ? 'Nonaktifkan' : 'Aktifkan'}
                    </Button>
                    <Button ukuran="sm" varian="ghost" className="text-red-700" onClick={() => setHapus(a)}>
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

      <FormAdminModal terbuka={form !== null} admin={form?.admin ?? null} onTutup={() => setForm(null)} />
      <ResetPasswordModal
        nama={reset?.nama ?? null}
        onTutup={() => setReset(null)}
        onKirim={async (pw) => {
          await resetPasswordAdmin(reset!.id, pw);
          await segarkan();
          toast(`Password ${reset!.nama} direset.`);
        }}
      />
      <DialogAksi
        terbuka={status !== null}
        onTutup={() => setStatus(null)}
        judul={status?.aktif ? 'Nonaktifkan Super Admin' : 'Aktifkan Super Admin'}
        varian={status?.aktif ? 'warning' : 'primary'}
        labelKonfirmasi={status?.aktif ? 'Nonaktifkan' : 'Aktifkan'}
        pesan={
          status?.aktif
            ? `Nonaktifkan ${status.nama}? Semua sesinya dicabut. Anda tidak dapat menonaktifkan akun sendiri atau admin aktif terakhir.`
            : `Aktifkan kembali ${status?.nama ?? ''}?`
        }
        onKonfirmasi={async () => {
          await ubahAdmin(status!.id, { aktif: !status!.aktif });
          await segarkan();
          toast(status!.aktif ? 'Admin dinonaktifkan.' : 'Admin diaktifkan.');
        }}
      />
      <DialogAksi
        terbuka={hapus !== null}
        onTutup={() => setHapus(null)}
        judul="Hapus Super Admin"
        varian="danger"
        labelKonfirmasi="Hapus"
        pesan={`Hapus akun ${hapus?.nama ?? ''} (@${hapus?.username ?? ''})?`}
        onKonfirmasi={async () => {
          await hapusAdmin(hapus!.id);
          await segarkan();
          toast('Admin dihapus.');
        }}
      />
    </>
  );
}
