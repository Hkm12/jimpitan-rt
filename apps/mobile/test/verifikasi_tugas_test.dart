import 'package:flutter_test/flutter_test.dart';
import 'package:jimpitan_petugas/core/database/app_database.dart';
import 'package:jimpitan_petugas/core/sync/meta_sync_repository.dart';
import 'package:jimpitan_petugas/core/sync/penerap_pull.dart';

import 'pendukung/palsu.dart';
import 'penerap_pull_test.dart' show responsPull;

/// Alasan penolakan Admin dari pull harus tersimpan agar petugas tahu yang harus diperbaiki (AP-08).
void main() {
  late AppDatabase db;
  late PenerapPull penerap;

  setUp(() {
    db = dbUji();
    penerap = PenerapPull(db, MetaSyncRepository(db));
  });
  tearDown(() => db.close());

  Map<String, dynamic> tugasJson({String status = 'ditolak', String? keputusan, String? catatan}) => {
    'id': 't1',
    'jadwal_id': 'j1',
    'periode_id': 'p1',
    'status': status,
    'tanggal_tugas': '2026-11-16',
    'jumlah_rumah': 2,
    'total_tercatat': 3000,
    'uang_diserahkan': 3000,
    'diserahkan_at': '2026-11-16T23:00:00+07:00',
    'catatan_petugas': null,
    'keputusan_verifikasi': keputusan,
    'catatan_verifikasi': catatan,
    'updated_at': '2026-11-17T08:00:00+07:00',
  };

  test('catatan verifikasi (alasan tolak) disimpan dari pull', () async {
    await penerap.terapkan(
      responsPull(
        tugas: [tugasJson(keputusan: 'ditolak', catatan: 'Rumah A-01 belum dicatat')],
      ),
      sekarang: DateTime.utc(2026, 11, 17, 1),
    );

    final t = await db.select(db.tugasLokal).getSingle();
    expect(t.status, 'ditolak');
    expect(t.keputusanVerifikasi, 'ditolak');
    expect(t.catatanVerifikasi, 'Rumah A-01 belum dicatat');
  });

  test('respons server lama tanpa field verifikasi tetap diterima', () async {
    final json = tugasJson(status: 'berlangsung')
      ..remove('keputusan_verifikasi')
      ..remove('catatan_verifikasi');
    await penerap.terapkan(responsPull(tugas: [json]), sekarang: DateTime.utc(2026, 11, 17, 1));

    final t = await db.select(db.tugasLokal).getSingle();
    expect(t.catatanVerifikasi, isNull);
  });
}
