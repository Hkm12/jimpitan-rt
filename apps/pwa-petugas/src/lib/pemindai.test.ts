import { describe, expect, it, vi } from 'vitest';
import { PengamanPemindai } from './pemindai';
import { muatDenganCobaLagi } from './muatMalas';

/**
 * Regresi insiden 2026-12-09: stop() html5-qrcode melempar SINKRON pada
 * panggilan kedua / saat transisi berjalan; lemparan itu di dalam cleanup
 * effect React mengosongkan seluruh aplikasi. PengamanPemindai harus membuat
 * penghentian pemindai tidak pernah melempar dan stop() hanya berjalan lewat
 * satu rangkaian percobaan.
 */
describe('PengamanPemindai', () => {
  it('stop() hanya dipanggil sekali walau hentikan() dipanggil berkali-kali', async () => {
    const stop = vi.fn(() => Promise.resolve());
    const pengaman = new PengamanPemindai({ stop }, 0);
    await Promise.all([pengaman.hentikan(), pengaman.hentikan(), pengaman.hentikan()]);
    expect(stop).toHaveBeenCalledTimes(1);
  });

  it('menelan lemparan sinkron stop() seperti perilaku html5-qrcode', async () => {
    // Tiruan persis html5-qrcode: panggilan saat tidak memindai MELEMPAR string.
    const stop = vi.fn((): Promise<unknown> => {
      throw 'Cannot stop, scanner is not running or paused.';
    });
    const pengaman = new PengamanPemindai({ stop }, 0);
    await expect(pengaman.hentikan()).resolves.toBeUndefined();
    // Percobaan pertama + satu percobaan ulang, keduanya ditelan.
    expect(stop).toHaveBeenCalledTimes(2);
  });

  it('menelan penolakan promise stop()', async () => {
    const stop = vi.fn(() => Promise.reject(new Error('gagal menutup kamera')));
    const pengaman = new PengamanPemindai({ stop }, 0);
    await expect(pengaman.hentikan()).resolves.toBeUndefined();
  });

  it('skenario insiden: stop pertama masih berjalan, panggilan kedua no-op tanpa lemparan', async () => {
    // stop() pertama: transisi penutupan kamera belum selesai (promise menggantung),
    // lalu cleanup React memanggil hentikan() lagi — tidak boleh memanggil stop()
    // kedua (di library asli itulah yang melempar "already under transition").
    let selesaikan: (() => void) | undefined;
    const stop = vi.fn(
      () =>
        new Promise<void>((resolve) => {
          selesaikan = () => resolve();
        }),
    );
    const pengaman = new PengamanPemindai({ stop }, 0);
    const pertama = pengaman.hentikan();
    await expect(pengaman.hentikan()).resolves.toBeUndefined();
    expect(stop).toHaveBeenCalledTimes(1);
    selesaikan?.();
    await expect(pertama).resolves.toBeUndefined();
    expect(stop).toHaveBeenCalledTimes(1);
  });
});

describe('muatDenganCobaLagi', () => {
  it('berhasil pada percobaan pertama tanpa mengulang', async () => {
    const muat = vi.fn(() => Promise.resolve('modul'));
    await expect(muatDenganCobaLagi(muat, 0)).resolves.toBe('modul');
    expect(muat).toHaveBeenCalledTimes(1);
  });

  it('mengulang sekali setelah gagal lalu berhasil', async () => {
    const muat = vi
      .fn()
      .mockRejectedValueOnce(new Error('chunk hilang'))
      .mockResolvedValue('modul');
    await expect(muatDenganCobaLagi(muat, 0)).resolves.toBe('modul');
    expect(muat).toHaveBeenCalledTimes(2);
  });

  it('meneruskan galat bila dua percobaan gagal (untuk error boundary)', async () => {
    const muat = vi.fn(() => Promise.reject(new Error('chunk hilang')));
    await expect(muatDenganCobaLagi(muat, 0)).rejects.toThrow('chunk hilang');
    expect(muat).toHaveBeenCalledTimes(2);
  });
});
