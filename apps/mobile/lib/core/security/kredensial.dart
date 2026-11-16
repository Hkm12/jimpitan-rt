import 'dart:convert';

import '../network/dio_jimpitan_api.dart';
import '../utils/id_unik.dart';
import 'penyimpanan_aman.dart';

/// Profil pengguna yang login (dari ProfilResource backend).
class ProfilPengguna {
  const ProfilPengguna({
    required this.id,
    required this.nama,
    required this.username,
    required this.wajibGantiPassword,
    this.petugasId,
    this.kodePetugas,
  });

  factory ProfilPengguna.dariJson(Map<String, dynamic> j) {
    final petugas = j['petugas'];
    return ProfilPengguna(
      id: j['id'] as String,
      nama: (j['nama'] ?? '') as String,
      username: (j['username'] ?? '') as String,
      wajibGantiPassword: j['wajib_ganti_password'] == true,
      petugasId: petugas is Map ? petugas['id'] as String? : null,
      kodePetugas: petugas is Map ? petugas['kode_petugas'] as String? : null,
    );
  }

  final String id;
  final String nama;
  final String username;
  final bool wajibGantiPassword;
  final String? petugasId;
  final String? kodePetugas;

  Map<String, dynamic> keJson() => {
    'id': id,
    'nama': nama,
    'username': username,
    'wajib_ganti_password': wajibGantiPassword,
    'petugas': {'id': petugasId, 'kode_petugas': kodePetugas},
  };

  ProfilPengguna salin({bool? wajibGantiPassword}) => ProfilPengguna(
    id: id,
    nama: nama,
    username: username,
    wajibGantiPassword: wajibGantiPassword ?? this.wajibGantiPassword,
    petugasId: petugasId,
    kodePetugas: kodePetugas,
  );
}

/// Menyimpan token, device_id, dan profil di secure storage.
class PenyimpanKredensial implements PenyediaKredensial {
  PenyimpanKredensial(this._aman, {PembuatId pembuatId = const PembuatIdUuid()}) : _pembuatId = pembuatId;

  final PenyimpananAman _aman;
  final PembuatId _pembuatId;
  String? _deviceIdCache;

  /// device_id dibuat sekali saat aplikasi pertama dipakai, lalu tetap (A-63).
  @override
  Future<String> deviceId() async {
    if (_deviceIdCache != null) return _deviceIdCache!;
    var id = await _aman.baca(KunciAman.deviceId);
    if (id == null || id.isEmpty) {
      id = _pembuatId.baru();
      await _aman.tulis(KunciAman.deviceId, id);
    }
    return _deviceIdCache = id;
  }

  @override
  Future<String?> token() => _aman.baca(KunciAman.token);

  Future<void> simpanSesi({required String token, String? kedaluwarsaAt, required ProfilPengguna profil}) async {
    await _aman.tulis(KunciAman.token, token);
    if (kedaluwarsaAt != null) await _aman.tulis(KunciAman.tokenKedaluwarsa, kedaluwarsaAt);
    await simpanProfil(profil);
  }

  Future<void> simpanProfil(ProfilPengguna profil) =>
      _aman.tulis(KunciAman.profil, jsonEncode(profil.keJson()));

  /// Profil pengguna terakhir. Tetap disimpan setelah sesi berakhir agar outbox
  /// dapat dikaitkan ke pemiliknya.
  Future<ProfilPengguna?> profil() async {
    final teks = await _aman.baca(KunciAman.profil);
    if (teks == null) return null;
    try {
      return ProfilPengguna.dariJson(jsonDecode(teks) as Map<String, dynamic>);
    } on Object {
      return null;
    }
  }

  /// Menghapus token saja (sesi berakhir); profil & device_id tetap.
  Future<void> hapusToken() async {
    await _aman.hapus(KunciAman.token);
    await _aman.hapus(KunciAman.tokenKedaluwarsa);
  }

  Future<void> hapusProfil() => _aman.hapus(KunciAman.profil);
}
