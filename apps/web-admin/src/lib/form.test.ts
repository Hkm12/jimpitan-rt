import { describe, expect, it, vi } from 'vitest';
import { ApiError } from './http';
import { kosongJadiNull, terapkanGalatApi } from './form';

describe('terapkanGalatApi', () => {
  it('memasang galat field yang ada di form & mengembalikan pesan sisanya', () => {
    const setError = vi.fn();
    const galat = new ApiError(422, 'VALIDASI_GAGAL', 'Data yang dikirim tidak valid.', {
      kode_rumah: ['Kode rumah sudah dipakai.'],
      lainnya: ['Galat di luar form.'],
    });
    const { pesan } = terapkanGalatApi(galat, setError, ['kode_rumah', 'alamat']);
    expect(setError).toHaveBeenCalledWith('kode_rumah', { type: 'server', message: 'Kode rumah sudah dipakai.' });
    expect(setError).toHaveBeenCalledTimes(1);
    expect(pesan).toBe('Data yang dikirim tidak valid. Galat di luar form.');
  });
  it('mendukung pemetaan nama field (mis. pengaturan.0.nilai)', () => {
    const setError = vi.fn();
    const galat = new ApiError(422, 'VALIDASI_GAGAL', 'Data yang dikirim tidak valid.', { 'pengaturan.3.nilai': ['Format salah.'] });
    const { pesan } = terapkanGalatApi(galat, setError, ['versi_minimum'], { 'pengaturan.3.nilai': 'versi_minimum' });
    expect(setError).toHaveBeenCalledWith('versi_minimum', expect.objectContaining({ message: 'Format salah.' }));
    expect(pesan).toBe('Periksa kembali isian yang ditandai.');
  });
  it('galat tanpa detail mengembalikan error.pesan', () => {
    const { pesan } = terapkanGalatApi(new ApiError(409, 'SUPER_ADMIN_TERAKHIR', 'Minimal harus ada satu Super Admin aktif.'), vi.fn(), []);
    expect(pesan).toBe('Minimal harus ada satu Super Admin aktif.');
  });
  it('kosongJadiNull', () => {
    expect(kosongJadiNull('  ')).toBeNull();
    expect(kosongJadiNull(' a ')).toBe('a');
    expect(kosongJadiNull(undefined)).toBeNull();
  });
});
