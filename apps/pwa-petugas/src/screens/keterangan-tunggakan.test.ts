// @vitest-environment jsdom
/**
 * Keterangan tunggakan di Zona Saya & Rekap Bulanan: kalimat dari server
 * tampil sebagai baris kecil di bawah status bulan ini (daftar/tabel maupun
 * rincian); respons server lama tanpa field tunggakan/keterangan tampil
 * seperti semula dan tidak crash.
 */
import { act, createElement } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type {
  RekapBulananResponsData,
  RekapBulananRumahResponsData,
  ZonaSayaResponsData,
  ZonaSayaRumahResponsData,
} from '@/lib/types';

const palsu = vi.hoisted(() => ({
  zonaSaya: null as ZonaSayaResponsData | null,
  zonaSayaRumah: null as ZonaSayaRumahResponsData | null,
  rekapBulanan: null as RekapBulananResponsData | null,
  rekapBulananRumah: null as RekapBulananRumahResponsData | null,
}));

vi.mock('@/lib/api', () => ({
  GalatJaringan: class extends Error {},
  GalatServer: class extends Error {
    status = 500;
  },
  api: {
    zonaSaya: async () => palsu.zonaSaya,
    zonaSayaRumah: async () => palsu.zonaSayaRumah,
    rekapBulanan: async () => palsu.rekapBulanan,
    rekapBulananRumah: async () => palsu.rekapBulananRumah,
  },
}));

import { RekapBulananView } from './RekapBulananView';
import { ZonaSayaView } from './ZonaSayaView';

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

const KETERANGAN = 'Masih ada tunggakan November: Rp2.000.';
const KETERANGAN_LUNAS = 'Tunggakan November sudah dilunasi dari pembayaran Desember.';

function rumahZona(denganKeterangan: boolean) {
  return {
    rumah: {
      id: 'r1',
      kode_rumah: 'A-01',
      alamat: 'Jl. Mawar 1',
      nomor_rumah: null,
      nama_kepala_keluarga: 'Pak Ahmad',
    },
    target: 8000,
    saldo_awal: 0,
    terbayar_bulan_ini: 4000,
    total: 4000,
    kurang: 4000,
    lunas: false,
    status: 'belum_lunas',
    saldo_bulan_depan: 0,
    ...(denganKeterangan
      ? { tunggakan: [{ tahun: 2026, bulan: 11, nominal: 2000 }], keterangan: [KETERANGAN] }
      : {}),
  };
}

function siapkanData(denganKeterangan: boolean) {
  palsu.zonaSaya = {
    zona: { id: 'z1', nama: 'Blok A', urutan: 1 },
    tahun: 2026,
    bulan: 12,
    target: 8000,
    data_resmi_sampai: '2026-12-14',
    ringkasan: { total_rumah: 1, jumlah_lunas: 0, total_terkumpul: 4000 },
    rumah: [rumahZona(denganKeterangan)],
  };
  palsu.zonaSayaRumah = {
    ...rumahZona(denganKeterangan),
    tahun: 2026,
    bulan: 12,
    data_resmi_sampai: '2026-12-14',
    riwayat: [],
  };
  palsu.rekapBulanan = {
    tahun: 2026,
    bulan: 12,
    target: 8000,
    data_resmi_sampai: '2026-12-14',
    zona_saya_id: 'z1',
    minggu: [
      { periode_id: 'p1', label: 'Mg 1', tanggal_mulai: '2026-11-30', tanggal_sabtu: '2026-12-05' },
    ],
    zona: [
      {
        zona: { id: 'z1', nama: 'Blok A', urutan: 1 },
        data_resmi_sampai: '2026-12-14',
        ringkasan: { total_rumah: 1, jumlah_lunas: 1 },
        rumah: [
          {
            rumah: {
              id: 'r1',
              kode_rumah: 'A-01',
              alamat: null,
              nomor_rumah: null,
              nama_kepala_keluarga: 'Pak Ahmad',
            },
            sel: [{ periode_id: 'p1', nominal: 8000 }],
            target: 8000,
            saldo_awal: 0,
            terbayar_bulan_ini: 8000,
            total: 8000,
            kurang: 0,
            lunas: true,
            status: 'mencapai_target',
            ...(denganKeterangan ? { tunggakan: [], keterangan: [KETERANGAN_LUNAS] } : {}),
          },
        ],
      },
    ],
  };
  palsu.rekapBulananRumah = {
    ...rumahZona(denganKeterangan),
    ...(denganKeterangan ? { keterangan: [KETERANGAN_LUNAS] } : {}),
    tahun: 2026,
    bulan: 12,
    data_resmi_sampai: '2026-12-14',
    riwayat: [],
  };
}

let wadah: HTMLDivElement;
let root: Root;

beforeEach(() => {
  wadah = document.createElement('div');
  document.body.appendChild(wadah);
  root = createRoot(wadah);
});

afterEach(async () => {
  await act(async () => root.unmount());
  wadah.remove();
});

async function render(komponen: () => ReturnType<typeof createElement>) {
  await act(async () => {
    root.render(komponen());
  });
  // Beri kesempatan promise API palsu selesai dan state terpasang.
  await act(async () => {
    await new Promise((r) => setTimeout(r, 0));
  });
}

async function ketuk(teks: string) {
  const el = [...wadah.querySelectorAll('button, tr, th')].find((e) =>
    e.textContent?.includes(teks),
  );
  expect(el, `elemen berisi "${teks}"`).toBeTruthy();
  await act(async () => {
    el!.dispatchEvent(new MouseEvent('click', { bubbles: true }));
  });
  await act(async () => {
    await new Promise((r) => setTimeout(r, 0));
  });
}

describe('keterangan tunggakan — Zona Saya', () => {
  it('tampil di bawah status pada daftar dan rincian', async () => {
    siapkanData(true);
    await render(() => createElement(ZonaSayaView));
    expect(wadah.textContent).toContain('Kurang Rp 4.000');
    expect(wadah.textContent).toContain(KETERANGAN);
    expect(wadah.textContent!.indexOf(KETERANGAN)).toBeGreaterThan(
      wadah.textContent!.indexOf('Kurang Rp 4.000'),
    );

    await ketuk('A-01');
    expect(wadah.textContent).toContain('Kurang Rp 4.000 lagi untuk lunas bulan ini.');
    expect(wadah.textContent).toContain(KETERANGAN);
  });

  it('server lama tanpa field: tampil seperti semula, tanpa keterangan', async () => {
    siapkanData(false);
    await render(() => createElement(ZonaSayaView));
    expect(wadah.textContent).toContain('Kurang Rp 4.000');
    expect(wadah.textContent).not.toContain('tunggakan');
  });
});

describe('keterangan tunggakan — Rekap Bulanan', () => {
  it('tampil di bawah chip LUNAS pada tabel dan rincian', async () => {
    siapkanData(true);
    await render(() => createElement(RekapBulananView));
    expect(wadah.textContent).toContain('LUNAS');
    expect(wadah.textContent).toContain(KETERANGAN_LUNAS);
    expect(wadah.textContent!.indexOf(KETERANGAN_LUNAS)).toBeGreaterThan(
      wadah.textContent!.indexOf('LUNAS'),
    );

    await ketuk('A-01');
    expect(wadah.textContent).toContain(KETERANGAN_LUNAS);
  });

  it('server lama tanpa field: tampil seperti semula, tanpa keterangan', async () => {
    siapkanData(false);
    await render(() => createElement(RekapBulananView));
    expect(wadah.textContent).toContain('LUNAS');
    expect(wadah.textContent).not.toContain('tunggakan');
  });
});
