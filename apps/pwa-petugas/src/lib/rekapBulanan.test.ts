import { describe, expect, it } from 'vitest';
import {
  barisZona,
  kunciBulan,
  pilihanBulan,
  tanggalSingkatDM,
  teksSel,
  urutkanZona,
} from './rekapBulanan';
import type { RekapBulananZonaData } from './types';

describe('pilihan bulan dropdown', () => {
  it('12 pilihan mundur dari bulan berjalan, melintasi tahun', () => {
    const p = pilihanBulan(2027, 2);
    expect(p).toHaveLength(12);
    expect(p[0]).toEqual({ tahun: 2027, bulan: 2, label: 'Februari 2027' });
    expect(p[2]).toEqual({ tahun: 2026, bulan: 12, label: 'Desember 2026' });
    expect(p[11]).toEqual({ tahun: 2026, bulan: 3, label: 'Maret 2026' });
    expect(kunciBulan(2026, 12)).toBe('2026-12');
    expect(kunciBulan(2027, 2)).toBe('2027-02');
  });
});

describe('teks sel mingguan', () => {
  it('nominal ribuan tanpa Rp, nol menjadi Kosong, null menjadi strip', () => {
    expect(teksSel(2000)).toBe('2.000');
    expect(teksSel(8000)).toBe('8.000');
    expect(teksSel(0)).toBe('Kosong');
    expect(teksSel(null)).toBe('–');
  });

  it('tanggal Sabtu singkat hari/bulan', () => {
    expect(tanggalSingkatDM('2026-12-05')).toBe('5/12');
    expect(tanggalSingkatDM('2026-12-26')).toBe('26/12');
  });
});

function zona(id: string, urutan: number): RekapBulananZonaData {
  return {
    zona: { id, nama: `Zona ${id}`, urutan },
    data_resmi_sampai: null,
    ringkasan: { total_rumah: 0, jumlah_lunas: 0 },
    rumah: [],
  };
}

describe('urutan zona', () => {
  it('zona saya paling atas, sisanya menurut urutan', () => {
    const daftar = [zona('kulon', 3), zona('wetan', 1), zona('tengah', 2)];
    expect(urutkanZona(daftar, 'tengah').map((z) => z.zona.id)).toEqual(['tengah', 'wetan', 'kulon']);
    expect(urutkanZona(daftar, null).map((z) => z.zona.id)).toEqual(['wetan', 'tengah', 'kulon']);
    expect(urutkanZona(daftar, 'tidak-ada').map((z) => z.zona.id)).toEqual(['wetan', 'tengah', 'kulon']);
  });
});

describe('baris tabel zona', () => {
  it('sel disejajarkan ke kolom minggu; periode tanpa sel menjadi strip', () => {
    const minggu = [
      { periode_id: 'p1', label: 'Mg 1', tanggal_mulai: '2026-11-30', tanggal_sabtu: '2026-12-05' },
      { periode_id: 'p2', label: 'Mg 2', tanggal_mulai: '2026-12-07', tanggal_sabtu: '2026-12-12' },
      { periode_id: 'p3', label: 'Mg 3', tanggal_mulai: '2026-12-14', tanggal_sabtu: '2026-12-19' },
    ];
    const z: RekapBulananZonaData = {
      ...zona('wetan', 1),
      rumah: [
        {
          rumah: { id: 'r1', kode_rumah: 'GW-01', alamat: null, nomor_rumah: null, nama_kepala_keluarga: 'Slamet' },
          // Sel tidak urut dan p2 tidak ada sama sekali.
          sel: [
            { periode_id: 'p3', nominal: 0 },
            { periode_id: 'p1', nominal: 8000 },
          ],
          target: 8000, saldo_awal: 0, terbayar_bulan_ini: 8000, total: 8000, kurang: 0,
          lunas: true, status: 'lunas_terverifikasi',
        },
      ],
    };
    const baris = barisZona(z, minggu);
    expect(baris).toHaveLength(1);
    expect(baris[0].selTeks).toEqual(['8.000', '–', 'Kosong']);
  });
});
