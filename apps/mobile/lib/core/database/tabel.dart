import 'package:drift/drift.dart';

/// Tabel lokal SQLite (docs/02-arsitektur.md §3.1). Nama kolom mengikuti kontrak API
/// (snake_case di database melalui konvensi drift).

/// Pasangan kunci-nilai: cursor pull, offset waktu server, waktu sinkron terakhir, dsb.
class MetaSync extends Table {
  TextColumn get kunci => text()();
  TextColumn get nilai => text().nullable()();

  @override
  Set<Column> get primaryKey => {kunci};
}

class ZonaLokal extends Table {
  TextColumn get id => text()();
  TextColumn get nama => text()();
  IntColumn get urutan => integer().nullable()();

  @override
  Set<Column> get primaryKey => {id};
}

/// Rumah aktif (A-28: rumah tidak_aktif dikirim sebagai tombstone sehingga tidak tersimpan).
class RumahLokal extends Table {
  TextColumn get id => text()();
  TextColumn get kodeRumah => text()();
  TextColumn get zonaId => text().nullable()();
  TextColumn get alamat => text().nullable()();
  TextColumn get nomorRumah => text().nullable()();
  TextColumn get namaKepalaKeluarga => text().nullable()();
  IntColumn get nominalDefault => integer()();
  TextColumn get statusHunian => text()();

  @override
  Set<Column> get primaryKey => {id};
}

/// QR rumah. QR yang dicabut (tombstone) tetap disimpan dengan `aktif = false`
/// agar aplikasi bisa memberi pesan "QR sudah dicabut" bila stiker lama dipindai.
class QrLokal extends Table {
  TextColumn get id => text()();
  TextColumn get rumahId => text()();
  TextColumn get isiQr => text().nullable()();
  BoolColumn get aktif => boolean().withDefault(const Constant(true))();

  @override
  Set<Column> get primaryKey => {id};
}

class PeriodeLokal extends Table {
  TextColumn get id => text()();
  TextColumn get kode => text()();
  TextColumn get tanggalMulai => text()();
  TextColumn get tanggalSelesai => text()();
  TextColumn get status => text()();

  @override
  Set<Column> get primaryKey => {id};
}

class JadwalLokal extends Table {
  TextColumn get id => text()();
  TextColumn get periodeId => text()();
  TextColumn get tanggalTugas => text()();
  TextColumn get jamMulai => text().nullable()();
  TextColumn get jamSelesai => text().nullable()();
  TextColumn get status => text()();
  TextColumn get catatan => text().nullable()();
  TextColumn get zonaId => text().nullable()();
  TextColumn get zonaNama => text().nullable()();

  @override
  Set<Column> get primaryKey => {id};
}

class TugasLokal extends Table {
  TextColumn get id => text()();
  TextColumn get jadwalId => text()();
  TextColumn get periodeId => text()();
  TextColumn get status => text()();
  TextColumn get tanggalTugas => text().nullable()();
  IntColumn get jumlahRumah => integer().nullable()();
  IntColumn get totalTercatat => integer().nullable()();
  IntColumn get uangDiserahkan => integer().nullable()();
  DateTimeColumn get diserahkanAt => dateTime().nullable()();
  TextColumn get catatanPetugas => text().nullable()();

  /// Keputusan & catatan verifikasi Admin terakhir (mis. alasan penolakan). Skema v2.
  TextColumn get keputusanVerifikasi => text().nullable()();
  TextColumn get catatanVerifikasi => text().nullable()();
  DateTimeColumn get updatedAt => dateTime().nullable()();

  @override
  Set<Column> get primaryKey => {id};
}

/// Absensi per jadwal. Kolom `*Tertunda` menandai bagian yang dicatat offline dan masih di outbox
/// (waktu yang tampil adalah estimasi waktu server, A-41).
class AbsensiLokal extends Table {
  TextColumn get id => text()();
  TextColumn get jadwalId => text().unique()();
  DateTimeColumn get waktuMasuk => dateTime().nullable()();
  DateTimeColumn get waktuPulang => dateTime().nullable()();
  DateTimeColumn get waktuMasukPerangkat => dateTime().nullable()();
  DateTimeColumn get waktuPulangPerangkat => dateTime().nullable()();
  TextColumn get sumberMasuk => text().nullable()();
  TextColumn get sumberPulang => text().nullable()();
  TextColumn get status => text().nullable()();
  TextColumn get catatan => text().nullable()();
  BoolColumn get masukTertunda => boolean().withDefault(const Constant(false))();
  BoolColumn get pulangTertunda => boolean().withDefault(const Constant(false))();
  TextColumn get kodeSync => text().nullable()();
  TextColumn get pesanSync => text().nullable()();

  @override
  Set<Column> get primaryKey => {id};
}

/// Pencatatan jimpitan. Milik sendiri berisi data lengkap; milik petugas lain hanya penanda (A-96).
class PencatatanLokal extends Table {
  TextColumn get id => text()();
  TextColumn get periodeId => text()();
  TextColumn get rumahId => text()();
  TextColumn get tugasId => text().nullable()();
  BoolColumn get milikSaya => boolean()();
  IntColumn get nominalTagihan => integer().nullable()();
  IntColumn get nominalDiterima => integer().nullable()();
  TextColumn get status => text().nullable()();
  TextColumn get metodeInput => text().nullable()();
  TextColumn get qrToken => text().nullable()();
  TextColumn get catatan => text().nullable()();
  DateTimeColumn get dicatatAtPerangkat => dateTime().nullable()();
  IntColumn get versi => integer().withDefault(const Constant(1))();

  /// aktif | konflik | dibatalkan (status teknis dari server).
  TextColumn get statusData => text().withDefault(const Constant('aktif'))();
  TextColumn get alasanBatal => text().nullable()();

  /// tertunda | terkirim | konflik | ditolak (status sinkron di HP).
  TextColumn get statusSync => text().withDefault(const Constant('terkirim'))();
  TextColumn get kodeSync => text().nullable()();
  TextColumn get pesanSync => text().nullable()();

  /// Pernah diterima server (versi mana pun). Pencatatan ditolak yang belum pernah diterima
  /// dianggap belum ada di server.
  BoolColumn get pernahTerkirim => boolean().withDefault(const Constant(false))();
  DateTimeColumn get diubahLokalAt => dateTime().nullable()();

  /// Pencatat untuk pencatatan milik petugas lain (`petugas_kode`/`petugas_nama` dari pull,
  /// K-36: "Ditarik oleh …"). Kosong untuk milik sendiri. Skema v3.
  TextColumn get petugasKode => text().nullable()();
  TextColumn get petugasNama => text().nullable()();

  @override
  Set<Column> get primaryKey => {id};
}

/// Respons terakhir `GET /mobile/tugas/{id}/regu` per tugas (K-36) agar layar regu tetap
/// menampilkan data terakhir saat offline. Tersimpan di database terenkripsi. Skema v3.
class ReguCache extends Table {
  TextColumn get tugasId => text()();

  /// Isi `data` respons apa adanya (JSON).
  TextColumn get isi => text()();

  /// Waktu HP saat respons diterima.
  DateTimeColumn get diambilAt => dateTime()();

  @override
  Set<Column> get primaryKey => {tugasId};
}

/// Status lunas bulanan per rumah untuk bulan berjalan (dari pull `lunas_bulanan`).
/// Server mengirim ulang SELURUH daftar pada setiap pull (tidak disaring cursor), jadi
/// tabel ini diganti penuh setiap pull yang memuat kuncinya. Dipakai offline di lapangan:
/// banner lunas saat scan/buka rumah dan penanda di daftar rumah. Skema v4.
class LunasBulananLokal extends Table {
  TextColumn get rumahId => text()();

  /// Bulan posisi ini dari server, format "YYYY-MM" (bulan berjalan WIB).
  TextColumn get bulan => text()();
  IntColumn get target => integer()();
  IntColumn get saldoAwal => integer()();
  IntColumn get terbayarBulanIni => integer()();
  IntColumn get total => integer()();
  BoolColumn get lunas => boolean()();
  BoolColumn get terverifikasi => boolean()();
  IntColumn get saldoBulanDepan => integer()();

  @override
  Set<Column> get primaryKey => {rumahId};
}

/// Antrean operasi yang belum dikirim (push). Satu baris per entitas: edit berikutnya
/// mengganti payload (versi naik) agar `items.*.id` dalam satu batch tetap unik.
class Outbox extends Table {
  IntColumn get id => integer().autoIncrement()();

  /// pencatatan | absensi
  TextColumn get jenis => text()();
  TextColumn get entitasId => text().unique()();
  IntColumn get versi => integer().withDefault(const Constant(1))();
  TextColumn get tugasId => text().nullable()();
  TextColumn get jadwalId => text().nullable()();

  /// Item push lengkap (`{jenis, id, versi?, data}`) dalam JSON.
  TextColumn get payload => text()();
  IntColumn get percobaan => integer().withDefault(const Constant(0))();
  TextColumn get errorTerakhir => text().nullable()();
  DateTimeColumn get cobaLagiSetelah => dateTime().nullable()();
  DateTimeColumn get dibuatAt => dateTime()();
}
