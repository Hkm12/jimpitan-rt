import 'dart:math';

import 'package:flutter_secure_storage/flutter_secure_storage.dart';

/// Penyimpanan kunci-nilai rahasia (token, device_id, kunci database) — A-64.
abstract interface class PenyimpananAman {
  Future<String?> baca(String kunci);
  Future<void> tulis(String kunci, String nilai);
  Future<void> hapus(String kunci);
}

/// Implementasi Android Keystore melalui flutter_secure_storage.
class PenyimpananAmanPerangkat implements PenyimpananAman {
  PenyimpananAmanPerangkat([FlutterSecureStorage? storage])
    : _storage = storage ?? const FlutterSecureStorage(aOptions: AndroidOptions());

  final FlutterSecureStorage _storage;

  @override
  Future<String?> baca(String kunci) => _storage.read(key: kunci);

  @override
  Future<void> tulis(String kunci, String nilai) => _storage.write(key: kunci, value: nilai);

  @override
  Future<void> hapus(String kunci) => _storage.delete(key: kunci);
}

/// Implementasi di memori untuk pengujian.
class PenyimpananAmanMemori implements PenyimpananAman {
  final Map<String, String> isi = {};

  @override
  Future<String?> baca(String kunci) async => isi[kunci];

  @override
  Future<void> tulis(String kunci, String nilai) async => isi[kunci] = nilai;

  @override
  Future<void> hapus(String kunci) async => isi.remove(kunci);
}

/// Nama kunci di secure storage.
abstract final class KunciAman {
  static const deviceId = 'device_id';
  static const token = 'token';
  static const tokenKedaluwarsa = 'token_kedaluwarsa_at';
  static const profil = 'profil_pengguna';
  static const kunciDatabase = 'kunci_database';
}

/// Membuat string heksadesimal acak dari CSPRNG.
String acakHeksa(int jumlahByte, [Random? random]) {
  final r = random ?? Random.secure();
  final b = StringBuffer();
  for (var i = 0; i < jumlahByte; i++) {
    b.write(r.nextInt(256).toRadixString(16).padLeft(2, '0'));
  }
  return b.toString();
}

/// Kunci SQLCipher: dibuat sekali (32 byte acak) lalu disimpan di Keystore.
Future<String> ambilAtauBuatKunciDatabase(PenyimpananAman aman) async {
  final ada = await aman.baca(KunciAman.kunciDatabase);
  if (ada != null && ada.isNotEmpty) return ada;
  final baru = acakHeksa(32);
  await aman.tulis(KunciAman.kunciDatabase, baru);
  return baru;
}
