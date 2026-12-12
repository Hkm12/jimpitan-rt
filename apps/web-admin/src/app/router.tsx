import { createBrowserRouter, type RouteObject } from 'react-router';
import { RuteMasuk, RuteTamu, RuteTerlindung } from './guards';
import { AppLayout } from './layout/AppLayout';
import { HalamanGalatRute, HalamanTidakDitemukan } from './HalamanGalat';

type ModulHalaman = { default: React.ComponentType };

/** Halaman dimuat malas (code splitting) agar bundel awal ringan. */
const malas = (impor: () => Promise<ModulHalaman>): Pick<RouteObject, 'lazy'> => ({
  lazy: async () => ({ Component: (await impor()).default }),
});

export const rute: RouteObject[] = [
  {
    errorElement: <HalamanGalatRute />,
    children: [
      { element: <RuteTamu />, children: [{ path: '/login', ...malas(() => import('@/features/auth/pages/LoginPage')) }] },
      { element: <RuteMasuk />, children: [{ path: '/ganti-password', ...malas(() => import('@/features/auth/pages/GantiPasswordPage')) }] },
      {
        element: <RuteTerlindung />,
        children: [
          // Halaman cetak label tanpa sidebar (tetap butuh login).
          { path: '/qr/cetak', ...malas(() => import('@/features/qr/pages/CetakLabelPage')) },
          { path: '/pantau/cetak', ...malas(() => import('@/features/regu/pages/CetakReguPage')) },
          {
            element: <AppLayout />,
            children: [
              { index: true, ...malas(() => import('@/features/dashboard/pages/DashboardPage')) },
              { path: 'rumah', ...malas(() => import('@/features/rumah/pages/RumahPage')) },
              { path: 'rumah/impor', ...malas(() => import('@/features/rumah/pages/ImporRumahPage')) },
              { path: 'qr', ...malas(() => import('@/features/qr/pages/QrPage')) },
              { path: 'petugas', ...malas(() => import('@/features/petugas/pages/PetugasPage')) },
              { path: 'admin', ...malas(() => import('@/features/admin/pages/SuperAdminPage')) },
              { path: 'jadwal', ...malas(() => import('@/features/jadwal/pages/JadwalPage')) },
              { path: 'jadwal/bulanan', ...malas(() => import('@/features/jadwal/pages/JadwalBulananPage')) },
              { path: 'absensi', ...malas(() => import('@/features/absensi/pages/AbsensiPage')) },
              { path: 'pantau', ...malas(() => import('@/features/regu/pages/PantauPage')) },
              { path: 'galeri', ...malas(() => import('@/features/regu/pages/GaleriPage')) },
              { path: 'setoran-regu/:setoranId', ...malas(() => import('@/features/regu/pages/DetailSetoranPage')) },
              { path: 'jimpitan', ...malas(() => import('@/features/jimpitan/pages/PeriodePage')) },
              { path: 'lunas-bulanan', ...malas(() => import('@/features/lunas/pages/LunasBulananPage')) },
              { path: 'jimpitan/:periodeId', ...malas(() => import('@/features/jimpitan/pages/DetailPeriodePage')) },
              { path: 'verifikasi', ...malas(() => import('@/features/verifikasi/pages/VerifikasiPage')) },
              { path: 'verifikasi/:tugasId', ...malas(() => import('@/features/verifikasi/pages/DetailTugasPage')) },
              { path: 'kas', ...malas(() => import('@/features/kas/pages/KasPage')) },
              { path: 'denda', ...malas(() => import('@/features/denda/pages/DendaPage')) },
              { path: 'laporan', ...malas(() => import('@/features/laporan/pages/LaporanPage')) },
              { path: 'laporan/bulanan', ...malas(() => import('@/features/laporan/pages/LaporanBulananPage')) },
              { path: 'pengaturan', ...malas(() => import('@/features/pengaturan/pages/PengaturanPage')) },
              { path: 'audit-log', ...malas(() => import('@/features/audit/pages/AuditLogPage')) },
              { path: '*', element: <HalamanTidakDitemukan /> },
            ],
          },
        ],
      },
    ],
  },
];

export const buatRouter = () => createBrowserRouter(rute);
