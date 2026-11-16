import '../../../core/database/app_database.dart';
import '../../../core/network/galat_api.dart';
import '../../../core/network/jimpitan_api.dart';
import '../../../core/security/kredensial.dart';
import '../../../core/sync/meta_sync_repository.dart';
import '../../../core/sync/outbox_repository.dart';
import '../domain/sesi.dart';
import 'info_perangkat.dart';

/// Login ditolak di HP karena masih ada data pengguna lain yang belum terkirim.
class GalatOutboxPenggunaLain implements Exception {
  const GalatOutboxPenggunaLain({required this.jumlah, required this.namaPemilik});

  final int jumlah;
  final String namaPemilik;

  String get pesan =>
      'Masih ada $jumlah data milik $namaPemilik yang belum terkirim ke server. '
      'Login dengan akun $namaPemilik terlebih dahulu agar data terkirim, '
      'baru kemudian akun lain dapat dipakai di HP ini.';

  @override
  String toString() => pesan;
}

/// AP-01: login, ganti password, logout. Token & device_id di secure storage.
class AuthRepository {
  AuthRepository({
    required this._api,
    required AppDatabase db,
    required this._kredensial,
    this._info = const InfoPerangkatPlatform(),
  }) : _db = db,
       _outbox = OutboxRepository(db),
       _meta = MetaSyncRepository(db);

  final JimpitanApi _api;
  final AppDatabase _db;
  final PenyimpanKredensial _kredensial;
  final InfoPerangkat _info;
  final OutboxRepository _outbox;
  final MetaSyncRepository _meta;

  /// Memulihkan sesi dari secure storage saat aplikasi dibuka (tetap login selama token berlaku, A-61).
  Future<Sesi> pulihkan() async {
    final profil = await _kredensial.profil();
    final token = await _kredensial.token();
    if (profil == null || token == null) {
      return SesiBelumLogin(usernameTerakhir: profil?.username);
    }
    return profil.wajibGantiPassword ? SesiWajibGantiPassword(profil) : SesiAktif(profil);
  }

  /// Login. Melempar [GalatServer] (LOGIN_GAGAL, PERAN_TIDAK_SESUAI, PERANGKAT_LAIN_AKTIF,
  /// VERSI_APLIKASI_USANG, …), [GalatJaringan], atau [GalatOutboxPenggunaLain].
  Future<Sesi> login({required String username, required String password, bool paksa = false}) async {
    final user = username.trim().toLowerCase();
    final profilLama = await _kredensial.profil();
    final jumlahOutbox = await _outbox.jumlah();
    if (jumlahOutbox > 0 && profilLama != null && profilLama.username.toLowerCase() != user) {
      throw GalatOutboxPenggunaLain(jumlah: jumlahOutbox, namaPemilik: profilLama.nama);
    }

    final data = await _api.login(
      username: user,
      password: password,
      deviceId: await _kredensial.deviceId(),
      namaPerangkat: await _info.namaPerangkat(),
      versiAplikasi: await _info.versiAplikasi(),
      paksa: paksa,
    );
    final profil = ProfilPengguna.dariJson(Map<String, dynamic>.from(data['pengguna'] as Map));

    final pemilik = await _meta.pemilikUserId();
    if (pemilik != null && pemilik != profil.id) {
      if (await _outbox.jumlah() > 0) {
        // Seharusnya sudah tercegah oleh cek username; jaga-jaga bila username berubah.
        throw GalatOutboxPenggunaLain(jumlah: await _outbox.jumlah(), namaPemilik: profilLama?.nama ?? 'pengguna lain');
      }
      // Pengguna berbeda & tidak ada data tertunda: bersihkan data lokal pengguna lama.
      await _db.kosongkanSemua();
    }
    await _meta.tulis(KunciMeta.pemilikUserId, profil.id);
    await _meta.tulis(KunciMeta.pemilikNama, profil.nama);
    await _kredensial.simpanSesi(
      token: data['token'] as String,
      kedaluwarsaAt: data['kedaluwarsa_at'] as String?,
      profil: profil,
    );
    return profil.wajibGantiPassword ? SesiWajibGantiPassword(profil) : SesiAktif(profil);
  }

  Future<Sesi> gantiPassword({required String passwordLama, required String passwordBaru}) async {
    final data = await _api.gantiPassword(passwordLama: passwordLama, passwordBaru: passwordBaru);
    final profil = ProfilPengguna.dariJson(data);
    await _kredensial.simpanProfil(profil);
    return profil.wajibGantiPassword ? SesiWajibGantiPassword(profil) : SesiAktif(profil);
  }

  /// Logout: cabut token di server (bila online) lalu hapus token lokal.
  /// Outbox dan data lokal tetap — hanya pengguna yang sama yang dapat mengirimnya.
  Future<void> logout() async {
    try {
      await _api.logout();
    } on GalatApi {
      // Offline atau token sudah tidak berlaku: tetap keluar di HP.
    }
    await _kredensial.hapusToken();
  }

  /// Dipanggil saat server menjawab 401 di tengah pemakaian.
  Future<void> sesiBerakhir() => _kredensial.hapusToken();

  Future<int> jumlahOutbox() => _outbox.jumlah();
}

/// Validasi password baru di HP (A-80: minimal 8 karakter, huruf dan angka).
String? validasiPasswordBaru(String lama, String baru, String konfirmasi) {
  if (baru.length < 8) return 'Password baru minimal 8 karakter.';
  if (!RegExp(r'[A-Za-z]').hasMatch(baru) || !RegExp(r'[0-9]').hasMatch(baru)) {
    return 'Password baru harus mengandung huruf dan angka.';
  }
  if (baru == lama) return 'Password baru harus berbeda dari password lama.';
  if (baru != konfirmasi) return 'Konfirmasi password tidak sama.';
  return null;
}
