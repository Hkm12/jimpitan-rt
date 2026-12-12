import { useState } from 'react';
import { NavLink, Outlet, useNavigate } from 'react-router';
import { useQueryClient } from '@tanstack/react-query';
import { Ikon } from '@/components/Ikon';
import { Logo } from '@/components/Logo';
import { cn } from '@/lib/cn';
import { kunciAuth, logout } from '@/features/auth/api';
import { useSaya } from '@/features/auth/hooks';
import { usePengaturanNilai } from '@/features/pengaturan/api';

type ItemNav = { ke: string; label: string; ikon: string; akhir?: boolean };

const NAVIGASI: Array<{ grup: string; item: ItemNav[] }> = [
  { grup: '', item: [{ ke: '/', label: 'Dashboard', ikon: 'dashboard', akhir: true }] },
  {
    grup: 'Operasional',
    item: [
      { ke: '/pantau', label: 'Pantau Penarikan', ikon: 'pantau' },
      { ke: '/jimpitan', label: 'Jimpitan Mingguan', ikon: 'jimpitan' },
      { ke: '/lunas-bulanan', label: 'Lunas Bulanan', ikon: 'lunas' },
      { ke: '/verifikasi', label: 'Verifikasi Tugas', ikon: 'verifikasi' },
      { ke: '/jadwal', label: 'Jadwal Petugas', ikon: 'jadwal' },
      { ke: '/absensi', label: 'Absensi', ikon: 'absensi' },
      { ke: '/galeri', label: 'Galeri Absen', ikon: 'galeri' },
    ],
  },
  {
    grup: 'Data Master',
    item: [
      { ke: '/rumah', label: 'Rumah & Zona', ikon: 'rumah' },
      { ke: '/qr', label: 'QR Rumah', ikon: 'qr' },
      { ke: '/petugas', label: 'Petugas', ikon: 'petugas' },
    ],
  },
  {
    grup: 'Keuangan',
    item: [
      { ke: '/kas', label: 'Buku Kas', ikon: 'kas' },
      { ke: '/denda', label: 'Denda Petugas', ikon: 'denda' },
      { ke: '/laporan', label: 'Laporan', ikon: 'laporan' },
      { ke: '/laporan/bulanan', label: 'Laporan Bulanan', ikon: 'laporan' },
    ],
  },
  {
    grup: 'Sistem',
    item: [
      { ke: '/admin', label: 'Super Admin', ikon: 'admin' },
      { ke: '/pengaturan', label: 'Pengaturan', ikon: 'pengaturan' },
      { ke: '/audit-log', label: 'Audit Log', ikon: 'audit' },
    ],
  },
];

function Navigasi({ onPilih }: { onPilih?: () => void }) {
  return (
    <nav className="flex-1 space-y-5 overflow-y-auto px-3 py-4" aria-label="Menu utama">
      {NAVIGASI.map((g) => (
        <div key={g.grup || 'utama'}>
          {g.grup && <p className="mb-1 px-3 text-[11px] font-semibold tracking-wider text-slate-400 uppercase">{g.grup}</p>}
          <ul className="space-y-0.5">
            {g.item.map((i) => (
              <li key={i.ke}>
                <NavLink
                  to={i.ke}
                  end={i.akhir}
                  onClick={onPilih}
                  className={({ isActive }) =>
                    cn(
                      'flex items-center gap-3 rounded-md px-3 py-2 text-sm font-medium',
                      isActive ? 'bg-brand-50 text-brand-800' : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900',
                    )
                  }
                >
                  <Ikon nama={i.ikon} className="h-[18px] w-[18px] shrink-0" />
                  {i.label}
                </NavLink>
              </li>
            ))}
          </ul>
        </div>
      ))}
    </nav>
  );
}

export function AppLayout() {
  const { data: saya } = useSaya();
  const namaRt = usePengaturanNilai('rt.nama');
  const [menuTerbuka, setMenuTerbuka] = useState(false);
  const [menuAkun, setMenuAkun] = useState(false);
  const qc = useQueryClient();
  const navigate = useNavigate();

  const keluar = async () => {
    await logout();
    qc.clear();
    qc.setQueryData(kunciAuth.saya, null);
    navigate('/login', { replace: true });
  };

  const kepala = (
    <div className="flex h-16 shrink-0 items-center gap-3 border-b border-slate-200 px-5">
      <Logo />
      <div className="min-w-0 leading-tight">
        <p className="truncate text-sm font-semibold text-slate-900">NEXTARA</p>
        <p className="truncate text-xs text-slate-500">{namaRt ? String(namaRt) : 'Karang Taruna Kendal Sari · RT 01 / RW 03'}</p>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen">
      {/* Sidebar desktop */}
      <aside className="tanpa-cetak fixed inset-y-0 left-0 z-30 hidden w-64 flex-col border-r border-slate-200 bg-white lg:flex">
        {kepala}
        <Navigasi />
      </aside>

      {/* Sidebar mobile */}
      {menuTerbuka && (
        <div className="tanpa-cetak fixed inset-0 z-40 lg:hidden">
          <div className="absolute inset-0 bg-slate-900/40" onClick={() => setMenuTerbuka(false)} aria-hidden="true" />
          <aside className="absolute inset-y-0 left-0 flex w-72 max-w-[85vw] flex-col bg-white shadow-xl">
            {kepala}
            <Navigasi onPilih={() => setMenuTerbuka(false)} />
          </aside>
        </div>
      )}

      <div className="lg:pl-64">
        <header className="tanpa-cetak sticky top-0 z-20 flex h-16 items-center gap-3 border-b border-slate-200 bg-white/95 px-4 backdrop-blur sm:px-6">
          <button
            type="button"
            className="-ml-1 rounded-md p-2 text-slate-600 hover:bg-slate-100 lg:hidden"
            onClick={() => setMenuTerbuka(true)}
            aria-label="Buka menu"
          >
            <Ikon nama="menu" />
          </button>
          <div className="flex-1" />
          <div className="relative">
            <button
              type="button"
              onClick={() => setMenuAkun((v) => !v)}
              className="flex items-center gap-2 rounded-md px-2 py-1.5 text-sm hover:bg-slate-100"
              aria-haspopup="menu"
              aria-expanded={menuAkun}
            >
              <span className="flex h-8 w-8 items-center justify-center rounded-full bg-brand-100 text-sm font-semibold text-brand-800">
                {saya?.nama?.charAt(0).toUpperCase() ?? '?'}
              </span>
              <span className="hidden text-left leading-tight sm:block">
                <span className="block font-medium text-slate-800">{saya?.nama}</span>
                <span className="block text-xs text-slate-500">Super Admin</span>
              </span>
            </button>
            {menuAkun && <div className="fixed inset-0 z-0" onClick={() => setMenuAkun(false)} aria-hidden="true" />}
            {menuAkun && (
              <div className="absolute right-0 z-10 mt-1 w-52 rounded-md border border-slate-200 bg-white py-1 shadow-lg" role="menu">
                <p className="truncate border-b border-slate-100 px-3 py-2 text-xs text-slate-500">@{saya?.username}</p>
                <button type="button" role="menuitem" className="flex w-full items-center gap-2 px-3 py-2 text-left text-sm hover:bg-slate-50" onClick={() => {
                    setMenuAkun(false);
                    navigate('/ganti-password');
                  }}>
                  <Ikon nama="kunci" className="h-4 w-4" /> Ganti password
                </button>
                <button type="button" role="menuitem" className="flex w-full items-center gap-2 px-3 py-2 text-left text-sm text-red-700 hover:bg-red-50" onClick={keluar}>
                  <Ikon nama="keluar" className="h-4 w-4" /> Keluar
                </button>
              </div>
            )}
          </div>
        </header>
        <main className="mx-auto max-w-7xl px-4 py-6 sm:px-6 lg:px-8">
          <Outlet />
        </main>
      </div>
    </div>
  );
}
