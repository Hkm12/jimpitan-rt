// @vitest-environment jsdom
/**
 * Tes integrasi gerbang zona di momen pindai (koreksi UX 2026-12-09 malam).
 *
 * Mereplikasi video laporan Ilham: akun Hakim (petugas1, Gang Wetan) dari
 * sesi login LAMA — profil tersimpan di perangkat berasal dari sebelum
 * server mengirim `petugas.zona`, jadi profil lokal tidak memuat zona.
 * Perilaku lama: scan QR GK-01 (Gang Kulon) membuka form, nominal terisi,
 * catatan masuk outbox, lalu ditolak server saat sinkron. Perilaku baru yang
 * diuji di sini: peringatan zona muncul SEKETIKA saat scan/kode diserahkan,
 * form TIDAK pernah terbuka, outbox tetap kosong, dan petugas tetap berada
 * di layar pindai.
 *
 * Bagian kedua (pertanyaan lanjutan Ilham malam yang sama): anti-ganda.
 * Dari kode terbukti dialog "Sudah dicatat oleh [nama] pukul [jam]" memang
 * sudah tampil di momen pindai sebelum form sejak 1.1.0 — dan Ilham
 * memverifikasi sendiri di perangkatnya (22:35) bahwa perilakunya sudah
 * benar, jadi jalur anti-ganda TIDAK diubah sama sekali; tes kasus (b) di
 * bawah mengunci perilaku aslinya apa adanya (termasuk pendaratan kembali
 * ke Beranda setelah dialog ditutup). Kasus (a) catatan milik sendiri →
 * dialog ubah lebih dulu, tidak pernah duplikat diam-diam.
 *
 * Bagian ketiga (permintaan UX Ilham 22:35): setelah petugas MENYIMPAN
 * catatan dari alur pindai (scan/kode manual), aplikasi kembali OTOMATIS ke
 * layar pindai dengan catatan kecil "Terakhir tersimpan: …" — bukan ke
 * Beranda/Riwayat — agar rumah berikutnya langsung bisa dipindai.
 */
import { act, createElement } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import App from './App';
import { geserTanggal, hariIniWib, labelJam } from '@/lib/format';
import { dataLokal } from '@/lib/store';
import type { PullData } from '@/lib/types';

const idb = vi.hoisted(() => ({ data: new Map<string, unknown>() }));

vi.mock('idb-keyval', () => ({
  createStore: () => ({}),
  get: async (key: string) => idb.data.get(key),
  set: async (key: string, val: unknown) => {
    idb.data.set(key, val);
  },
  del: async (key: string) => {
    idb.data.delete(key);
  },
}));

vi.mock('@/lib/api', async (importOriginal) => {
  const asli = await importOriginal<typeof import('@/lib/api')>();
  return {
    ...asli,
    tetapkanPenanganSesi: () => undefined,
    api: {
      ...asli.api,
      rekapSaya: async () => {
        throw new Error('offline saat uji');
      },
      logout: async () => undefined,
    },
  };
});

vi.mock('@/lib/sync', async (importOriginal) => {
  const asli = await importOriginal<typeof import('@/lib/sync')>();
  return {
    ...asli,
    sinkronSekarang: async () => undefined,
    pasangPemicuSinkron: () => undefined,
  };
});

const pindai = vi.hoisted(() => ({
  tangkapSukses: null as ((teks: string) => void) | null,
  jumlahStart: 0,
  jumlahStop: 0,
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
      pindai.jumlahStart++;
      pindai.tangkapSukses = sukses;
    }
    async stop(): Promise<void> {
      pindai.jumlahStop++;
    }
    getRunningTrackCapabilities(): Record<string, unknown> {
      return {};
    }
    async applyVideoConstraints(): Promise<void> {}
  },
}));

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

function buatPull(ubah: Partial<PullData> = {}): PullData {
  const hariIni = hariIniWib();
  return {
    cursor: 'uji',
    snapshot_penuh: true,
    waktu_server: new Date().toISOString(),
    epoch_ms: 0,
    pengaturan: { rt_nama: 'RT 01', versi_minimum: null, prefix_qr: 'JRT1:', target_bulanan: 8000 },
    lunas_bulanan: [],
    zona: [
      { id: 'zona-wetan', nama: 'Gang Wetan', urutan: 1, dihapus: false },
      { id: 'zona-kulon', nama: 'Gang Kulon', urutan: 2, dihapus: false },
    ],
    rumah: [
      {
        id: 'rumah-gw1',
        kode_rumah: 'GW-01',
        zona_id: 'zona-wetan',
        alamat: 'Gang Wetan No. 1',
        nomor_rumah: '1',
        nama_kepala_keluarga: 'Slamet Riyadi',
        nominal_default: 2000,
        status_hunian: 'dihuni',
        dihapus: false,
      },
      {
        id: 'rumah-gk1',
        kode_rumah: 'GK-01',
        zona_id: 'zona-kulon',
        alamat: 'Gang Kulon No. 1',
        nomor_rumah: '1',
        nama_kepala_keluarga: 'Asep Sunandar',
        nominal_default: 2000,
        status_hunian: 'dihuni',
        dihapus: false,
      },
    ],
    qr: [
      { id: 'qr-gw', rumah_id: 'rumah-gw1', isi_qr: 'TOKEN-GW-01', dihapus: false },
      { id: 'qr-gk', rumah_id: 'rumah-gk1', isi_qr: 'TOKEN-GK-01', dihapus: false },
    ],
    periode: [
      {
        id: 'periode-1',
        kode: '2026-W50',
        tanggal_mulai: geserTanggal(hariIni, -3),
        tanggal_selesai: geserTanggal(hariIni, 3),
        status: 'dibuka',
        ditutup_at: null,
      },
    ],
    jadwal: [
      {
        id: 'jadwal-1',
        periode_id: 'periode-1',
        tanggal_tugas: hariIni,
        jam_mulai: '19:30',
        jam_selesai: '22:00',
        status: 'terjadwal',
        catatan: null,
        zona: { id: 'zona-wetan', nama: 'Gang Wetan' },
      },
    ],
    tugas: [
      {
        id: 'tugas-1',
        jadwal_id: 'jadwal-1',
        periode_id: 'periode-1',
        status: 'berlangsung',
        jumlah_rumah: 27,
        total_tercatat: 0,
        uang_diserahkan: null,
        diserahkan_at: null,
        catatan_petugas: null,
        updated_at: null,
      },
    ],
    absensi: [
      {
        id: 'absen-1',
        jadwal_id: 'jadwal-1',
        status: 'hadir',
        waktu_masuk: new Date().toISOString(),
        waktu_pulang: null,
      },
    ],
    pencatatan: [],
    ...ubah,
  };
}

/** Profil Hakim versi sesi LAMA: tanpa field zona sama sekali. */
function profilLama(): Record<string, unknown> {
  return {
    id: 'user-1',
    nama: 'Hakim',
    username: 'petugas1',
    email: null,
    peran: 'petugas',
    wajib_ganti_password: false,
    login_terakhir_at: null,
    petugas: { id: 'petugas-1', kode_petugas: 'P001', no_hp: null, ketua_zona: null },
  };
}

/** Profil sesi BARU: zona permanen ikut terkirim server. */
function profilBaru(): Record<string, unknown> {
  const p = profilLama();
  (p.petugas as Record<string, unknown>).zona = { id: 'zona-wetan', nama: 'Gang Wetan' };
  return p;
}

async function flush(ms = 120): Promise<void> {
  await act(async () => {
    await new Promise((r) => setTimeout(r, ms));
  });
}

function tombol(wadah: HTMLElement, teks: string): HTMLButtonElement {
  const el = [...wadah.querySelectorAll('button')].find((b) => b.textContent?.includes(teks));
  if (!el) throw new Error(`Tombol "${teks}" tidak ditemukan`);
  return el as HTMLButtonElement;
}

async function klik(el: Element): Promise<void> {
  await act(async () => {
    el.dispatchEvent(new MouseEvent('click', { bubbles: true }));
  });
  await flush();
}

async function bukaPindai(wadah: HTMLElement): Promise<void> {
  await klik(tombol(wadah, 'Scan QR Rumah'));
  await flush(200);
  expect(wadah.textContent).toContain('Pindai QR Rumah');
  expect(pindai.tangkapSukses).not.toBeNull();
}

describe('App — gerbang zona di momen pindai', () => {
  let wadah: HTMLDivElement;
  let root: Root;

  beforeEach(() => {
    pindai.tangkapSukses = null;
    pindai.jumlahStart = 0;
    pindai.jumlahStop = 0;
    idb.data.clear();
    idb.data.set('pull', buatPull());
    idb.data.set('pull-at', new Date().toISOString());
    idb.data.set('outbox', []);
    localStorage.clear();
    wadah = document.createElement('div');
    document.body.appendChild(wadah);
    root = createRoot(wadah);
  });

  afterEach(async () => {
    await act(async () => {
      root.unmount();
    });
    wadah.remove();
    localStorage.clear();
    idb.data.clear();
    dataLokal.pull = null;
    dataLokal.outbox = [];
  });

  async function renderDenganSesi(profil: Record<string, unknown>): Promise<void> {
    localStorage.setItem('nextara-pwa:token', 'token-uji');
    localStorage.setItem('nextara-pwa:profil', JSON.stringify(profil));
    await act(async () => {
      root.render(createElement(App));
    });
    await flush(200);
    expect(wadah.textContent).toContain('Scan QR Rumah');
  }

  it('video Ilham: sesi profil lama, scan QR luar zona → peringatan seketika, form tidak terbuka, outbox kosong, tetap di layar pindai', async () => {
    await renderDenganSesi(profilLama());
    await bukaPindai(wadah);
    const startAwal = pindai.jumlahStart;

    await act(async () => {
      pindai.tangkapSukses?.('TOKEN-GK-01');
    });
    await flush();

    // Peringatan zona tampil SEKETIKA dengan kedua nama zona disebut.
    expect(wadah.textContent).toContain('Di luar zona tugas');
    expect(wadah.textContent).toContain(
      'Rumah ini di Gang Kulon. Zona tugasmu Gang Wetan, jadi rumah ini hanya bisa dilihat, tidak bisa dicatat.',
    );
    // Form pencatatan TIDAK pernah terbuka (tidak ada kolom nominal).
    expect(wadah.textContent).not.toContain('Nominal diterima');
    // Tidak ada catatan/outbox yang dibuat.
    expect(dataLokal.outbox).toHaveLength(0);
    // Petugas tetap di layar pindai, bukan terlempar ke Beranda.
    expect(wadah.textContent).toContain('Pindai QR Rumah');

    // Tutup peringatan → pemindai dipasang ulang (kamera siap memindai lagi).
    await klik(tombol(wadah, 'Tutup'));
    expect(wadah.textContent).not.toContain('Di luar zona tugas');
    expect(pindai.jumlahStart).toBeGreaterThan(startAwal);

    // Scan rumah zona sendiri sesudahnya berjalan normal: form terbuka.
    await act(async () => {
      pindai.tangkapSukses?.('TOKEN-GW-01');
    });
    await flush();
    expect(wadah.textContent).toContain('Nominal diterima');
    expect(dataLokal.outbox).toHaveLength(0);
  });

  it('kode manual luar zona → peringatan yang sama, form tidak terbuka, outbox kosong', async () => {
    await renderDenganSesi(profilLama());
    await bukaPindai(wadah);

    const input = wadah.querySelector('input[placeholder="Contoh: A1"]') as HTMLInputElement;
    expect(input).not.toBeNull();
    const setter = Object.getOwnPropertyDescriptor(window.HTMLInputElement.prototype, 'value')!.set!;
    await act(async () => {
      setter.call(input, 'GK-01');
      input.dispatchEvent(new Event('input', { bubbles: true }));
    });
    const form = input.closest('form');
    expect(form).not.toBeNull();
    await act(async () => {
      form!.dispatchEvent(new Event('submit', { bubbles: true, cancelable: true }));
    });
    await flush();

    expect(wadah.textContent).toContain('Di luar zona tugas');
    expect(wadah.textContent).toContain('Rumah ini di Gang Kulon.');
    expect(wadah.textContent).not.toContain('Nominal diterima');
    expect(dataLokal.outbox).toHaveLength(0);
    expect(wadah.textContent).toContain('Pindai QR Rumah');
  });

  it('profil baru dengan zona: scan luar zona tetap ditolak di momen pindai', async () => {
    await renderDenganSesi(profilBaru());
    await bukaPindai(wadah);

    await act(async () => {
      pindai.tangkapSukses?.('TOKEN-GK-01');
    });
    await flush();

    expect(wadah.textContent).toContain('Di luar zona tugas');
    expect(wadah.textContent).not.toContain('Nominal diterima');
    expect(dataLokal.outbox).toHaveLength(0);
  });

  it('dobel scan kasus (b): rumah sudah dicatat rekan seregu (penanda ada di pull) → dialog "Sudah dicatat oleh … pukul …" di momen pindai, form tidak terbuka (perilaku asli terverifikasi Ilham — tidak diubah)', async () => {
    const dicatat = '2026-12-09T19:45:00+07:00';
    idb.data.set(
      'pull',
      buatPull({
        pencatatan: [
          {
            id: 'p-lain',
            periode_id: 'periode-1',
            rumah_id: 'rumah-gw1',
            milik_saya: false,
            status_data: 'aktif',
            petugas_kode: 'P005',
            petugas_nama: 'Raka Pradana',
            dicatat_at_perangkat: dicatat,
          },
        ],
      }),
    );
    await renderDenganSesi(profilLama());
    await bukaPindai(wadah);

    await act(async () => {
      pindai.tangkapSukses?.('TOKEN-GW-01');
    });
    await flush();

    // Peringatan tampil di MOMEN pindai, sebelum form — inti perilaku yang
    // Ilham nyatakan sudah benar dari uji perangkatnya sendiri.
    expect(wadah.textContent).toContain('Sudah dicatat');
    expect(wadah.textContent).toContain(
      `Rumah GW-01 sudah dicatat oleh Raka Pradana pukul ${labelJam(dicatat)}.`,
    );
    // Form tidak dibuka dan tidak ada catatan/outbox baru.
    expect(wadah.textContent).not.toContain('Nominal diterima');
    expect(dataLokal.outbox).toHaveLength(0);

    // Perilaku asli setelah dialog ditutup: kembali ke Beranda (layar pindai
    // sudah ditutup sebelum dialog tampil). Ini bagian dari versi yang
    // Ilham verifikasi sendiri — dipertahankan apa adanya.
    await klik(tombol(wadah, 'Tutup'));
    expect(wadah.textContent).not.toContain('Sudah dicatat');
    expect(wadah.textContent).toContain('Scan QR Rumah');
    expect(wadah.textContent).not.toContain('Pindai QR Rumah');
  });

  it('dobel scan kasus (a): rumah sudah dicatat diri sendiri (di server) → dialog ubah muncul lebih dulu, form tidak langsung terbuka, tidak ada catatan baru', async () => {
    idb.data.set(
      'pull',
      buatPull({
        pencatatan: [
          {
            id: 'p-saya',
            periode_id: 'periode-1',
            rumah_id: 'rumah-gw1',
            tugas_id: 'tugas-1',
            milik_saya: true,
            nominal_tagihan: 2000,
            nominal_diterima: 2000,
            status: 'terkumpul',
            metode_input: 'scan_qr',
            catatan: null,
            dicatat_at_perangkat: '2026-12-09T19:40:00+07:00',
            versi: 1,
            status_data: 'aktif',
            dibatalkan_via: null,
            alasan_batal: null,
          },
        ],
      }),
    );
    await renderDenganSesi(profilLama());
    await bukaPindai(wadah);

    await act(async () => {
      pindai.tangkapSukses?.('TOKEN-GW-01');
    });
    await flush();

    // Bukan form baru yang terbuka, melainkan konfirmasi mengubah catatan
    // yang sudah ada — scan ulang tidak pernah membuat duplikat diam-diam.
    expect(wadah.textContent).toContain('Rumah GW-01 sudah Anda catat');
    expect(wadah.textContent).not.toContain('Nominal diterima');
    expect(dataLokal.outbox).toHaveLength(0);
  });

  it('setelah simpan dari alur pindai (kode manual di layar pindai) → otomatis kembali ke layar pindai dengan catatan "Terakhir tersimpan"', async () => {
    await renderDenganSesi(profilBaru());
    await bukaPindai(wadah);

    // Kode manual rumah zona sendiri → form terbuka.
    const input = wadah.querySelector('input[placeholder="Contoh: A1"]') as HTMLInputElement;
    expect(input).not.toBeNull();
    const setter = Object.getOwnPropertyDescriptor(window.HTMLInputElement.prototype, 'value')!.set!;
    await act(async () => {
      setter.call(input, 'GW-01');
      input.dispatchEvent(new Event('input', { bubbles: true }));
    });
    const formEl = input.closest('form');
    expect(formEl).not.toBeNull();
    await act(async () => {
      formEl!.dispatchEvent(new Event('submit', { bubbles: true, cancelable: true }));
    });
    await flush();
    expect(wadah.textContent).toContain('Nominal diterima');

    // Pencatatan manual wajib berisi catatan (aturan produk yang sudah ada):
    // isi dulu, baru simpan.
    const areaCatatan = wadah.querySelector('textarea') as HTMLTextAreaElement;
    expect(areaCatatan).not.toBeNull();
    const setterTeks = Object.getOwnPropertyDescriptor(
      window.HTMLTextAreaElement.prototype,
      'value',
    )!.set!;
    await act(async () => {
      setterTeks.call(areaCatatan, 'Uji alur kembali ke layar pindai');
      areaCatatan.dispatchEvent(new Event('input', { bubbles: true }));
    });

    // Simpan (nominal bawaan = tagihan penuh).
    await klik(tombol(wadah, 'Simpan'));
    await flush(300);

    // Catatan masuk outbox tepat satu…
    expect(dataLokal.outbox).toHaveLength(1);
    // …form tertutup dan petugas MENDARAT KEMBALI DI LAYAR PINDAI (bukan
    // Beranda/Riwayat), dengan penanda rumah terakhir yang tersimpan.
    expect(wadah.textContent).not.toContain('Nominal diterima');
    expect(wadah.textContent).toContain('Pindai QR Rumah');
    expect(wadah.textContent).toContain('Terakhir tersimpan: GW-01');
    // Pemindai aktif lagi untuk rumah berikutnya.
    expect(pindai.tangkapSukses).not.toBeNull();
  });
});
