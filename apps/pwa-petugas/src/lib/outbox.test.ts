import { describe, expect, it } from 'vitest';
import {
  buatEntri,
  buatItemPush,
  entriSiapKirim,
  susunPayloadPush,
  terapkanHasilPush,
  ubahEntri,
  type DrafPencatatan,
} from './outbox';
import type { EntriOutbox, HasilPushItem } from './types';

const sekarang = new Date('2026-12-04T14:05:06.000Z'); // 21.05 WIB

function draf(ubah: Partial<DrafPencatatan> = {}): DrafPencatatan {
  return {
    id: '11111111-2222-4333-8444-555555555555',
    tugasId: 'tugas-1',
    rumahId: 'rumah-1',
    qrToken: 'JRT-TOKEN-ABC',
    nominalTagihan: 2000,
    nominalDiterima: 2000,
    status: 'terkumpul',
    metodeInput: 'scan_qr',
    catatan: null,
    dicatatAt: sekarang,
    versi: 1,
    ...ubah,
  };
}

describe('buatItemPush', () => {
  it('membentuk payload PERSIS kontrak ProsesPushAction', () => {
    const item = buatItemPush(draf());
    expect(item).toEqual({
      jenis: 'pencatatan',
      id: '11111111-2222-4333-8444-555555555555',
      versi: 1,
      data: {
        tugas_id: 'tugas-1',
        rumah_id: 'rumah-1',
        qr_token: 'JRT-TOKEN-ABC',
        nominal_tagihan: 2000,
        nominal_diterima: 2000,
        status: 'terkumpul',
        metode_input: 'scan_qr',
        catatan: null,
        dicatat_at_perangkat: '2026-12-04T21:05:06+07:00',
      },
    });
  });

  it('metode manual tidak mengirim qr_token dan catatan dibersihkan', () => {
    const item = buatItemPush(draf({ metodeInput: 'manual', catatan: '  bayar tunai  ' }));
    expect(item.data.qr_token).toBeNull();
    expect(item.data.catatan).toBe('bayar tunai');
    expect(buatItemPush(draf({ catatan: '   ' })).data.catatan).toBeNull();
  });
});

describe('antrean outbox offline → online', () => {
  it('entri baru tertunda dan siap kirim; payload batch utuh', () => {
    const entri = buatEntri(draf(), sekarang);
    expect(entri.statusSync).toBe('tertunda');
    const payload = susunPayloadPush([entri], 'batch-1', sekarang);
    expect(payload.batch_id).toBe('batch-1');
    expect(payload.dikirim_at_perangkat).toBe('2026-12-04T21:05:06+07:00');
    expect(payload.items).toHaveLength(1);
    expect(payload.items[0].id).toBe(entri.id);
  });

  it('diterima & duplikat menyelesaikan entri', () => {
    const a = buatEntri(draf(), sekarang);
    const b = buatEntri(draf({ id: 'aaaaaaaa-0000-4000-8000-000000000000' }), sekarang);
    const hasil: HasilPushItem[] = [
      { id: a.id, jenis: 'pencatatan', hasil: 'diterima' },
      { id: b.id, jenis: 'pencatatan', hasil: 'duplikat' },
    ];
    const r = terapkanHasilPush([a, b], hasil, sekarang);
    expect(r.tersisa).toHaveLength(0);
    expect(r.selesaiIds.sort()).toEqual([a.id, b.id].sort());
    expect(r.ringkasan).toMatchObject({ diterima: 1, duplikat: 1, tunda: 0 });
  });

  it('konflik & ditolak tetap tersimpan bertanda, tidak dikirim ulang', () => {
    const a = buatEntri(draf(), sekarang);
    const b = buatEntri(draf({ id: 'bbbbbbbb-0000-4000-8000-000000000000' }), sekarang);
    const hasil: HasilPushItem[] = [
      { id: a.id, jenis: 'pencatatan', hasil: 'konflik', kode: 'RUMAH_SUDAH_DICATAT', pesan: 'Sudah dicatat.' },
      { id: b.id, jenis: 'pencatatan', hasil: 'ditolak', kode: 'VALIDASI_GAGAL', pesan: 'Tidak sah.' },
    ];
    const r = terapkanHasilPush([a, b], hasil, sekarang);
    expect(r.tersisa).toHaveLength(2);
    expect(r.tersisa[0]).toMatchObject({ statusSync: 'konflik', kodeSync: 'RUMAH_SUDAH_DICATAT' });
    expect(r.tersisa[1]).toMatchObject({ statusSync: 'ditolak', pesanSync: 'Tidak sah.' });
    expect(entriSiapKirim(r.tersisa)).toHaveLength(0);
  });

  it('tunda & tanpa hasil tetap antre dengan percobaan bertambah', () => {
    const a = buatEntri(draf(), sekarang);
    const b = buatEntri(draf({ id: 'cccccccc-0000-4000-8000-000000000000' }), sekarang);
    const hasil: HasilPushItem[] = [{ id: a.id, jenis: 'pencatatan', hasil: 'tunda', pesan: 'Nanti.' }];
    const r = terapkanHasilPush([a, b], hasil, sekarang);
    expect(r.tersisa).toHaveLength(2);
    expect(r.tersisa.every((e) => e.statusSync === 'tertunda')).toBe(true);
    expect(r.tersisa.every((e) => e.percobaan === 1)).toBe(true);
    expect(entriSiapKirim(r.tersisa)).toHaveLength(2);
    expect(r.ringkasan.tunda).toBe(2);
  });

  it('edit menaikkan versi dan mengembalikan status ke tertunda', () => {
    const a = buatEntri(draf(), sekarang);
    const ditolak: EntriOutbox = { ...a, statusSync: 'ditolak', pesanSync: 'x' };
    const diubah = ubahEntri(ditolak, draf({ nominalDiterima: 8000, catatan: 'lunas' }), sekarang);
    expect(diubah.item.versi).toBe(2);
    expect(diubah.item.data.nominal_diterima).toBe(8000);
    expect(diubah.statusSync).toBe('tertunda');
    expect(diubah.pesanSync).toBeNull();
  });
});
