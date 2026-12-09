import 'package:dio/dio.dart';

import '../config/konfigurasi.dart';
import 'galat_api.dart';
import 'jimpitan_api.dart';

/// Penyedia header autentikasi untuk setiap request.
abstract interface class PenyediaKredensial {
  Future<String?> token();
  Future<String> deviceId();
}

/// Implementasi [JimpitanApi] memakai dio.
///
/// - Menambahkan `Authorization: Bearer` dan `X-Device-Id` di setiap request.
/// - 401 (selain login gagal) dan 403 `WAJIB_GANTI_PASSWORD`/`AKUN_NONAKTIF` memanggil
///   [saatGalatSesi] — aplikasi kembali ke layar login/ganti password TANPA menghapus outbox
///   (docs/04 §3.7).
class DioJimpitanApi implements JimpitanApi {
  DioJimpitanApi({required this._kredensial, String baseUrl = Konfigurasi.apiBaseUrl, this._saatGalatSesi, Dio? dio})
    : _dio = dio ?? Dio() {
    _dio.options
      ..baseUrl = baseUrl.endsWith('/') ? baseUrl : '$baseUrl/'
      ..connectTimeout = Konfigurasi.batasWaktuKoneksi
      ..sendTimeout = Konfigurasi.batasWaktuRespons
      ..receiveTimeout = Konfigurasi.batasWaktuRespons
      ..responseType = ResponseType.json
      ..headers['Accept'] = 'application/json';
    _dio.interceptors.add(
      InterceptorsWrapper(
        onRequest: (options, handler) async {
          options.headers['X-Device-Id'] = await _kredensial.deviceId();
          final token = await _kredensial.token();
          if (token != null && options.extra['tanpaToken'] != true) {
            options.headers['Authorization'] = 'Bearer $token';
          }
          handler.next(options);
        },
      ),
    );
  }

  final Dio _dio;
  final PenyediaKredensial _kredensial;
  final void Function(GalatServer galat)? _saatGalatSesi;

  static const String _awalan = 'mobile/';

  Future<Map<String, dynamic>> _kirim(Future<Response<dynamic>> Function() aksi) async {
    try {
      final respons = await aksi();
      final body = respons.data;
      if (body is Map<String, dynamic>) {
        final data = body['data'];
        if (data is Map<String, dynamic>) return data;
      }
      return const <String, dynamic>{};
    } on DioException catch (e) {
      throw _petakan(e);
    }
  }

  GalatApi _petakan(DioException e) {
    final respons = e.response;
    if (respons == null) {
      return switch (e.type) {
        DioExceptionType.connectionTimeout ||
        DioExceptionType.sendTimeout ||
        DioExceptionType.receiveTimeout => const GalatJaringan('Server tidak merespons (timeout). Coba lagi.'),
        _ => const GalatJaringan(),
      };
    }
    final status = respons.statusCode ?? 0;
    final body = respons.data;
    final error = body is Map ? body['error'] : null;
    final galat = GalatServer(
      status: status,
      kode: error is Map ? (error['kode']?.toString() ?? 'TIDAK_DIKENAL') : 'HTTP_$status',
      pesan: error is Map
          ? (error['pesan']?.toString() ?? 'Terjadi kesalahan.')
          : 'Server mengembalikan status $status.',
      detail: error is Map && error['detail'] is Map ? Map<String, dynamic>.from(error['detail'] as Map) : null,
    );
    if ((galat.sesiBerakhir || galat.perluTindakanAkun) && e.requestOptions.extra['tanpaToken'] != true) {
      _saatGalatSesi?.call(galat);
    }
    return galat;
  }

  @override
  Future<Map<String, dynamic>> login({
    required String username,
    required String password,
    required String deviceId,
    String? namaPerangkat,
    String? versiAplikasi,
    bool paksa = false,
  }) => _kirim(
    () => _dio.post<dynamic>(
      '${_awalan}auth/login',
      data: {
        'username': username,
        'password': password,
        'device_id': deviceId,
        'nama_perangkat': ?namaPerangkat,
        'versi_aplikasi': ?versiAplikasi,
        if (paksa) 'paksa': true,
      },
      options: Options(extra: {'tanpaToken': true}),
    ),
  );

  @override
  Future<void> logout() => _kirim(() => _dio.post<dynamic>('${_awalan}auth/logout'));

  @override
  Future<Map<String, dynamic>> saya() => _kirim(() => _dio.get<dynamic>('${_awalan}auth/saya'));

  @override
  Future<Map<String, dynamic>> gantiPassword({required String passwordLama, required String passwordBaru}) => _kirim(
    () => _dio.put<dynamic>(
      '${_awalan}auth/password',
      data: {'password_lama': passwordLama, 'password_baru': passwordBaru, 'password_baru_confirmation': passwordBaru},
    ),
  );

  @override
  Future<Map<String, dynamic>> pull(String? cursor) =>
      _kirim(() => _dio.get<dynamic>('${_awalan}sync/pull', queryParameters: {'cursor': ?cursor}));

  @override
  Future<Map<String, dynamic>> push({
    required String batchId,
    required List<Map<String, dynamic>> items,
    String? dikirimAtPerangkat,
  }) => _kirim(
    () => _dio.post<dynamic>(
      '${_awalan}sync/push',
      data: {'batch_id': batchId, 'dikirim_at_perangkat': ?dikirimAtPerangkat, 'items': items},
    ),
  );

  @override
  Future<Map<String, dynamic>> absen({
    required String aksi,
    required String id,
    required String jadwalId,
    String? waktuPerangkat,
    bool modeRegu = false,
  }) => _kirim(
    () => _dio.post<dynamic>(
      '${_awalan}absensi/$aksi',
      data: {'id': id, 'jadwal_id': jadwalId, 'waktu_perangkat': ?waktuPerangkat, if (modeRegu) 'mode_regu': true},
    ),
  );

  @override
  Future<Map<String, dynamic>> rekapTugas(String tugasId) =>
      _kirim(() => _dio.get<dynamic>('${_awalan}tugas/$tugasId/rekap'));

  @override
  Future<Map<String, dynamic>> regu(String tugasId) => _kirim(() => _dio.get<dynamic>('${_awalan}tugas/$tugasId/regu'));

  @override
  Future<Map<String, dynamic>> serahkanRegu(String tugasId) =>
      _kirim(() => _dio.post<dynamic>('${_awalan}tugas/$tugasId/regu/serahkan'));

  @override
  Future<void> unggahFotoRegu(String tugasId, String pathBerkas) async {
    final data = FormData.fromMap({'foto': await MultipartFile.fromFile(pathBerkas, filename: 'foto-regu.jpg')});
    await _kirim(() => _dio.post<dynamic>('${_awalan}tugas/$tugasId/regu/foto', data: data));
  }

  @override
  Future<List<int>> ambilFotoRegu(String tugasId) async {
    try {
      final respons = await _dio.get<List<int>>(
        '${_awalan}tugas/$tugasId/regu/foto',
        options: Options(responseType: ResponseType.bytes),
      );
      return respons.data ?? const [];
    } on DioException catch (e) {
      throw _petakan(e);
    }
  }

  @override
  Future<void> daftarkanTokenNotifikasi(String token) async {
    await _kirim(() => _dio.post<dynamic>('${_awalan}notifikasi/token', data: {'fcm_token': token}));
  }

  @override
  Future<void> cabutTokenNotifikasi() async {
    await _kirim(() => _dio.delete<dynamic>('${_awalan}notifikasi/token'));
  }

  @override
  Future<Map<String, dynamic>> rekapSaya({String? dari, String? sampai}) =>
      _kirim(() => _dio.get<dynamic>('${_awalan}rekap-saya', queryParameters: {'dari': ?dari, 'sampai': ?sampai}));

  @override
  Future<Map<String, dynamic>> zonaSaya() => _kirim(() => _dio.get<dynamic>('${_awalan}zona-saya'));

  @override
  Future<Map<String, dynamic>> zonaSayaRumah(String rumahId) =>
      _kirim(() => _dio.get<dynamic>('${_awalan}zona-saya/rumah/$rumahId'));

  @override
  Future<Map<String, dynamic>> rekapBulanan({required int tahun, required int bulan}) =>
      _kirim(() => _dio.get<dynamic>('${_awalan}rekap-bulanan', queryParameters: {'tahun': tahun, 'bulan': bulan}));

  @override
  Future<Map<String, dynamic>> rekapBulananRumah(String rumahId, {required int tahun, required int bulan}) => _kirim(
    () =>
        _dio.get<dynamic>('${_awalan}rekap-bulanan/rumah/$rumahId', queryParameters: {'tahun': tahun, 'bulan': bulan}),
  );

  @override
  Future<Map<String, dynamic>> pantauanRegu() => _kirim(() => _dio.get<dynamic>('${_awalan}pantauan-regu'));

  @override
  Future<Map<String, dynamic>> pantauanReguDetail({required String periodeId, required String tanggal}) => _kirim(
    () => _dio.get<dynamic>(
      '${_awalan}pantauan-regu/detail',
      queryParameters: {'periode_id': periodeId, 'tanggal': tanggal},
    ),
  );

  @override
  Future<Map<String, dynamic>> serahkanTugas(
    String tugasId, {
    required int uangDiserahkan,
    required int jumlahPencatatan,
    String? catatan,
  }) => _kirim(
    () => _dio.post<dynamic>(
      '${_awalan}tugas/$tugasId/serahkan',
      data: {'uang_diserahkan': uangDiserahkan, 'jumlah_pencatatan': jumlahPencatatan, 'catatan': ?catatan},
    ),
  );
}
