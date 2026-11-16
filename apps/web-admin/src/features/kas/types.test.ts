import { describe, expect, it } from 'vitest';
import { infoNomorKas, keBuku, LABEL_BUKU, LABEL_SUMBER, labelSumber, tautanNomorKas } from './types';

describe('label sumber kas', () => {
  it('mengenal sumber denda', () => {
    expect(LABEL_SUMBER.denda).toBe('Denda');
    expect(labelSumber('denda')).toBe('Denda');
    expect(labelSumber('jimpitan')).toBe('Jimpitan');
    expect(labelSumber('lainnya')).toBe('lainnya');
  });
});

describe('buku kas (K-38)', () => {
  it('membaca buku & jenis dari awalan nomor KM/KK/DM/DK', () => {
    expect(infoNomorKas('KM-2026-000001')).toEqual({ buku: 'kas_rt', jenis: 'masuk' });
    expect(infoNomorKas('KK-2026-000002')).toEqual({ buku: 'kas_rt', jenis: 'keluar' });
    expect(infoNomorKas('DM-2026-000001')).toEqual({ buku: 'denda', jenis: 'masuk' });
    expect(infoNomorKas('DK-2026-000003')).toEqual({ buku: 'denda', jenis: 'keluar' });
    expect(infoNomorKas('X-1')).toBeNull();
  });
  it('tautan nomor kas membuka buku yang benar', () => {
    expect(tautanNomorKas('DM-2026-000001')).toBe('/kas?buku=denda&cari=DM-2026-000001');
    expect(tautanNomorKas('KM-2026-000001')).toBe('/kas?cari=KM-2026-000001');
  });
  it('label & normalisasi buku', () => {
    expect(LABEL_BUKU[keBuku('denda')]).toBe('Kas Denda');
    expect(LABEL_BUKU[keBuku(undefined)]).toBe('Kas RT');
    expect(keBuku('sembarang')).toBe('kas_rt');
  });
});
