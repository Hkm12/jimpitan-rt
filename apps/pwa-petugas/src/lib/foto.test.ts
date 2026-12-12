import { describe, expect, it } from 'vitest';
import { ukuranPerkecil } from './foto';

describe('ukuranPerkecil', () => {
  it('membatasi sisi terpanjang ke 1600 dengan proporsi terjaga', () => {
    expect(ukuranPerkecil(3200, 2400)).toEqual({ lebar: 1600, tinggi: 1200 });
    expect(ukuranPerkecil(1200, 3000)).toEqual({ lebar: 640, tinggi: 1600 });
  });

  it('gambar yang sudah kecil tidak diperbesar', () => {
    expect(ukuranPerkecil(800, 600)).toEqual({ lebar: 800, tinggi: 600 });
    expect(ukuranPerkecil(1600, 1600)).toEqual({ lebar: 1600, tinggi: 1600 });
  });

  it('ukuran tidak valid menghasilkan nol', () => {
    expect(ukuranPerkecil(0, 100)).toEqual({ lebar: 0, tinggi: 0 });
  });
});
