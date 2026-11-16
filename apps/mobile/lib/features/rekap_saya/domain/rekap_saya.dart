/// Rekap absensi & tunggakan denda milik petugas (K-37, K-39, A-111–A-113) dari
/// `GET /mobile/rekap-saya` (`MobileRekapSayaController`). Parsing toleran agar cache lama
/// tetap terbaca.
library;

import '../../../core/utils/waktu.dart';

int _int(Object? v) => (v as num?)?.toInt() ?? 0;
Map<String, dynamic> _peta(Object? v) => v is Map ? Map<String, dynamic>.from(v) : const <String, dynamic>{};

/// Status kehadiran per jadwal.
abstract final class StatusKehadiran {
  static const hadir = 'hadir';
  static const tidakHadir = 'tidak_hadir';
  static const dibatalkan = 'dibatalkan';
  static const akanDatang = 'akan_datang';

  static String label(String status) => switch (status) {
    hadir => 'Hadir',
    tidakHadir => 'Tidak hadir',
    dibatalkan => 'Jadwal dibatalkan',
    akanDatang => 'Akan datang',
    _ => status,
  };
}

/// Status denda (K-37, A-112).
abstract final class StatusDenda {
  static const belumDibayar = 'belum_dibayar';
  static const lunas = 'lunas';
  static const dibebaskan = 'dibebaskan';

  static String label(String status) => switch (status) {
    belumDibayar => 'Belum dibayar',
    lunas => 'Lunas',
    dibebaskan => 'Dibebaskan',
    _ => status,
  };
}

class KehadiranSaya {
  const KehadiranSaya({
    required this.jumlahJadwal,
    required this.hadir,
    required this.tidakHadir,
    required this.dibatalkan,
    required this.akanDatang,
    this.persenHadir,
  });

  factory KehadiranSaya.dariJson(Map<String, dynamic> j) => KehadiranSaya(
    jumlahJadwal: _int(j['jumlah_jadwal']),
    hadir: _int(j['hadir']),
    tidakHadir: _int(j['tidak_hadir']),
    dibatalkan: _int(j['dibatalkan']),
    akanDatang: _int(j['akan_datang']),
    persenHadir: (j['persen_hadir'] as num?)?.toInt(),
  );

  /// Jadwal yang sudah lewat batas absensi (hadir + tidak hadir).
  final int jumlahJadwal;
  final int hadir;
  final int tidakHadir;
  final int dibatalkan;
  final int akanDatang;

  /// null bila belum ada jadwal yang selesai.
  final int? persenHadir;
}

class RingkasanDendaSaya {
  const RingkasanDendaSaya({
    required this.jumlahBelumDibayar,
    required this.totalBelumDibayar,
    required this.totalLunas,
    required this.jumlahDibebaskan,
  });

  factory RingkasanDendaSaya.dariJson(Map<String, dynamic> j) => RingkasanDendaSaya(
    jumlahBelumDibayar: _int(j['jumlah_belum_dibayar']),
    totalBelumDibayar: _int(j['total_belum_dibayar']),
    totalLunas: _int(j['total_lunas']),
    jumlahDibebaskan: _int(j['jumlah_dibebaskan']),
  );

  final int jumlahBelumDibayar;

  /// Tunggakan dari SEMUA denda (bukan hanya rentang tanggal rekap).
  final int totalBelumDibayar;
  final int totalLunas;
  final int jumlahDibebaskan;

  bool get adaTunggakan => totalBelumDibayar > 0;
}

class DendaJadwal {
  const DendaJadwal({required this.id, required this.nominal, required this.status, this.dibayarAt, this.alasanBebas});

  factory DendaJadwal.dariJson(Map<String, dynamic> j) => DendaJadwal(
    id: j['id'] as String? ?? '',
    nominal: _int(j['nominal']),
    status: j['status'] as String? ?? StatusDenda.belumDibayar,
    dibayarAt: parseWaktu(j['dibayar_at']),
    alasanBebas: j['alasan_bebas'] as String?,
  );

  final String id;
  final int nominal;
  final String status;
  final DateTime? dibayarAt;
  final String? alasanBebas;

  String get labelStatus => StatusDenda.label(status);
}

class RiwayatJadwalSaya {
  const RiwayatJadwalSaya({
    required this.jadwalId,
    required this.tanggalTugas,
    required this.status,
    this.periode,
    this.regu,
    this.waktuMasuk,
    this.waktuPulang,
    this.absenOffline = false,
    this.denda,
  });

  factory RiwayatJadwalSaya.dariJson(Map<String, dynamic> j) => RiwayatJadwalSaya(
    jadwalId: j['jadwal_id'] as String? ?? '',
    tanggalTugas: j['tanggal_tugas'] as String? ?? '',
    status: j['status'] as String? ?? '',
    periode: j['periode'] as String?,
    regu: j['regu'] as String?,
    waktuMasuk: parseWaktu(j['waktu_masuk']),
    waktuPulang: parseWaktu(j['waktu_pulang']),
    absenOffline: j['absen_offline'] == true,
    denda: j['denda'] is Map ? DendaJadwal.dariJson(_peta(j['denda'])) : null,
  );

  final String jadwalId;
  final String tanggalTugas;
  final String status;
  final String? periode;
  final String? regu;
  final DateTime? waktuMasuk;
  final DateTime? waktuPulang;
  final bool absenOffline;
  final DendaJadwal? denda;

  String get labelStatus => StatusKehadiran.label(status);
}

class RekapSaya {
  const RekapSaya({
    required this.dari,
    required this.sampai,
    required this.kehadiran,
    required this.denda,
    required this.riwayat,
    this.waktuServer,
  });

  factory RekapSaya.dariJson(Map<String, dynamic> j) => RekapSaya(
    dari: j['dari'] as String? ?? '',
    sampai: j['sampai'] as String? ?? '',
    kehadiran: KehadiranSaya.dariJson(_peta(j['kehadiran'])),
    denda: RingkasanDendaSaya.dariJson(_peta(j['denda'])),
    riwayat: [
      if (j['riwayat'] is List)
        for (final r in (j['riwayat'] as List).whereType<Map<dynamic, dynamic>>())
          RiwayatJadwalSaya.dariJson(Map<String, dynamic>.from(r)),
    ],
    waktuServer: parseWaktu(j['waktu_server']),
  );

  final String dari;
  final String sampai;
  final KehadiranSaya kehadiran;
  final RingkasanDendaSaya denda;
  final List<RiwayatJadwalSaya> riwayat;
  final DateTime? waktuServer;
}
