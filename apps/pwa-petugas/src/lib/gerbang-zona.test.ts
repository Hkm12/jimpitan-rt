/**
 * Tes gerbang Kunci Zona di momen pindai/input (koreksi UX 2026-12-09 malam).
 *
 * Insiden yang dikoreksi: petugas Gang Wetan memindai QR GK-01 (Gang Kulon)
 * dari sesi login lama (profil tersimpan dari sebelum server mengirim
 * `petugas.zona`). Gerbang lama hanya membaca zona dari profil → zona terbaca
 * null → gerbang dilewati → form terbuka, catatan masuk outbox, dan baru
 * ditolak server saat push. Gerbang baru memakai zona efektif (profil, atau
 * zona jadwal tugas sebagai cadangan) dan menolak SEKETIKA.
 */
import { describe, expect, it } from 'vitest';
import { penolakanZona, zonaEfektifPetugas } from './konteks';
import type { JadwalPull, ProfilPengguna, RumahPull, ZonaPull } from './types';

const zonaWetan = { id: 'zona-wetan', nama: 'Gang Wetan' };
const zonaKulon = { id: 'zona-kulon', nama: 'Gang Kulon' };

const daftarZona: ZonaPull[] = [
  { id: 'zona-wetan', nama: 'Gang Wetan', urutan: 1, dihapus: false },
  { id: 'zona-kulon', nama: 'Gang Kulon', urutan: 2, dihapus: false },
];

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

const rumahWetan: RumahPull = { ...rumahKulon, id: 'rumah-gw1', kode_rumah: 'GW-01', zona_id: 'zona-wetan' };

function profilDengan(zona: { id: string; nama: string } | null): ProfilPengguna {
  return {
    id: 'user-1',
    nama: 'Hakim',
    username: 'petugas1',
    email: null,
    peran: 'petugas',
    wajib_ganti_password: false,
    login_terakhir_at: null,
    petugas: { id: 'petugas-1', kode_petugas: 'P001', no_hp: null, zona, ketua_zona: null },
  };
}

/** Profil sesi login LAMA: objek petugas ada, field zona belum dikirim server. */
function profilLama(): ProfilPengguna {
  const p = profilDengan(null);
  delete (p.petugas as unknown as Record<string, unknown>).zona;
  return p;
}

function jadwalDengan(zona: { id: string; nama: string } | null): JadwalPull {
  return {
    id: 'jadwal-1',
    periode_id: 'periode-1',
    tanggal_tugas: '2026-12-09',
    jam_mulai: '19:30',
    jam_selesai: '22:00',
    status: 'terjadwal',
    catatan: null,
    zona,
  };
}

describe('zonaEfektifPetugas', () => {
  it('memakai zona permanen dari profil bila ada', () => {
    expect(zonaEfektifPetugas(profilDengan(zonaWetan), jadwalDengan(zonaKulon))).toEqual(zonaWetan);
  });

  it('jatuh ke zona jadwal bila profil belum memuat zona (kasus sesi login lama)', () => {
    expect(zonaEfektifPetugas(profilLama(), jadwalDengan(zonaWetan))).toEqual(zonaWetan);
  });

  it('jatuh ke zona jadwal juga bila zona profil null eksplisit', () => {
    expect(zonaEfektifPetugas(profilDengan(null), jadwalDengan(zonaWetan))).toEqual(zonaWetan);
  });

  it('null bila profil dan jadwal sama-sama tanpa zona (server yang memutuskan)', () => {
    expect(zonaEfektifPetugas(profilLama(), jadwalDengan(null))).toBeNull();
    expect(zonaEfektifPetugas(null, null)).toBeNull();
    expect(zonaEfektifPetugas(undefined, undefined)).toBeNull();
  });
});

describe('penolakanZona', () => {
  it('menolak rumah luar zona dengan pesan yang menyebut kedua zona', () => {
    const tolak = penolakanZona(rumahKulon, zonaWetan, daftarZona);
    expect(tolak).not.toBeNull();
    expect(tolak?.judul).toBe('Di luar zona tugas');
    expect(tolak?.pesan).toBe(
      'Rumah ini di Gang Kulon. Zona tugasmu Gang Wetan, jadi rumah ini hanya bisa dilihat, tidak bisa dicatat.',
    );
  });

  it('meloloskan rumah zona sendiri', () => {
    expect(penolakanZona(rumahWetan, zonaWetan, daftarZona)).toBeNull();
  });

  it('meloloskan bila zona petugas belum diketahui (server penentu akhir saat push)', () => {
    expect(penolakanZona(rumahKulon, null, daftarZona)).toBeNull();
  });

  it('meloloskan rumah tanpa zona', () => {
    expect(penolakanZona({ ...rumahKulon, zona_id: null }, zonaWetan, daftarZona)).toBeNull();
  });

  it('tetap menolak dengan sebutan "zona lain" bila nama zona rumah tidak ada di daftar lokal', () => {
    const tolak = penolakanZona(rumahKulon, zonaWetan, [daftarZona[0]]);
    expect(tolak?.pesan).toContain('Rumah ini di zona lain.');
  });
});
