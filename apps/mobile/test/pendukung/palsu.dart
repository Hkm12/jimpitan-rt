import 'package:drift/drift.dart' show Value;
import 'package:drift/native.dart';
import 'package:jimpitan_petugas/core/database/app_database.dart';
import 'package:jimpitan_petugas/core/network/galat_api.dart';
import 'package:jimpitan_petugas/core/network/jimpitan_api.dart';
import 'package:jimpitan_petugas/core/utils/id_unik.dart';
import 'package:jimpitan_petugas/core/utils/waktu.dart';

/// Database SQLite in-memory untuk pengujian.
AppDatabase dbUji() => AppDatabase(NativeDatabase.memory());

/// Jam yang dapat diatur.
class JamPalsu implements Jam {
  JamPalsu(this.waktu);
  DateTime waktu;

  @override
  DateTime sekarang() => waktu;

  void maju(Duration d) => waktu = waktu.add(d);
}

/// ID berurutan yang tetap berformat UUID.
class IdBerurut implements PembuatId {
  int _n = 0;

  @override
  String baru() {
    _n++;
    return '00000000-0000-4000-8000-${_n.toString().padLeft(12, '0')}';
  }
}

/// API palsu: setiap metode memanggil handler yang dapat diatur, dan mencatat urutan panggilan.
class ApiPalsu implements JimpitanApi {
  final List<String> panggilan = [];
  final List<Map<String, dynamic>> pushDiterima = [];
  final List<String?> cursorPull = [];
  final List<String> tokenNotifikasiTerdaftar = [];
  int tokenNotifikasiDicabut = 0;

  Future<Map<String, dynamic>> Function(List<Map<String, dynamic>> items)? saatPush;
  Future<Map<String, dynamic>> Function(String? cursor)? saatPull;
  Future<Map<String, dynamic>> Function(String aksi, String id, String jadwalId, String? waktu)? saatAbsen;
  Future<Map<String, dynamic>> Function(Map<String, dynamic> body)? saatLogin;
  Future<Map<String, dynamic>> Function(String tugasId, int uang, int jumlah, String? catatan)? saatSerahkan;
  Future<Map<String, dynamic>> Function(String tugasId)? saatRegu;
  Future<Map<String, dynamic>> Function()? saatRekapSaya;
  Future<Map<String, dynamic>> Function(String tugasId)? saatSerahkanRegu;
  bool modeReguTerakhir = false;
  String? fotoReguTerunggah;
  List<int> fotoRegu = const [];

  @override
  Future<Map<String, dynamic>> push({
    required String batchId,
    required List<Map<String, dynamic>> items,
    String? dikirimAtPerangkat,
  }) async {
    panggilan.add('push');
    pushDiterima.add({'batch_id': batchId, 'items': items});
    if (saatPush != null) return saatPush!(items);
    return {
      'batch_id': batchId,
      'hasil': [
        for (final i in items) {'id': i['id'], 'jenis': i['jenis'], 'hasil': 'diterima'},
      ],
    };
  }

  @override
  Future<Map<String, dynamic>> pull(String? cursor) async {
    panggilan.add('pull');
    cursorPull.add(cursor);
    if (saatPull != null) return saatPull!(cursor);
    return {'cursor': '2026-11-16T13:00:00.000000Z', 'snapshot_penuh': cursor == null, 'epoch_ms': null};
  }

  @override
  Future<Map<String, dynamic>> absen({
    required String aksi,
    required String id,
    required String jadwalId,
    String? waktuPerangkat,
    bool modeRegu = false,
  }) async {
    panggilan.add('absen:$aksi');
    modeReguTerakhir = modeRegu;
    return saatAbsen!(aksi, id, jadwalId, waktuPerangkat);
  }

  @override
  Future<Map<String, dynamic>> login({
    required String username,
    required String password,
    required String deviceId,
    String? namaPerangkat,
    String? versiAplikasi,
    bool paksa = false,
  }) async {
    panggilan.add('login');
    return saatLogin!({'username': username, 'password': password, 'device_id': deviceId, 'paksa': paksa});
  }

  @override
  Future<void> logout() async => panggilan.add('logout');

  @override
  Future<Map<String, dynamic>> saya() async => {};

  @override
  Future<Map<String, dynamic>> gantiPassword({required String passwordLama, required String passwordBaru}) async => {};

  @override
  Future<Map<String, dynamic>> rekapTugas(String tugasId) async => {};

  @override
  Future<Map<String, dynamic>> regu(String tugasId) async {
    panggilan.add('regu');
    return saatRegu!(tugasId);
  }

  @override
  Future<Map<String, dynamic>> serahkanRegu(String tugasId) async {
    panggilan.add('regu.serahkan');
    if (saatSerahkanRegu != null) return saatSerahkanRegu!(tugasId);
    return saatRegu!(tugasId);
  }

  @override
  Future<void> unggahFotoRegu(String tugasId, String pathBerkas) async {
    panggilan.add('regu.foto.unggah');
    fotoReguTerunggah = pathBerkas;
  }

  @override
  Future<List<int>> ambilFotoRegu(String tugasId) async {
    panggilan.add('regu.foto.ambil');
    return fotoRegu;
  }

  @override
  Future<void> daftarkanTokenNotifikasi(String token) async {
    panggilan.add('notifikasi.token');
    tokenNotifikasiTerdaftar.add(token);
  }

  @override
  Future<void> cabutTokenNotifikasi() async {
    panggilan.add('notifikasi.token.hapus');
    tokenNotifikasiDicabut++;
  }

  @override
  Future<Map<String, dynamic>> rekapSaya({String? dari, String? sampai}) async {
    panggilan.add('rekap-saya');
    if (saatRekapSaya == null) throw const GalatJaringan();
    return saatRekapSaya!();
  }

  Future<Map<String, dynamic>> Function()? saatZonaSaya;
  Future<Map<String, dynamic>> Function(String rumahId)? saatZonaSayaRumah;

  @override
  Future<Map<String, dynamic>> zonaSaya() async {
    panggilan.add('zona-saya');
    if (saatZonaSaya == null) throw const GalatJaringan();
    return saatZonaSaya!();
  }

  @override
  Future<Map<String, dynamic>> zonaSayaRumah(String rumahId) async {
    panggilan.add('zona-saya.rumah');
    if (saatZonaSayaRumah == null) throw const GalatJaringan();
    return saatZonaSayaRumah!(rumahId);
  }

  Future<Map<String, dynamic>> Function(int tahun, int bulan)? saatRekapBulanan;
  Future<Map<String, dynamic>> Function(String rumahId, int tahun, int bulan)? saatRekapBulananRumah;
  Future<Map<String, dynamic>> Function()? saatPantauanRegu;
  Future<Map<String, dynamic>> Function(String periodeId, String tanggal)? saatPantauanReguDetail;

  @override
  Future<Map<String, dynamic>> rekapBulanan({required int tahun, required int bulan}) async {
    panggilan.add('rekap-bulanan');
    if (saatRekapBulanan == null) throw const GalatJaringan();
    return saatRekapBulanan!(tahun, bulan);
  }

  @override
  Future<Map<String, dynamic>> rekapBulananRumah(String rumahId, {required int tahun, required int bulan}) async {
    panggilan.add('rekap-bulanan.rumah');
    if (saatRekapBulananRumah == null) throw const GalatJaringan();
    return saatRekapBulananRumah!(rumahId, tahun, bulan);
  }

  @override
  Future<Map<String, dynamic>> pantauanRegu() async {
    panggilan.add('pantauan-regu');
    if (saatPantauanRegu == null) throw const GalatJaringan();
    return saatPantauanRegu!();
  }

  @override
  Future<Map<String, dynamic>> pantauanReguDetail({required String periodeId, required String tanggal}) async {
    panggilan.add('pantauan-regu.detail');
    if (saatPantauanReguDetail == null) throw const GalatJaringan();
    return saatPantauanReguDetail!(periodeId, tanggal);
  }

  @override
  Future<Map<String, dynamic>> serahkanTugas(
    String tugasId, {
    required int uangDiserahkan,
    required int jumlahPencatatan,
    String? catatan,
  }) async {
    panggilan.add('serahkan');
    return saatSerahkan!(tugasId, uangDiserahkan, jumlahPencatatan, catatan);
  }
}

/// ID tetap untuk data uji.
abstract final class Uji {
  static const periode = '10000000-0000-4000-8000-000000000001';
  static const jadwal = '20000000-0000-4000-8000-000000000001';
  static const tugas = '30000000-0000-4000-8000-000000000001';
  static const rumahA = '40000000-0000-4000-8000-00000000000a';
  static const rumahB = '40000000-0000-4000-8000-00000000000b';
  static const zona = '50000000-0000-4000-8000-000000000001';
  static const qrA = '60000000-0000-4000-8000-00000000000a';
  static const absensi = '70000000-0000-4000-8000-000000000001';
  static const isiQrA = 'JRT1:tokenRumahA';
}

/// Waktu uji: Senin 16 Nov 2026 20:00 WIB.
final DateTime waktuUji = DateTime.utc(2026, 11, 16, 13);

/// Mengisi data dasar: periode 2026-W47 dibuka, jadwal & tugas hari ini, 2 rumah, 1 QR.
Future<void> isiDataDasar(
  AppDatabase db, {
  String statusTugas = 'berlangsung',
  bool sudahMasuk = true,
  String tanggalTugas = '2026-11-16',
}) async {
  await db
      .into(db.periodeLokal)
      .insert(
        PeriodeLokalCompanion.insert(
          id: Uji.periode,
          kode: '2026-W47',
          tanggalMulai: '2026-11-16',
          tanggalSelesai: '2026-11-22',
          status: 'dibuka',
        ),
      );
  await db.into(db.zonaLokal).insert(ZonaLokalCompanion.insert(id: Uji.zona, nama: 'Blok A'));
  await db
      .into(db.jadwalLokal)
      .insert(
        JadwalLokalCompanion.insert(
          id: Uji.jadwal,
          periodeId: Uji.periode,
          tanggalTugas: tanggalTugas,
          status: 'terjadwal',
        ),
      );
  await db
      .into(db.tugasLokal)
      .insert(
        TugasLokalCompanion.insert(id: Uji.tugas, jadwalId: Uji.jadwal, periodeId: Uji.periode, status: statusTugas),
      );
  for (final (id, kode) in [(Uji.rumahA, 'A-01'), (Uji.rumahB, 'A-02')]) {
    await db
        .into(db.rumahLokal)
        .insert(
          RumahLokalCompanion.insert(
            id: id,
            kodeRumah: kode,
            zonaId: const Value(Uji.zona),
            nominalDefault: 2000,
            statusHunian: 'dihuni',
          ),
        );
  }
  await db
      .into(db.qrLokal)
      .insert(QrLokalCompanion.insert(id: Uji.qrA, rumahId: Uji.rumahA, isiQr: const Value(Uji.isiQrA)));
  if (sudahMasuk) {
    await db
        .into(db.absensiLokal)
        .insert(
          AbsensiLokalCompanion.insert(
            id: Uji.absensi,
            jadwalId: Uji.jadwal,
            waktuMasuk: Value(waktuUji.subtract(const Duration(hours: 1))),
            status: const Value('masuk'),
          ),
        );
  }
}
