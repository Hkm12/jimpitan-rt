import 'package:flutter_test/flutter_test.dart';
import 'package:jimpitan_petugas/core/database/app_database.dart';
import 'package:jimpitan_petugas/core/network/galat_api.dart';
import 'package:jimpitan_petugas/core/security/kredensial.dart';
import 'package:jimpitan_petugas/core/security/penyimpanan_aman.dart';
import 'package:jimpitan_petugas/core/sync/meta_sync_repository.dart';
import 'package:jimpitan_petugas/core/sync/outbox_repository.dart';
import 'package:jimpitan_petugas/features/auth/data/auth_repository.dart';
import 'package:jimpitan_petugas/features/auth/data/info_perangkat.dart';
import 'package:jimpitan_petugas/features/auth/domain/sesi.dart';

import 'pendukung/palsu.dart';

Map<String, dynamic> responsLogin(String userId, String username, {bool wajibGanti = false}) => {
  'token': 'token-$username',
  'kedaluwarsa_at': '2026-12-16T20:00:00+07:00',
  'perangkat_id': 'perangkat-1',
  'pengguna': {
    'id': userId,
    'nama': 'Nama $username',
    'username': username,
    'peran': 'petugas',
    'wajib_ganti_password': wajibGanti,
    'petugas': {'id': 'pt-$userId', 'kode_petugas': 'P001'},
  },
};

void main() {
  late AppDatabase db;
  late ApiPalsu api;
  late PenyimpananAmanMemori aman;
  late PenyimpanKredensial kredensial;
  late AuthRepository auth;
  late OutboxRepository outbox;

  setUp(() {
    db = dbUji();
    api = ApiPalsu();
    aman = PenyimpananAmanMemori();
    kredensial = PenyimpanKredensial(aman, pembuatId: IdBerurut());
    auth = AuthRepository(api: api, db: db, kredensial: kredensial, info: const InfoPerangkatTetap());
    outbox = OutboxRepository(db);
    api.saatLogin = (b) async => responsLogin(b['username'] == 'petugas1' ? 'u1' : 'u2', b['username'] as String);
  });
  tearDown(() => db.close());

  Future<void> isiOutbox() => outbox.simpan(
    jenis: 'absensi',
    entitasId: 'x',
    sekarang: waktuUji,
    payload: {'jenis': 'absensi', 'id': 'x', 'data': <String, dynamic>{}},
  );

  test('login menyimpan token di secure storage dan device_id tetap', () async {
    final sesi = await auth.login(username: ' Petugas1 ', password: 'rahasia1');
    expect(sesi, isA<SesiAktif>());
    expect(aman.isi[KunciAman.token], 'token-petugas1');
    final device = aman.isi[KunciAman.deviceId];
    expect(device, isNotNull);
    await auth.login(username: 'petugas1', password: 'rahasia1');
    expect(aman.isi[KunciAman.deviceId], device);
    expect(await MetaSyncRepository(db).pemilikUserId(), 'u1');
  });

  test('wajib ganti password diarahkan ke layar ganti password', () async {
    api.saatLogin = (_) async => responsLogin('u1', 'petugas1', wajibGanti: true);
    expect(await auth.login(username: 'petugas1', password: 'x'), isA<SesiWajibGantiPassword>());
  });

  test('sesi berakhir (401): token dihapus, outbox & profil tetap', () async {
    await auth.login(username: 'petugas1', password: 'x');
    await isiOutbox();
    await auth.sesiBerakhir();
    expect(aman.isi[KunciAman.token], isNull);
    expect(await outbox.jumlah(), 1);
    expect((await auth.pulihkan()), isA<SesiBelumLogin>());
    // Login ulang pengguna yang sama: outbox tetap untuk dikirim.
    await auth.login(username: 'petugas1', password: 'x');
    expect(await outbox.jumlah(), 1);
  });

  test('pengguna lain ditolak login selama outbox pengguna lama belum terkirim', () async {
    await auth.login(username: 'petugas1', password: 'x');
    await isiOutbox();
    await auth.logout();
    await expectLater(
      auth.login(username: 'petugas2', password: 'y'),
      throwsA(isA<GalatOutboxPenggunaLain>().having((g) => g.pesan, 'pesan', contains('Nama petugas1'))),
    );
    expect(api.panggilan.where((p) => p == 'login'), hasLength(1), reason: 'tidak menghubungi server');
    expect(await outbox.jumlah(), 1);
  });

  test('pengguna lain boleh login bila outbox kosong; data lokal lama dibersihkan', () async {
    await auth.login(username: 'petugas1', password: 'x');
    await isiDataDasar(db);
    await auth.logout();
    await auth.login(username: 'petugas2', password: 'y');
    expect(await db.select(db.rumahLokal).get(), isEmpty);
    expect(await MetaSyncRepository(db).pemilikUserId(), 'u2');
    expect(await MetaSyncRepository(db).cursor(), isNull, reason: 'pull berikutnya snapshot penuh');
  });

  test('galat server login diteruskan apa adanya (mis. 409 PERANGKAT_LAIN_AKTIF)', () async {
    api.saatLogin = (b) async {
      if (b['paksa'] != true) {
        throw const GalatServer(status: 409, kode: 'PERANGKAT_LAIN_AKTIF', pesan: 'Akun aktif di perangkat lain.');
      }
      return responsLogin('u1', 'petugas1');
    };
    await expectLater(
      auth.login(username: 'petugas1', password: 'x'),
      throwsA(isA<GalatServer>().having((g) => g.kode, 'kode', 'PERANGKAT_LAIN_AKTIF')),
    );
    expect(await auth.login(username: 'petugas1', password: 'x', paksa: true), isA<SesiAktif>());
  });

  test('validasi password baru (A-80)', () {
    expect(validasiPasswordBaru('lama1234', 'pendek1', 'pendek1'), contains('minimal 8'));
    expect(validasiPasswordBaru('lama1234', 'hanyahuruf', 'hanyahuruf'), contains('huruf dan angka'));
    expect(validasiPasswordBaru('lama1234', 'lama1234', 'lama1234'), contains('berbeda'));
    expect(validasiPasswordBaru('lama1234', 'baru12345', 'baru1234'), contains('tidak sama'));
    expect(validasiPasswordBaru('lama1234', 'baru12345', 'baru12345'), isNull);
  });
}
