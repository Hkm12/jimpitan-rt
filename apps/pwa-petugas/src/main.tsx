import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { registerSW } from 'virtual:pwa-register';
import App from './App';
import './index.css';

// Service worker: perbarui app shell otomatis saat ada rilis baru.
registerSW({ immediate: true });

// Chunk lama yang sudah tidak ada lagi di server (mis. rilis baru terpasang
// selagi service worker perangkat belum terbarui) membuat import dinamis
// gagal. Muat ulang SEKALI agar perangkat mengambil app shell terbaru —
// jangan biarkan petugas berhadapan dengan layar kosong. Penjaga 15 detik
// mencegah putaran muat ulang tanpa henti.
window.addEventListener('vite:preloadError', (ev) => {
  ev.preventDefault();
  const kunci = 'nextara-pwa:preload-reload-at';
  const terakhir = Number(sessionStorage.getItem(kunci) ?? 0);
  if (Date.now() - terakhir > 15_000) {
    sessionStorage.setItem(kunci, String(Date.now()));
    window.location.reload();
  }
});

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
);
