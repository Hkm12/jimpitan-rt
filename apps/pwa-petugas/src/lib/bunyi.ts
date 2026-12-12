/**
 * Umpan balik sukses (prinsip UI Ilham 2026-12-08) — port `UmpanBalikSukses`
 * aplikasi Android: bunyi dua nada lembut + getar singkat HANYA pada momen
 * kunci (pencatatan tersimpan, serahan berhasil). Tidak dipakai aksi biasa.
 *
 * Nada disintesis lewat WebAudio (tanpa berkas suara) agar tetap berbunyi
 * saat offline. Kegagalan audio tidak pernah mengganggu alur — diabaikan diam-diam.
 * Konteks audio dibuat malas di dalam gestur pengguna (simpan/serahkan adalah
 * gestur ketuk), sesuai kebijakan autoplay peramban.
 */

let konteks: AudioContext | null = null;

function nada(ctx: AudioContext, frekuensi: number, mulai: number, durasi: number): void {
  const osilator = ctx.createOscillator();
  const gain = ctx.createGain();
  osilator.type = 'sine';
  osilator.frequency.value = frekuensi;
  // Amplop lembut: naik cepat, turun halus — volume rendah agar tidak mengagetkan.
  gain.gain.setValueAtTime(0.0001, mulai);
  gain.gain.exponentialRampToValueAtTime(0.12, mulai + 0.015);
  gain.gain.exponentialRampToValueAtTime(0.0001, mulai + durasi);
  osilator.connect(gain);
  gain.connect(ctx.destination);
  osilator.start(mulai);
  osilator.stop(mulai + durasi + 0.02);
}

/** Bunyikan nada sukses dua nada (E5 → A5) + getar singkat. Aman dipanggil kapan pun. */
export function bunyikanSukses(): void {
  try {
    if (typeof navigator !== 'undefined' && 'vibrate' in navigator) navigator.vibrate(60);
  } catch {
    // Perangkat tanpa getar: abaikan.
  }
  try {
    if (typeof window === 'undefined') return;
    const AC =
      window.AudioContext ??
      (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!AC) return;
    konteks ??= new AC();
    if (konteks.state === 'suspended') void konteks.resume();
    const t0 = konteks.currentTime;
    nada(konteks, 659.25, t0, 0.09);
    nada(konteks, 880.0, t0 + 0.09, 0.16);
  } catch {
    // Peramban tanpa WebAudio / konteks ditolak: cukup getar (atau diam).
  }
}
