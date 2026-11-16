import { isRouteErrorResponse, Link, useRouteError } from 'react-router';
import { Alert } from '@/components/ui/Alert';
import { Button } from '@/components/ui/Button';

export function HalamanTidakDitemukan() {
  return (
    <div className="mx-auto max-w-md py-16 text-center">
      <p className="text-5xl font-bold text-slate-300">404</p>
      <h1 className="mt-2 text-lg font-semibold text-slate-800">Halaman tidak ditemukan</h1>
      <Link to="/" className="mt-4 inline-block text-sm font-medium text-brand-700 hover:underline">
        Kembali ke dashboard
      </Link>
    </div>
  );
}

/** Galat tak terduga saat render/memuat halaman (mis. gagal memuat potongan kode setelah pembaruan). */
export function HalamanGalatRute() {
  const galat = useRouteError();
  const pesan = isRouteErrorResponse(galat) ? `${galat.status} ${galat.statusText}` : galat instanceof Error ? galat.message : 'Kesalahan tidak diketahui.';
  return (
    <div className="mx-auto max-w-lg px-4 py-16">
      <Alert nada="galat" judul="Terjadi kesalahan pada halaman ini">
        <p className="break-words">{pesan}</p>
        <Button className="mt-3" ukuran="sm" varian="secondary" onClick={() => window.location.reload()}>
          Muat ulang
        </Button>
      </Alert>
    </div>
  );
}
