import 'dart:async';

import 'package:flutter_riverpod/flutter_riverpod.dart';

import '../../../../core/network/galat_api.dart';
import '../../../../core/providers.dart';
import '../../data/auth_repository.dart';
import '../../data/info_perangkat.dart';
import '../../domain/sesi.dart';

final infoPerangkatProvider = Provider<InfoPerangkat>((ref) => const InfoPerangkatPlatform());

final authRepositoryProvider = Provider<AuthRepository>(
  (ref) => AuthRepository(
    api: ref.watch(apiProvider),
    db: ref.watch(databaseProvider),
    kredensial: ref.watch(kredensialProvider),
    info: ref.watch(infoPerangkatProvider),
  ),
);

final sesiProvider = NotifierProvider<SesiController, Sesi>(SesiController.new);

/// Mengelola status sesi. Galat 401 di tengah jalan mengembalikan ke layar login
/// tanpa menghapus outbox; data dikirim setelah pengguna yang sama login kembali.
class SesiController extends Notifier<Sesi> {
  @override
  Sesi build() {
    final sub = ref.watch(peristiwaSesiProvider).stream.listen(_tanganiGalatSesi);
    ref.onDispose(sub.cancel);
    unawaited(_pulihkan());
    return const SesiMemuat();
  }

  AuthRepository get _auth => ref.read(authRepositoryProvider);

  Future<void> _pulihkan() async {
    state = await _auth.pulihkan();
  }

  Future<void> login({required String username, required String password, bool paksa = false}) async {
    state = await _auth.login(username: username, password: password, paksa: paksa);
  }

  Future<void> gantiPassword({required String passwordLama, required String passwordBaru}) async {
    state = await _auth.gantiPassword(passwordLama: passwordLama, passwordBaru: passwordBaru);
  }

  Future<void> logout() async {
    final username = switch (state) {
      SesiAktif(:final profil) || SesiWajibGantiPassword(:final profil) => profil.username,
      _ => null,
    };
    await _auth.logout();
    state = SesiBelumLogin(usernameTerakhir: username);
  }

  Future<void> _tanganiGalatSesi(GalatServer g) async {
    final sekarang = state;
    final profil = switch (sekarang) {
      SesiAktif(:final profil) || SesiWajibGantiPassword(:final profil) => profil,
      _ => null,
    };
    if (g.kode == 'WAJIB_GANTI_PASSWORD' && profil != null) {
      state = SesiWajibGantiPassword(profil.salin(wajibGantiPassword: true));
      return;
    }
    if (sekarang is SesiBelumLogin) return;
    await _auth.sesiBerakhir();
    final jumlah = await _auth.jumlahOutbox();
    state = SesiBelumLogin(
      usernameTerakhir: profil?.username,
      pesan: [
        g.pesan,
        if (jumlah > 0) '$jumlah data yang belum terkirim tetap tersimpan dan akan dikirim setelah Anda login kembali.',
      ].join('\n'),
    );
  }
}
