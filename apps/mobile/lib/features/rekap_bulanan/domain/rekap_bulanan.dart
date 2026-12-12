/// Rekap Bulanan (Kunci Zona Permanen, 2026-12-09) — model respons
/// `GET /mobile/rekap-bulanan` dan `GET /mobile/rekap-bulanan/rumah/{id}`.
/// Angka RESMI (hanya terverifikasi), sumber yang sama dengan Zona Saya, tetapi untuk
/// SEMUA zona dalam mode hanya-lihat. Parsing toleran seperti model zona_saya/regu.
library;

import '../../zona_saya/domain/zona_saya.dart';

int _int(Object? v) => (v as num?)?.toInt() ?? 0;
Map<String, dynamic> _peta(Object? v) => v is Map ? Map<String, dynamic>.from(v) : const <String, dynamic>{};
List<Map<String, dynamic>> _daftar(Object? v) =>
    v is List ? [for (final x in v.whereType<Map<dynamic, dynamic>>()) Map<String, dynamic>.from(x)] : const [];

/// Satu kolom minggu pada tabel: periode + tanggal Sabtu penarikannya.
class MingguRekap {
  const MingguRekap({required this.periodeId, required this.label, this.tanggalMulai, this.tanggalSabtu});

  factory MingguRekap.dariJson(Map<String, dynamic> j) => MingguRekap(
    periodeId: j['periode_id'] as String? ?? '',
    label: j['label'] as String? ?? '',
    tanggalMulai: j['tanggal_mulai'] as String?,
    tanggalSabtu: j['tanggal_sabtu'] as String?,
  );

  final String periodeId;

  /// Label kolom, mis. "Mg 1".
  final String label;
  final String? tanggalMulai;

  /// Tanggal Sabtu penarikan (Y-m-d) untuk subjudul kolom `dd/MM`.
  final String? tanggalSabtu;
}

/// Sel satu rumah pada satu minggu: nominal terverifikasi; null = belum ada catatan.
class SelRekap {
  const SelRekap({required this.periodeId, this.nominal});

  factory SelRekap.dariJson(Map<String, dynamic> j) =>
      SelRekap(periodeId: j['periode_id'] as String? ?? '', nominal: (j['nominal'] as num?)?.toInt());

  final String periodeId;
  final int? nominal;
}

/// Satu baris tabel: posisi bulanan rumah (bentuk sama dengan Zona Saya) + sel mingguan.
class RumahRekapBulanan {
  const RumahRekapBulanan({required this.posisi, required this.sel});

  factory RumahRekapBulanan.dariJson(Map<String, dynamic> j) => RumahRekapBulanan(
    posisi: RumahZonaSaya.dariJson(j),
    sel: [for (final s in _daftar(j['sel'])) SelRekap.dariJson(s)],
  );

  final RumahZonaSaya posisi;
  final List<SelRekap> sel;

  /// Nominal pada minggu [periodeId]; null bila rumah belum dicatat minggu itu.
  int? nominalUntuk(String periodeId) {
    for (final s in sel) {
      if (s.periodeId == periodeId) return s.nominal;
    }
    return null;
  }
}

/// Blok satu zona pada rekap bulanan.
class ZonaRekapBulanan {
  const ZonaRekapBulanan({
    required this.id,
    required this.nama,
    required this.urutan,
    required this.totalRumah,
    required this.jumlahLunas,
    required this.rumah,
    this.dataResmiSampai,
  });

  factory ZonaRekapBulanan.dariJson(Map<String, dynamic> j) {
    final z = _peta(j['zona']);
    final ringkasan = _peta(j['ringkasan']);
    return ZonaRekapBulanan(
      id: z['id'] as String? ?? '',
      nama: z['nama'] as String? ?? '-',
      urutan: _int(z['urutan']),
      dataResmiSampai: j['data_resmi_sampai'] as String?,
      totalRumah: _int(ringkasan['total_rumah']),
      jumlahLunas: _int(ringkasan['jumlah_lunas']),
      rumah: [for (final r in _daftar(j['rumah'])) RumahRekapBulanan.dariJson(r)],
    );
  }

  final String id;
  final String nama;
  final int urutan;
  final String? dataResmiSampai;
  final int totalRumah;
  final int jumlahLunas;
  final List<RumahRekapBulanan> rumah;
}

/// Respons lengkap rekap bulanan satu bulan.
class RekapBulananData {
  const RekapBulananData({
    required this.tahun,
    required this.bulan,
    required this.target,
    required this.minggu,
    required this.zona,
    this.dataResmiSampai,
    this.zonaSayaId,
  });

  factory RekapBulananData.dariJson(Map<String, dynamic> j) => RekapBulananData(
    tahun: _int(j['tahun']),
    bulan: _int(j['bulan']),
    target: _int(j['target']),
    dataResmiSampai: j['data_resmi_sampai'] as String?,
    zonaSayaId: j['zona_saya_id'] as String?,
    minggu: [for (final m in _daftar(j['minggu'])) MingguRekap.dariJson(m)],
    zona: [for (final z in _daftar(j['zona'])) ZonaRekapBulanan.dariJson(z)],
  );

  final int tahun;
  final int bulan;
  final int target;

  /// Tanggal penarikan terverifikasi terakhir yang masuk hitungan (Y-m-d); null bila belum ada.
  final String? dataResmiSampai;
  final String? zonaSayaId;
  final List<MingguRekap> minggu;
  final List<ZonaRekapBulanan> zona;

  /// Zona terurut untuk tampilan: zona petugas yang membuka paling atas, lalu urutan zona.
  List<ZonaRekapBulanan> get zonaTerurut {
    final hasil = [...zona]
      ..sort((a, b) {
        final aSaya = a.id == zonaSayaId ? 0 : 1;
        final bSaya = b.id == zonaSayaId ? 0 : 1;
        if (aSaya != bSaya) return aSaya.compareTo(bSaya);
        return a.urutan.compareTo(b.urutan);
      });
    return hasil;
  }
}
