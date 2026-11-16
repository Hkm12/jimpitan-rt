import { Navigate, Outlet, useLocation, useSearchParams } from 'react-router';
import { Alert } from '@/components/ui/Alert';
import { Button } from '@/components/ui/Button';
import { Spinner } from '@/components/ui/Spinner';
import { useSaya } from '@/features/auth/hooks';
import { tujuanAman } from '@/features/auth/sesi';

function LayarMemuat() {
  return (
    <div className="flex min-h-screen items-center justify-center gap-2 text-sm text-slate-500" role="status">
      <Spinner /> Memeriksa sesi…
    </div>
  );
}

function LayarGalat({ onUlang }: { onUlang: () => void }) {
  return (
    <div className="mx-auto mt-24 max-w-md px-4">
      <Alert nada="galat" judul="Tidak dapat terhubung ke server">
        <p>Periksa koneksi lalu coba lagi.</p>
        <Button className="mt-3" ukuran="sm" varian="secondary" onClick={onUlang}>
          Coba lagi
        </Button>
      </Alert>
    </div>
  );
}

/** Rute yang butuh login & password sudah diganti. */
export function RuteTerlindung() {
  const { data: saya, isPending, isError, refetch } = useSaya();
  const lokasi = useLocation();

  if (isPending) return <LayarMemuat />;
  if (isError) return <LayarGalat onUlang={() => void refetch()} />;
  if (!saya) {
    const ke = lokasi.pathname + lokasi.search;
    return <Navigate to={ke === '/' ? '/login' : `/login?ke=${encodeURIComponent(ke)}`} replace />;
  }
  if (saya.wajib_ganti_password) return <Navigate to="/ganti-password" replace />;
  return <Outlet />;
}

/** Rute yang hanya butuh login (dipakai halaman ganti password wajib). */
export function RuteMasuk() {
  const { data: saya, isPending, isError, refetch } = useSaya();
  if (isPending) return <LayarMemuat />;
  if (isError) return <LayarGalat onUlang={() => void refetch()} />;
  if (!saya) return <Navigate to="/login" replace />;
  return <Outlet />;
}

/** Halaman login: bila sudah login langsung diarahkan. */
export function RuteTamu() {
  const { data: saya, isPending } = useSaya();
  const [params] = useSearchParams();
  if (isPending) return <LayarMemuat />;
  if (saya) return <Navigate to={saya.wajib_ganti_password ? '/ganti-password' : tujuanAman(params.get('ke'))} replace />;
  return <Outlet />;
}
