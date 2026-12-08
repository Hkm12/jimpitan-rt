/** Ikon garis sederhana (24×24) untuk navigasi. */
const PATH: Record<string, string> = {
  dashboard: 'M3 13h8V3H3zm0 8h8v-6H3zm10 0h8V11h-8zm0-18v6h8V3z',
  jimpitan: 'M12 3v18M7 7h7.5a3.5 3.5 0 0 1 0 7H9a3.5 3.5 0 0 0 0 7h8',
  lunas: 'M9 12.5l2 2 4-4.5M12 21a9 9 0 1 1 0-18 9 9 0 0 1 0 18z',
  verifikasi: 'M9 12l2 2 4-4M12 3l7 4v5c0 4.5-3 7.5-7 9-4-1.5-7-4.5-7-9V7z',
  jadwal: 'M7 3v3m10-3v3M4 9h16M5 6h14a1 1 0 0 1 1 1v12a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V7a1 1 0 0 1 1-1z',
  absensi: 'M12 7v5l3 2m6-2a9 9 0 1 1-18 0 9 9 0 0 1 18 0z',
  galeri: 'M4 5h16a1 1 0 0 1 1 1v12a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1V6a1 1 0 0 1 1-1zm0 12 5.5-5.5 3.5 3.5 2.5-2.5L21 18M9.5 10a1.8 1.8 0 1 0 0-3.6 1.8 1.8 0 0 0 0 3.6z',
  rumah: 'M4 10.5 12 4l8 6.5V20h-5v-6H9v6H4z',
  qr: 'M4 4h6v6H4zm10 0h6v6h-6zM4 14h6v6H4zm10 0h2v2h-2zm4 0h2v2h-2zm-4 4h2v2h-2zm4 0h2v2h-2z',
  petugas: 'M16 7a4 4 0 1 1-8 0 4 4 0 0 1 8 0zM4 21a8 8 0 0 1 16 0',
  kas: 'M3 7h18v12H3zm0 4h18M7 15h3',
  laporan: 'M7 3h7l5 5v13H7zm7 0v5h5M10 13h6m-6 4h6',
  admin: 'M12 3l7 4v5c0 4.5-3 7.5-7 9-4-1.5-7-4.5-7-9V7zm0 6v4m0 3h.01',
  pengaturan: 'M12 15a3 3 0 1 0 0-6 3 3 0 0 0 0 6zm7.4-3a7.4 7.4 0 0 0-.1-1.2l2-1.6-2-3.4-2.4 1a7 7 0 0 0-2-1.2L14.5 3h-5l-.4 2.6a7 7 0 0 0-2 1.2l-2.4-1-2 3.4 2 1.6a7.4 7.4 0 0 0 0 2.4l-2 1.6 2 3.4 2.4-1a7 7 0 0 0 2 1.2l.4 2.6h5l.4-2.6a7 7 0 0 0 2-1.2l2.4 1 2-3.4-2-1.6c.1-.4.1-.8.1-1.2z',
  audit: 'M9 5h10M9 12h10M9 19h10M5 5h.01M5 12h.01M5 19h.01',
  menu: 'M4 6h16M4 12h16M4 18h16',
  keluar: 'M15 4h4v16h-4M10 8l-4 4 4 4M6 12h11',
  kunci: 'M7 11V8a5 5 0 0 1 10 0v3M5 11h14v10H5z',
  denda: 'M12 3l9 16H3zm0 6v4m0 3h.01',
  pantau: 'M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7S2 12 2 12zm10 3a3 3 0 1 0 0-6 3 3 0 0 0 0 6z',
  segarkan: 'M20 11a8 8 0 0 0-14.9-3M4 4v4h4m-4 5a8 8 0 0 0 14.9 3M20 20v-4h-4',
  cetak: 'M7 9V3h10v6M7 17H4v-7h16v7h-3M7 14h10v7H7z',
};

export function Ikon({ nama, className = 'h-5 w-5' }: { nama: keyof typeof PATH | string; className?: string }) {
  return (
    <svg viewBox="0 0 24 24" className={className} fill="none" stroke="currentColor" strokeWidth={1.7} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d={PATH[nama] ?? ''} />
    </svg>
  );
}
