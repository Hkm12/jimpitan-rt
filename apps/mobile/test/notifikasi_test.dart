import 'dart:async';

import 'package:flutter_test/flutter_test.dart';
import 'package:jimpitan_petugas/features/notifikasi/data/layanan_notifikasi.dart';
import 'package:jimpitan_petugas/features/notifikasi/domain/pesan_notifikasi.dart';

import 'pendukung/palsu.dart';

class LayananNotifikasiPalsu implements LayananNotifikasi {
  LayananNotifikasiPalsu({this.tokenAwal = 'token-awal', this.aktif = true});

  final String? tokenAwal;
  final bool aktif;
  bool izinDiminta = false;
  final _tokenCtrl = StreamController<String>.broadcast();
  final _ketukCtrl = StreamController<PesanNotifikasi>.broadcast();
  final _depanCtrl = StreamController<PesanNotifikasi>.broadcast();

  @override
  Future<bool> inisialisasi() async => aktif;

  @override
  Future<void> mintaIzin() async => izinDiminta = true;

  @override
  Future<String?> tokenSaatIni() async => tokenAwal;

  @override
  Stream<String> get tokenBerubah => _tokenCtrl.stream;

  @override
  Stream<PesanNotifikasi> get pesanDiketuk => _ketukCtrl.stream;

  @override
  Stream<PesanNotifikasi> get pesanDiDepan => _depanCtrl.stream;

  void ubahToken(String token) => _tokenCtrl.add(token);
}

class ApiGagalToken extends ApiPalsu {
  @override
  Future<void> daftarkanTokenNotifikasi(String token) async => throw Exception('jaringan putus');
}

void main() {
  group('PesanNotifikasi.dariData', () {
    test('mengurai payload jadwal dari backend', () {
      final p = PesanNotifikasi.dariData({
        'jenis': 'jadwal',
        'jadwal_id': 'jadwal-1',
        'tugas_id': 'tugas-1',
        'tanggal_tugas': '2026-11-18',
      });
      expect(p.jenis, 'jadwal');
      expect(p.jadwalId, 'jadwal-1');
      expect(p.tugasId, 'tugas-1');
      expect(p.tanggalTugas, '2026-11-18');
      expect(p.bisaDibuka, isTrue);
    });

    test('payload kosong/tidak dikenal tidak bisa dibuka', () {
      final p = PesanNotifikasi.dariData({});
      expect(p.jenis, '');
      expect(p.bisaDibuka, isFalse);
    });
  });

  group('PendaftarTokenNotifikasi', () {
    test('mendaftarkan token awal dan setiap perubahan token', () async {
      final api = ApiPalsu();
      final layanan = LayananNotifikasiPalsu();
      final pendaftar = PendaftarTokenNotifikasi(layanan, api);

      expect(await pendaftar.mulai(), isTrue);
      expect(layanan.izinDiminta, isTrue);
      expect(api.tokenNotifikasiTerdaftar, ['token-awal']);

      layanan.ubahToken('token-baru');
      await Future<void>.delayed(Duration.zero);
      await Future<void>.delayed(Duration.zero);
      expect(api.tokenNotifikasiTerdaftar, ['token-awal', 'token-baru']);
      await pendaftar.berhenti();
    });

    test('layanan nonaktif (Firebase belum dikonfigurasi): tidak mendaftar, tidak melempar', () async {
      final api = ApiPalsu();
      final pendaftar = PendaftarTokenNotifikasi(LayananNotifikasiPalsu(aktif: false), api);
      expect(await pendaftar.mulai(), isFalse);
      expect(api.tokenNotifikasiTerdaftar, isEmpty);
    });

    test('kegagalan API saat mendaftar ditelan (aplikasi tetap jalan)', () async {
      final pendaftar = PendaftarTokenNotifikasi(LayananNotifikasiPalsu(), ApiGagalToken());
      expect(await pendaftar.mulai(), isTrue);
      await pendaftar.berhenti();
    });

    test('token awal kosong: tidak ada pendaftaran sampai token berubah', () async {
      final api = ApiPalsu();
      final layanan = LayananNotifikasiPalsu(tokenAwal: null);
      final pendaftar = PendaftarTokenNotifikasi(layanan, api);
      expect(await pendaftar.mulai(), isTrue);
      expect(api.tokenNotifikasiTerdaftar, isEmpty);
      layanan.ubahToken('token-susulan');
      await Future<void>.delayed(Duration.zero);
      await Future<void>.delayed(Duration.zero);
      expect(api.tokenNotifikasiTerdaftar, ['token-susulan']);
      await pendaftar.berhenti();
    });
  });
}
