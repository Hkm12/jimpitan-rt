/**
 * Pengaman siklus hidup pemindai QR (html5-qrcode).
 *
 * FAKTA LIBRARY (html5-qrcode 2.3.8, terverifikasi dari kode sumbernya):
 * `Html5Qrcode.stop()` MELEMPAR string secara SINKRON — bukan promise yang
 * ditolak — bila pemindai tidak sedang memindai ("Cannot stop, scanner is not
 * running or paused.") atau bila transisi status lain masih berjalan
 * ("Cannot transition to a new state, already under transition").
 * `.catch()` pada hasil stop() TIDAK melindungi dari lemparan sinkron itu.
 *
 * Insiden 2026-12-09 (layar putih total di PWA petugas): callback hasil pindai
 * memanggil stop(), lalu navigasi ke form membuat React mencopot ScanScreen
 * dan cleanup effect memanggil stop() KEDUA kalinya selagi penutupan kamera
 * masih berjalan → lemparan sinkron di dalam cleanup React → tanpa error
 * boundary, React mencopot seluruh root → aplikasi kosong total.
 *
 * Kelas ini memastikan stop() dijalankan lewat SATU pintu: panggilan pertama
 * yang bekerja, panggilan berikutnya no-op, dan semua galat (sinkron maupun
 * asinkron) ditelan. Bila percobaan pertama gagal karena transisi library
 * masih berjalan, dicoba sekali lagi setelah jeda singkat agar kamera tidak
 * tertinggal menyala tanpa layar.
 */
export interface PemindaiBerhenti {
  stop: () => Promise<unknown>;
}

export class PengamanPemindai {
  private sudahBerhenti = false;

  constructor(
    private readonly pemindai: PemindaiBerhenti,
    private readonly jedaCobaLagiMs = 350,
  ) {}

  /** Hentikan pemindai, paling banyak satu rangkaian percobaan. Tidak pernah melempar. */
  async hentikan(): Promise<void> {
    if (this.sudahBerhenti) return;
    this.sudahBerhenti = true;
    try {
      await this.pemindai.stop();
    } catch {
      // Kemungkinan transisi start/stop library masih berjalan. Beri waktu
      // sebentar lalu coba sekali lagi; hasilnya tetap tidak boleh melempar.
      await new Promise((r) => setTimeout(r, this.jedaCobaLagiMs));
      try {
        await this.pemindai.stop();
      } catch {
        // Ditelan: pemindai sudah berhenti atau tidak pernah berjalan.
      }
    }
  }
}
