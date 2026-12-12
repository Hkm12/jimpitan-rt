// @vitest-environment jsdom
/**
 * Uji regresi insiden 2026-12-09 (PWA petugas layar putih total setelah scan QR).
 *
 * Akar masalah: stop() pada html5-qrcode 2.3.8 MELEMPAR secara sinkron bila
 * dipanggil saat transisi penutupan kamera masih berjalan / pemindai tidak
 * sedang memindai. Kode lama memanggil stop() di callback hasil pindai DAN di
 * cleanup effect; panggilan kedua melempar di dalam cleanup React dan —
 * tanpa error boundary — React mencopot seluruh root.
 *
 * Pemindai palsu di bawah meniru perilaku library asli itu persis (termasuk
 * lemparan sinkronnya). Skenario yang diuji:
 * A. Scan QR rumah zona lain berhasil → navigasi ke form: aplikasi TIDAK kosong.
 * B. QR tak dikenal → pesan galat, layar pindai tetap tampil.
 * C. Kamera gagal mulai → petugas keluar layar: cleanup tidak melempar.
 */
import { act, createElement, useState } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { dataLokal } from '@/lib/store';
import type { PullData, RumahPull } from '@/lib/types';
import { ScanScreen } from './ScanScreen';

const palsu = vi.hoisted(() => ({
  tangkapSukses: null as ((teks: string) => void) | null,
  jumlahStop: 0,
  modeStart: 'sukses' as 'sukses' | 'gagal',
  transisi: false,
}));

vi.mock('html5-qrcode', () => ({
  Html5Qrcode: class {
    constructor(_elementId: string) {
      void _elementId;
    }
    async start(
      _kamera: unknown,
      _konfig: unknown,
      sukses: (teks: string) => void,
    ): Promise<void> {
      if (palsu.modeStart === 'gagal') throw new Error('izin kamera ditolak');
      palsu.tangkapSukses = sukses;
    }
    async stop(): Promise<void> {
      palsu.jumlahStop++;
      // Persis library asli: lemparan SINKRON (string) pada kondisi ini.
      if (palsu.transisi) throw 'Cannot transition to a new state, already under transition';
      if (palsu.modeStart === 'gagal') throw 'Cannot stop, scanner is not running or paused.';
      palsu.transisi = true;
      await new Promise((r) => setTimeout(r, 20));
      palsu.transisi = false;
    }
    getRunningTrackCapabilities(): Record<string, unknown> {
      return {};
    }
    async applyVideoConstraints(): Promise<void> {}
  },
}));

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

const rumahKulon: RumahPull = {
  id: 'rumah-gk1',
  kode_rumah: 'GK-01',
  zona_id: 'zona-kulon',
  alamat: 'Gang Kulon No. 1',
  nomor_rumah: '1',
  nama_kepala_keluarga: 'Asep Sunandar',
  nominal_default: 2000,
  status_hunian: 'dihuni',
  dihapus: false,
};

function pasangPull(): void {
  dataLokal.pull = {
    rumah: [rumahKulon],
    qr: [{ id: 'qr-1', rumah_id: 'rumah-gk1', isi_qr: 'TOKEN-GK-01', dihapus: false }],
  } as unknown as PullData;
}

async function flush(ms = 80): Promise<void> {
  await act(async () => {
    await new Promise((r) => setTimeout(r, ms));
  });
}

/** Tiruan alur App: scan sukses → layar pindai dicopot, form tampil. */
function LayarUji({ catat }: { catat: (r: RumahPull, m: string, q: string | null) => void }) {
  const [form, setForm] = useState(false);
  if (form) return createElement('p', null, 'FORM-PENCATATAN');
  return createElement(ScanScreen, {
    onCatat: (r: RumahPull, m: 'scan_qr' | 'manual', q: string | null) => {
      catat(r, m, q);
      setForm(true);
    },
    onKembali: () => undefined,
  });
}

describe('ScanScreen — regresi layar putih 2026-12-09', () => {
  let wadah: HTMLDivElement;
  let root: Root;

  beforeEach(() => {
    palsu.tangkapSukses = null;
    palsu.jumlahStop = 0;
    palsu.modeStart = 'sukses';
    palsu.transisi = false;
    pasangPull();
    wadah = document.createElement('div');
    document.body.appendChild(wadah);
    root = createRoot(wadah);
  });

  afterEach(async () => {
    await act(async () => {
      root.unmount();
    });
    wadah.remove();
    dataLokal.pull = null;
  });

  it('A: scan QR rumah zona lain berhasil → form tampil, aplikasi tidak kosong, stop hanya sekali', async () => {
    const catat = vi.fn();
    await act(async () => {
      root.render(createElement(LayarUji, { catat }));
    });
    await flush();
    expect(palsu.tangkapSukses).not.toBeNull();
    expect(wadah.textContent).toContain('Pindai QR Rumah');

    // QR terbaca → callback sukses library berjalan (di luar React).
    await act(async () => {
      palsu.tangkapSukses?.('TOKEN-GK-01');
    });
    await flush(120);

    expect(catat).toHaveBeenCalledTimes(1);
    expect(catat.mock.calls[0][0].kode_rumah).toBe('GK-01');
    expect(catat.mock.calls[0][1]).toBe('scan_qr');
    // Kunci regresi: root TIDAK dicopot — form tampil menggantikan layar pindai.
    expect(wadah.textContent).toContain('FORM-PENCATATAN');
    // stop() library hanya dijalankan satu kali lewat PengamanPemindai.
    expect(palsu.jumlahStop).toBe(1);
  });

  it('B: QR tak dikenal → pesan galat dan layar pindai tetap tampil', async () => {
    const catat = vi.fn();
    await act(async () => {
      root.render(createElement(LayarUji, { catat }));
    });
    await flush();
    await act(async () => {
      palsu.tangkapSukses?.('ISI-QR-ASING-TIDAK-DIKENAL');
    });
    await flush();
    expect(catat).not.toHaveBeenCalled();
    expect(wadah.textContent).toContain('QR tidak dikenal');
    expect(wadah.textContent).toContain('Pindai QR Rumah');
    expect(palsu.jumlahStop).toBe(0);
  });

  it('C: kamera gagal mulai lalu layar ditutup → cleanup tidak melempar, root tetap hidup', async () => {
    palsu.modeStart = 'gagal';
    const catat = vi.fn();
    await act(async () => {
      root.render(createElement(LayarUji, { catat }));
    });
    await flush();
    expect(wadah.textContent).toContain('Kamera tidak dapat dipakai');

    // Petugas mengetuk tab lain / kembali: ScanScreen dicopot. Di kode lama,
    // stop() di cleanup melempar sinkron di titik ini dan aplikasi kosong.
    await act(async () => {
      root.render(createElement('p', null, 'LAYAR-LAIN'));
    });
    await flush(500);
    expect(wadah.textContent).toContain('LAYAR-LAIN');
  });
});
