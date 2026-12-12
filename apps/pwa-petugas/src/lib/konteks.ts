/**
 * Penggabungan data pull menjadi konteks tugas & status rumah — port logika
 * `KonteksTugas` dan `JadwalRepository` aplikasi Android, sebagai fungsi murni
 * atas snapshot pull agar mudah diuji.
 */
import { geserTanggal } from './format';
import { adalahItemBatalkan, dataPencatatan } from './outbox';
import type {
  AbsensiPull,
  EntriOutbox,
  JadwalPull,
  LunasPull,
  PencatatanLainPull,
  PencatatanSayaPull,
  PeriodePull,
  ProfilPengguna,
  PullData,
  RumahPull,
  TugasPull,
  ZonaPull,
  ZonaRingkas,
} from './types';

/** Status tugas yang masih boleh diubah petugas (A-27). */
export function tugasTerbuka(status: string | null | undefined): boolean {
  return status === 'berlangsung' || status === 'ditolak';
}

export const LABEL_STATUS_TUGAS: Record<string, string> = {
  berlangsung: 'Berlangsung',
  diserahkan: 'Diserahkan',
  diverifikasi: 'Diverifikasi',
  ditolak: 'Ditolak',
  dibatalkan: 'Dibatalkan',
  // Ditutup otomatis oleh server setelah hari tugas berakhir (Sabtu 24:00, 2026-12-10).
  ditutup: 'Ditutup otomatis',
};

export interface KonteksTugas {
  jadwal: JadwalPull;
  tugas: TugasPull | null;
  absensi: AbsensiPull | null;
  periode: PeriodePull | null;
  sudahMasuk: boolean;
  sudahPulang: boolean;
  bisaMencatat: boolean;
  alasanTidakBisaMencatat: string | null;
  labelStatusAbsensi: string;
}

function buatKonteks(
  jadwal: JadwalPull,
  tugas: TugasPull | null,
  absensi: AbsensiPull | null,
  periode: PeriodePull | null,
): KonteksTugas {
  const sudahMasuk = absensi?.waktu_masuk != null;
  const sudahPulang = absensi?.waktu_pulang != null;
  const jadwalAktif = jadwal.status === 'terjadwal';
  const periodeDibuka = periode?.status === 'dibuka';
  const terbuka = tugas != null && tugasTerbuka(tugas.status);
  // A-43: pencatatan hanya setelah absen masuk.
  const bisaMencatat = jadwalAktif && periodeDibuka && terbuka && sudahMasuk;

  let alasan: string | null = null;
  if (!jadwalAktif) alasan = 'Jadwal ini sudah dibatalkan Admin.';
  else if (tugas == null) alasan = 'Data tugas belum tersedia. Lakukan sinkronisasi.';
  else if (!periodeDibuka) alasan = `Periode ${periode?.kode ?? ''} sudah ditutup.`;
  else if (!terbuka)
    alasan = `Tugas berstatus ${(LABEL_STATUS_TUGAS[tugas.status] ?? tugas.status).toLowerCase()} sehingga pencatatan terkunci.`;
  else if (!sudahMasuk) alasan = 'Lakukan absen masuk terlebih dahulu sebelum mencatat.';

  let labelAbsensi: string;
  if (!sudahMasuk) labelAbsensi = 'Belum absen masuk';
  else if (!sudahPulang) labelAbsensi = 'Sudah masuk';
  else labelAbsensi = absensi?.status === 'perlu_tinjauan' ? 'Selesai (perlu tinjauan Admin)' : 'Selesai';

  return {
    jadwal,
    tugas,
    absensi,
    periode,
    sudahMasuk,
    sudahPulang,
    bisaMencatat,
    alasanTidakBisaMencatat: alasan,
    labelStatusAbsensi: labelAbsensi,
  };
}

/** Semua konteks tugas dari snapshot pull, urut tanggal jadwal terbaru dulu. */
export function semuaKonteks(pull: PullData): KonteksTugas[] {
  const tugasPerJadwal = new Map(pull.tugas.map((t) => [t.jadwal_id, t]));
  const absensiPerJadwal = new Map(pull.absensi.map((a) => [a.jadwal_id, a]));
  const periodePerId = new Map(pull.periode.map((p) => [p.id, p]));

  return [...pull.jadwal]
    .sort((a, b) => b.tanggal_tugas.localeCompare(a.tanggal_tugas))
    .map((j) =>
      buatKonteks(
        j,
        tugasPerJadwal.get(j.id) ?? null,
        absensiPerJadwal.get(j.id) ?? null,
        periodePerId.get(j.periode_id) ?? null,
      ),
    );
}

/**
 * Jadwal relevan untuk mencatat: jadwal hari ini, plus jadwal kemarin yang
 * sudah absen masuk tapi belum pulang (tugas malam melewati tengah malam).
 */
export function konteksRelevan(pull: PullData, hariIni: string): KonteksTugas[] {
  const kemarin = geserTanggal(hariIni, -1);
  return semuaKonteks(pull).filter(
    (k) =>
      k.jadwal.tanggal_tugas === hariIni ||
      (k.jadwal.tanggal_tugas === kemarin &&
        k.absensi != null &&
        k.absensi.waktu_pulang == null),
  );
}

/** Konteks tugas yang dipakai untuk pencatatan baru (yang belum pulang didahulukan). */
export function konteksUntukMencatat(pull: PullData, hariIni: string): KonteksTugas | null {
  const bisa = konteksRelevan(pull, hariIni)
    .filter((k) => k.bisaMencatat)
    .sort((a, b) => Number(a.sudahPulang) - Number(b.sudahPulang));
  return bisa[0] ?? null;
}

/** Peta posisi lunas bulanan per rumah dari data pull. */
export function petaLunas(pull: PullData): Map<string, LunasPull> {
  return new Map(pull.lunas_bulanan.map((l) => [l.rumah_id, l]));
}

/** Rumah dari isi QR yang dipindai (isi lengkap termasuk prefix). */
export function rumahDariQr(pull: PullData, isiQr: string): RumahPull | null {
  const qr = pull.qr.find((q) => !q.dihapus && q.isi_qr === isiQr.trim());
  if (!qr) return null;
  return pull.rumah.find((r) => r.id === qr.rumah_id && !r.dihapus) ?? null;
}

/** Rumah dari kode rumah (input manual, tidak peka huruf besar/kecil). */
export function rumahDariKode(pull: PullData, kode: string): RumahPull | null {
  const dicari = kode.trim().toLowerCase();
  if (!dicari) return null;
  return (
    pull.rumah.find((r) => !r.dihapus && r.kode_rumah.toLowerCase() === dicari) ?? null
  );
}

/**
 * Zona efektif petugas dari data lokal — cermin `zona efektif` aplikasi
 * Android (alur_pencatatan): zona permanen dari profil sesi lebih dulu; bila
 * profil belum memuatnya (sesi login lama dari sebelum server mengirim zona,
 * atau profil belum diperbarui), pakai zona jadwal tugas yang sedang dipakai
 * mencatat. Murni dari data lokal — gerbang zona bekerja penuh saat offline.
 */
export function zonaEfektifPetugas(
  profil: ProfilPengguna | null | undefined,
  jadwal: JadwalPull | null | undefined,
): ZonaRingkas | null {
  return profil?.petugas?.zona ?? jadwal?.zona ?? null;
}

export interface PenolakanZona {
  judul: string;
  pesan: string;
}

/**
 * Gerbang Kunci Zona di momen pindai/input (koreksi UX 2026-12-09 malam):
 * rumah di luar zona efektif petugas ditolak SEKETIKA — sebelum form
 * pencatatan dibuka dan sebelum ada catatan/outbox apa pun. Mengembalikan
 * null bila pencatatan boleh lanjut: zona sama, rumah tanpa zona, atau zona
 * petugas belum diketahui sama sekali (kasus terakhir diputuskan server saat
 * push, sama seperti sebelumnya).
 */
export function penolakanZona(
  rumah: RumahPull,
  zonaSaya: ZonaRingkas | null,
  daftarZona: ZonaPull[],
): PenolakanZona | null {
  if (!rumah.zona_id || !zonaSaya || rumah.zona_id === zonaSaya.id) return null;
  const zonaRumah = daftarZona.find((z) => z.id === rumah.zona_id);
  return {
    judul: 'Di luar zona tugas',
    pesan:
      `Rumah ini di ${zonaRumah?.nama ?? 'zona lain'}. Zona tugasmu ${zonaSaya.nama}, ` +
      'jadi rumah ini hanya bisa dilihat, tidak bisa dicatat.',
  };
}

export interface StatusCatatRumah {
  /** Pencatatan aktif milik sendiri dari server. */
  sayaServer: PencatatanSayaPull | null;
  /** Entri outbox (belum tuntas di server) untuk rumah ini pada periode ini. */
  sayaOutbox: EntriOutbox | null;
  /** Penanda pencatatan aktif petugas lain. */
  lain: PencatatanLainPull | null;
}

/** Status "sudah dicatat" sebuah rumah pada satu periode (server + outbox lokal). */
export function statusCatatRumah(
  pull: PullData,
  outbox: EntriOutbox[],
  periodeId: string,
  rumahId: string,
): StatusCatatRumah {
  // Pencatatan yang sedang dibatalkan petugas (item void antre di outbox) tidak
  // lagi dianggap tercatat — rumah bebas dicatat ulang begitu void terkirim,
  // sama seperti aplikasi Android yang menandai lokalnya dibatalkan seketika.
  const idVoid = new Set(
    outbox.filter((e) => adalahItemBatalkan(e.item)).map((e) => e.id),
  );

  const sayaServer =
    pull.pencatatan.find(
      (p): p is PencatatanSayaPull =>
        p.milik_saya === true &&
        p.periode_id === periodeId &&
        p.rumah_id === rumahId &&
        p.status_data !== 'dibatalkan' &&
        !idVoid.has(p.id),
    ) ?? null;

  const lain =
    pull.pencatatan.find(
      (p): p is PencatatanLainPull =>
        p.milik_saya === false &&
        p.periode_id === periodeId &&
        p.rumah_id === rumahId &&
        p.status_data === 'aktif',
    ) ?? null;

  const tugasPerId = new Map(pull.tugas.map((t) => [t.id, t]));
  const sayaOutbox =
    outbox.find((e) => {
      const data = dataPencatatan(e.item);
      if (!data || data.rumah_id !== rumahId) return false;
      const tugas = tugasPerId.get(data.tugas_id);
      return tugas?.periode_id === periodeId;
    }) ?? null;

  return { sayaServer, sayaOutbox, lain };
}

/**
 * Periode berjalan untuk tanggal tertentu: periode yang rentangnya memuat
 * tanggal itu; bila tidak ada, periode berstatus dibuka yang terbaru.
 */
export function periodeBerjalan(pull: PullData, tanggal: string): PeriodePull | null {
  const memuat = pull.periode
    .filter((p) => p.tanggal_mulai <= tanggal && tanggal <= p.tanggal_selesai)
    .sort((a, b) => b.tanggal_mulai.localeCompare(a.tanggal_mulai));
  if (memuat[0]) return memuat[0];
  const dibuka = pull.periode
    .filter((p) => p.status === 'dibuka')
    .sort((a, b) => b.tanggal_mulai.localeCompare(a.tanggal_mulai));
  return dibuka[0] ?? null;
}

/** Progres satu zona pada periode berjalan (Kunci Zona Permanen, 2026-12-09). */
export interface ProgresZona {
  zona_id: string;
  nama: string;
  /** Rumah zona ini yang sudah dicatat (siapa pun, status_data aktif) pada periode ini. */
  tercatat: number;
  /** Total rumah aktif zona ini pada data pull. */
  total: number;
}

export interface RingkasanProgres {
  /** Rumah aktif pada data pull. */
  totalRumah: number;
  /** Rumah yang sudah dicatat (siapa pun, status_data aktif) pada periode ini. */
  rumahTercatat: number;
  /** Jumlah pencatatan aktif milik sendiri pada periode ini. */
  jumlahCatatanSaya: number;
  /** Total uang diterima dari pencatatan aktif milik sendiri pada periode ini. */
  totalUangSaya: number;
  /**
   * Pecahan progres per zona (urutan mengikuti `pull.zona`). Rumah tanpa zona
   * tidak masuk baris mana pun — Beranda tidak lagi menampilkan angka gabungan.
   */
  perZona: ProgresZona[];
}

/**
 * Angka kartu progres di Beranda — cermin `RingkasanBeranda` Android,
 * dihitung murni dari snapshot pull. Sejak Kunci Zona Permanen, progres
 * dipecah per zona (`perZona`); angka gabungan dipertahankan di hasil hitung
 * hanya untuk kompatibilitas pemanggil lama, bukan untuk ditampilkan.
 */
export function ringkasanProgres(pull: PullData, periodeId: string | null): RingkasanProgres {
  const rumahAktif = pull.rumah.filter((r) => !r.dihapus);
  const totalRumah = rumahAktif.length;

  const aktifPeriode = periodeId
    ? pull.pencatatan.filter((p) => p.periode_id === periodeId && p.status_data === 'aktif')
    : [];
  const idRumahTercatat = new Set(aktifPeriode.map((p) => p.rumah_id));
  const saya = aktifPeriode.filter(
    (p): p is PencatatanSayaPull => p.milik_saya === true,
  );

  const perZona: ProgresZona[] = pull.zona
    .filter((z) => !z.dihapus)
    .map((z) => {
      const rumahZona = rumahAktif.filter((r) => r.zona_id === z.id);
      return {
        zona_id: z.id,
        nama: z.nama,
        tercatat: rumahZona.filter((r) => idRumahTercatat.has(r.id)).length,
        total: rumahZona.length,
      };
    });

  return {
    totalRumah,
    rumahTercatat: idRumahTercatat.size,
    jumlahCatatanSaya: saya.length,
    totalUangSaya: saya.reduce((s, p) => s + p.nominal_diterima, 0),
    perZona,
  };
}

export interface RekapLokal {
  jumlahRumah: number;
  perStatus: Record<string, number>;
  totalTagihan: number;
  totalDiterima: number;
  jumlahInputManual: number;
  jumlahKonflik: number;
  /** Entri outbox tugas ini yang masih menunggu terkirim. */
  jumlahTertunda: number;
}

/**
 * Rekap lokal satu tugas dari data pull + outbox — cermin `RekapTugas::hitung`
 * di server (hanya status_data aktif yang masuk total; konflik terpisah).
 * Untuk tampilan saat offline; angka resmi tetap dari `GET /tugas/{id}/rekap`.
 */
export function hitungRekapLokal(
  pull: PullData,
  outbox: EntriOutbox[],
  tugasId: string,
): RekapLokal {
  const baris = pull.pencatatan.filter(
    (p): p is PencatatanSayaPull => p.milik_saya === true && p.tugas_id === tugasId,
  );
  const aktif = baris.filter((p) => p.status_data === 'aktif');
  const perStatus: Record<string, number> = {
    terkumpul: 0,
    sebagian: 0,
    belum_bayar: 0,
    tidak_ada_penghuni: 0,
  };
  for (const p of aktif) perStatus[p.status] = (perStatus[p.status] ?? 0) + 1;

  return {
    jumlahRumah: aktif.length,
    perStatus,
    totalTagihan: aktif.reduce((s, p) => s + p.nominal_tagihan, 0),
    totalDiterima: aktif.reduce((s, p) => s + p.nominal_diterima, 0),
    jumlahInputManual: aktif.filter((p) => p.metode_input === 'manual').length,
    jumlahKonflik: baris.filter((p) => p.status_data === 'konflik').length,
    jumlahTertunda: outbox.filter(
      (e) => e.item.data.tugas_id === tugasId && e.statusSync === 'tertunda',
    ).length,
  };
}
