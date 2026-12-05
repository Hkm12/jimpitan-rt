import { describe, expect, it } from 'vitest';
import { judulEntriOutbox, rincianAntrean, ringkasStatusSinkron } from './statusSinkron';
import type { EntriOutbox } from './types';
import { buatEntri, type DrafPencatatan } from './outbox';

const draf: DrafPencatatan = {
  id: 'eeeeeeee-0000-4000-8000-000000000001',
  tugasId: 'tugas-1',
  rumahId: 'rumah-1',
  qrToken: 'JRT-TOKEN-ABC',
  nominalTagihan: 2000,
  nominalDiterima: 2000,
  status: 'terkumpul',
  metodeInput: 'scan_qr',
  catatan: null,
  dicatatAt: new Date('2026-12-04T12:00:00Z'),
  versi: 1,
};

function entri(statusSync: EntriOutbox['statusSync'], ubah: Partial<DrafPencatatan> = {}): EntriOutbox {
  return { ...buatEntri({ ...draf, ...ubah }, new Date()), statusSync };
}

describe('ringkasStatusSinkron (indikator AppBar)', () => {
  it('sedang menyinkron didahulukan dari keadaan lain', () => {
    const r = ringkasStatusSinkron({ sedang: true, galat: 'x', jumlahTertunda: 3 });
    expect(r.keadaan).toBe('menyinkron');
    expect(r.lencana).toBe(3);
  });

  it('gagal bila putaran terakhir ber-galat dan tidak sedang berjalan', () => {
    const r = ringkasStatusSinkron({ sedang: false, galat: 'Server sibuk', jumlahTertunda: 0 });
    expect(r.keadaan).toBe('gagal');
    expect(r.label).toContain('gagal');
    expect(r.lencana).toBe(0);
  });

  it('antre bila masih ada entri tertunda', () => {
    const r = ringkasStatusSinkron({ sedang: false, galat: null, jumlahTertunda: 2 });
    expect(r.keadaan).toBe('antre');
    expect(r.label).toBe('2 data belum terkirim');
    expect(r.lencana).toBe(2);
  });

  it('sinkron penuh bila tidak ada antrean dan tidak ada galat', () => {
    const r = ringkasStatusSinkron({ sedang: false, galat: null, jumlahTertunda: 0 });
    expect(r.keadaan).toBe('sinkron');
    expect(r.label).toBe('Semua data terkirim');
    expect(r.lencana).toBe(0);
  });
});

describe('rincianAntrean & judulEntriOutbox (layar status)', () => {
  it('menghitung antrean per keadaan entri', () => {
    const outbox = [
      entri('tertunda'),
      entri('tertunda', { id: 'eeeeeeee-0000-4000-8000-000000000002' }),
      entri('konflik', { id: 'eeeeeeee-0000-4000-8000-000000000003' }),
      entri('ditolak', { id: 'eeeeeeee-0000-4000-8000-000000000004' }),
    ];
    expect(rincianAntrean(outbox)).toEqual({ tertunda: 2, konflik: 1, ditolak: 1, total: 4 });
    expect(rincianAntrean([])).toEqual({ tertunda: 0, konflik: 0, ditolak: 0, total: 0 });
  });

  it('judul entri menyebut status dan nominal seperti Android', () => {
    expect(judulEntriOutbox(entri('tertunda'))).toBe('Pencatatan terkumpul — Rp 2.000');
    expect(judulEntriOutbox(entri('tertunda', { status: 'sebagian', nominalDiterima: 1000 }))).toBe(
      'Pencatatan sebagian — Rp 1.000',
    );
  });
});
