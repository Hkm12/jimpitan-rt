import { AxiosError, AxiosHeaders, type AxiosAdapter, type InternalAxiosRequestConfig } from 'axios';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { ApiError, aturPenanganSesi, bersihkanParam, http, keApiError, namaBerkasDariHeader } from './http';

function galatAxios(status: number, data: unknown): AxiosError {
  const config = { headers: new AxiosHeaders() } as InternalAxiosRequestConfig;
  return new AxiosError('gagal', 'ERR_BAD_RESPONSE', config, null, {
    status,
    statusText: '',
    data,
    headers: {},
    config,
  });
}

describe('keApiError', () => {
  it('memetakan format { error: { kode, pesan, detail } }', () => {
    const g = keApiError(
      galatAxios(422, { error: { kode: 'VALIDASI_GAGAL', pesan: 'Data yang dikirim tidak valid.', detail: { kode_rumah: ['Kode rumah sudah dipakai.'] } } }),
    );
    expect(g).toBeInstanceOf(ApiError);
    expect(g.status).toBe(422);
    expect(g.kode).toBe('VALIDASI_GAGAL');
    expect(g.pesan).toBe('Data yang dikirim tidak valid.');
    expect(g.galatField('kode_rumah')).toBe('Kode rumah sudah dipakai.');
  });
  it('galat aturan bisnis 409 tanpa detail', () => {
    const g = keApiError(galatAxios(409, { error: { kode: 'ZONA_MASIH_DIPAKAI', pesan: 'Zona masih dipakai oleh rumah.' } }));
    expect(g.kode).toBe('ZONA_MASIH_DIPAKAI');
    expect(g.detail).toEqual({});
  });
  it('respons non-standar memakai pesan bawaan & menyimpan data', () => {
    const g = keApiError(galatAxios(422, { data: { galat: [{ baris: 2, pesan: 'x' }] } }));
    expect(g.kode).toBe('HTTP_422');
    expect(g.data).toEqual({ galat: [{ baris: 2, pesan: 'x' }] });
    expect(keApiError(galatAxios(500, '<html>')).pesan).toBe('Terjadi kesalahan pada server.');
  });
  it('galat jaringan', () => {
    const g = keApiError(new AxiosError('Network Error', 'ERR_NETWORK'));
    expect(g.status).toBe(0);
    expect(g.kode).toBe('JARINGAN');
  });
  it('Error biasa', () => {
    expect(keApiError(new Error('boom')).pesan).toBe('boom');
  });
});

describe('bersihkanParam', () => {
  it('membuang nilai kosong & mengubah boolean ke 1/0', () => {
    expect(bersihkanParam({ a: '', b: undefined, c: null, d: 'x', e: true, f: false, g: 0, h: [], i: ['1'] })).toEqual({
      d: 'x',
      e: 1,
      f: 0,
      g: 0,
      i: ['1'],
    });
  });
});

describe('namaBerkasDariHeader', () => {
  it('membaca filename dari Content-Disposition', () => {
    expect(namaBerkasDariHeader('attachment; filename=jimpitan-2026-W47.csv', 'x.csv')).toBe('jimpitan-2026-W47.csv');
    expect(namaBerkasDariHeader('attachment; filename="kas.csv"', 'x.csv')).toBe('kas.csv');
    expect(namaBerkasDariHeader("attachment; filename*=UTF-8''laporan%20kas.csv", 'x.csv')).toBe('laporan kas.csv');
    expect(namaBerkasDariHeader(undefined, 'x.csv')).toBe('x.csv');
  });
});

describe('interceptor sesi', () => {
  const adapterAsli = http.defaults.adapter;
  afterEach(() => {
    http.defaults.adapter = adapterAsli;
    aturPenanganSesi({});
  });

  const adapterGagal = (status: number, body: unknown): AxiosAdapter => (config) =>
    Promise.reject(
      new AxiosError('gagal', 'ERR_BAD_REQUEST', config, null, { status, statusText: '', data: body, headers: {}, config }),
    );

  it('401 memanggil penangan sesi berakhir lalu melempar ApiError', async () => {
    const sesiBerakhir = vi.fn();
    aturPenanganSesi({ sesiBerakhir });
    http.defaults.adapter = adapterGagal(401, { error: { kode: 'TIDAK_TERAUTENTIKASI', pesan: 'Silakan login terlebih dahulu.' } });
    await expect(http.get('/rumah')).rejects.toMatchObject({ status: 401, kode: 'TIDAK_TERAUTENTIKASI' });
    expect(sesiBerakhir).toHaveBeenCalledTimes(1);
  });

  it('lewatiPenangananSesi tidak memicu penangan (dipakai saat login)', async () => {
    const sesiBerakhir = vi.fn();
    aturPenanganSesi({ sesiBerakhir });
    http.defaults.adapter = adapterGagal(401, { error: { kode: 'LOGIN_GAGAL', pesan: 'Username atau password salah.' } });
    await expect(http.post('/auth/login', {}, { lewatiPenangananSesi: true })).rejects.toMatchObject({ kode: 'LOGIN_GAGAL' });
    expect(sesiBerakhir).not.toHaveBeenCalled();
  });

  it('403 WAJIB_GANTI_PASSWORD memanggil penangan wajib ganti password', async () => {
    const wajibGantiPassword = vi.fn();
    aturPenanganSesi({ wajibGantiPassword });
    http.defaults.adapter = adapterGagal(403, { error: { kode: 'WAJIB_GANTI_PASSWORD', pesan: 'Anda wajib mengganti password terlebih dahulu.' } });
    await expect(http.get('/dashboard')).rejects.toBeInstanceOf(ApiError);
    expect(wajibGantiPassword).toHaveBeenCalledTimes(1);
  });

  it('419 mencoba ulang sekali setelah mengambil cookie CSRF', async () => {
    let panggilan = 0;
    http.defaults.adapter = (config) => {
      panggilan++;
      if (panggilan === 1) return adapterGagal(419, { error: { kode: 'CSRF_TIDAK_VALID', pesan: 'Sesi kedaluwarsa.' } })(config);
      return Promise.resolve({ status: 200, statusText: 'OK', data: { data: { ok: true } }, headers: {}, config });
    };
    // Request cookie CSRF memakai instance axios global: cegat lewat fetch-less stub.
    const axiosMod = await import('axios');
    const spy = vi.spyOn(axiosMod.default, 'get').mockResolvedValue({ status: 204 });
    const res = await http.post('/kas', {});
    expect(res.data).toEqual({ data: { ok: true } });
    expect(panggilan).toBe(2);
    expect(spy).toHaveBeenCalledWith('/sanctum/csrf-cookie', expect.anything());
    spy.mockRestore();
  });
});
