import '../../../core/config/konfigurasi.dart';
import '../../../core/database/app_database.dart';
import '../../../core/sync/meta_sync_repository.dart';
import '../domain/hasil_pindai.dart';

/// Mencocokkan isi QR `JRT1:<token>` dengan tabel QR lokal.
class PencocokQr {
  PencocokQr(this._db) : _meta = MetaSyncRepository(_db);

  final AppDatabase _db;
  final MetaSyncRepository _meta;

  Future<HasilPindai> cocokkan(String isiMentah) async {
    final isi = isiMentah.trim();
    final prefix = (await _meta.pengaturan())['prefix_qr'] as String? ?? Konfigurasi.prefixQrBawaan;
    if (!isi.startsWith(prefix) || isi.length <= prefix.length) return QrFormatTidakDikenal(isi);

    final qr = await (_db.select(_db.qrLokal)..where((q) => q.isiQr.equals(isi))).get();
    if (qr.isEmpty) return const QrTidakDikenal();

    final aktif = qr.where((q) => q.aktif).firstOrNull;
    final pilih = aktif ?? qr.first;
    final rumah = await (_db.select(_db.rumahLokal)..where((r) => r.id.equals(pilih.rumahId))).getSingleOrNull();
    if (aktif == null) return QrSudahDicabut(rumah);
    if (rumah == null) return const QrRumahTidakAktif();
    return QrCocok(rumah: rumah, isiQr: isi);
  }
}

extension PencariKodeRumah on PencocokQr {
  /// Mencari rumah lokal dari kode rumah (tidak peka huruf, spasi tepi diabaikan) —
  /// dipakai form input kode manual di layar Scan (Kunci Zona, 2026-12-09).
  Future<RumahLokalData?> rumahDariKode(String kode) async {
    final dicari = kode.trim().toLowerCase();
    if (dicari.isEmpty) return null;
    final semua = await _db.select(_db.rumahLokal).get();
    for (final r in semua) {
      if (r.kodeRumah.trim().toLowerCase() == dicari) return r;
    }
    return null;
  }
}
