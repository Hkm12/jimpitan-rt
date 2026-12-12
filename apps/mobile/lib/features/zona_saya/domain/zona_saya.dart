/// Zona Saya (desain 2026-12-08) — model respons `GET /mobile/zona-saya` dan
/// `GET /mobile/zona-saya/rumah/{id}`. Angka di sini adalah angka RESMI: hanya dari
/// pencatatan yang tugasnya sudah diverifikasi Admin/bendahara. Parsing toleran seperti
/// model regu: field yang belum ada diberi nilai aman.
library;

int _int(Object? v) => (v as num?)?.toInt() ?? 0;
Map<String, dynamic> _peta(Object? v) => v is Map ? Map<String, dynamic>.from(v) : const <String, dynamic>{};
List<Map<String, dynamic>> _daftar(Object? v) =>
    v is List ? [for (final x in v.whereType<Map<dynamic, dynamic>>()) Map<String, dynamic>.from(x)] : const [];

/// Angka dari field baru (tunggakan): terima num / string angka; selain itu null
/// agar entri rusak bisa dilewati, bukan membuat parsing gagal.
int? _intAman(Object? v) {
  if (v is num) return v.toInt();
  if (v is String) return int.tryParse(v.trim());
  return null;
}

/// Kalimat keterangan siap tampil dari server; field absen/bukan daftar (server
/// lama) → kosong, entri bukan string / kosong dilewati.
List<String> _daftarKeterangan(Object? v) => v is List
    ? [
        for (final x in v)
          if (x is String && x.trim().isNotEmpty) x.trim(),
      ]
    : const [];

/// Tunggakan satu bulan lampau yang masih terbuka untuk rumah ini.
class TunggakanRumah {
  const TunggakanRumah({required this.tahun, required this.bulan, required this.nominal});

  /// Null bila bentuknya tidak sesuai kontrak (bukan peta / angka tidak terbaca).
  static TunggakanRumah? cobaDariJson(Object? v) {
    if (v is! Map) return null;
    final tahun = _intAman(v['tahun']);
    final bulan = _intAman(v['bulan']);
    final nominal = _intAman(v['nominal']);
    if (tahun == null || bulan == null || nominal == null) return null;
    return TunggakanRumah(tahun: tahun, bulan: bulan, nominal: nominal);
  }

  final int tahun;
  final int bulan;
  final int nominal;
}

/// Daftar tunggakan; field absen/bukan daftar (server lama) → kosong.
List<TunggakanRumah> _daftarTunggakan(Object? v) =>
    v is List ? [for (final x in v) ?TunggakanRumah.cobaDariJson(x)] : const [];

class RumahZonaSaya {
  const RumahZonaSaya({
    required this.id,
    required this.kodeRumah,
    required this.target,
    required this.saldoAwal,
    required this.terbayarBulanIni,
    required this.total,
    required this.kurang,
    required this.lunas,
    required this.status,
    this.alamat,
    this.nomorRumah,
    this.namaKepalaKeluarga,
    this.tunggakan = const [],
    this.keterangan = const [],
  });

  factory RumahZonaSaya.dariJson(Map<String, dynamic> j) {
    final r = _peta(j['rumah']);
    return RumahZonaSaya(
      id: r['id'] as String? ?? '',
      kodeRumah: r['kode_rumah'] as String? ?? '-',
      alamat: r['alamat'] as String?,
      nomorRumah: r['nomor_rumah'] as String?,
      namaKepalaKeluarga: r['nama_kepala_keluarga'] as String?,
      target: _int(j['target']),
      saldoAwal: _int(j['saldo_awal']),
      terbayarBulanIni: _int(j['terbayar_bulan_ini']),
      total: _int(j['total']),
      kurang: _int(j['kurang']),
      lunas: j['lunas'] == true,
      status: j['status'] as String? ?? '',
      tunggakan: _daftarTunggakan(j['tunggakan']),
      keterangan: _daftarKeterangan(j['keterangan']),
    );
  }

  final String id;
  final String kodeRumah;
  final String? alamat;
  final String? nomorRumah;
  final String? namaKepalaKeluarga;
  final int target;
  final int saldoAwal;
  final int terbayarBulanIni;
  final int total;
  final int kurang;
  final bool lunas;

  /// belum_lunas | mencapai_target | lunas_terverifikasi (StatusLunasBulanan server).
  final String status;

  /// Tunggakan bulan-bulan lampau yang masih terbuka; kosong pada server lama.
  final List<TunggakanRumah> tunggakan;

  /// Kalimat siap tampil dari server (tunggakan, pelunasan tunggakan, kredit
  /// bulan depan, pemutihan) — ditampilkan apa adanya sebagai baris kecil di
  /// bawah status bulan ini. Kosong pada server lama / bila tidak ada catatan.
  final List<String> keterangan;

  bool cocok(String cari) {
    final c = cari.trim().toLowerCase();
    if (c.isEmpty) return true;
    return [kodeRumah, alamat, namaKepalaKeluarga].whereType<String>().any((s) => s.toLowerCase().contains(c));
  }
}

class RingkasanZonaSaya {
  const RingkasanZonaSaya({required this.totalRumah, required this.jumlahLunas, required this.totalTerkumpul});

  factory RingkasanZonaSaya.dariJson(Map<String, dynamic> j) => RingkasanZonaSaya(
    totalRumah: _int(j['total_rumah']),
    jumlahLunas: _int(j['jumlah_lunas']),
    totalTerkumpul: _int(j['total_terkumpul']),
  );

  final int totalRumah;
  final int jumlahLunas;
  final int totalTerkumpul;
}

class ZonaSayaData {
  const ZonaSayaData({
    required this.tahun,
    required this.bulan,
    required this.target,
    required this.ringkasan,
    required this.rumah,
    this.zonaId,
    this.zonaNama,
    this.dataResmiSampai,
  });

  factory ZonaSayaData.dariJson(Map<String, dynamic> j) {
    final z = j['zona'];
    return ZonaSayaData(
      zonaId: z is Map ? z['id'] as String? : null,
      zonaNama: z is Map ? z['nama'] as String? : null,
      tahun: _int(j['tahun']),
      bulan: _int(j['bulan']),
      target: _int(j['target']),
      dataResmiSampai: j['data_resmi_sampai'] as String?,
      ringkasan: RingkasanZonaSaya.dariJson(_peta(j['ringkasan'])),
      rumah: [for (final r in _daftar(j['rumah'])) RumahZonaSaya.dariJson(r)],
    );
  }

  final String? zonaId;
  final String? zonaNama;
  final int tahun;
  final int bulan;
  final int target;

  /// Tanggal penarikan terverifikasi terakhir yang masuk hitungan (Y-m-d); null bila belum ada.
  final String? dataResmiSampai;
  final RingkasanZonaSaya ringkasan;
  final List<RumahZonaSaya> rumah;

  bool get punyaZona => zonaId != null;
}

class RiwayatMingguanZona {
  const RiwayatMingguanZona({
    required this.periodeKode,
    required this.status,
    required this.nominalTagihan,
    required this.nominalDiterima,
    this.tanggalMulai,
    this.tanggalTugas,
    this.petugasNama,
    this.petugasKode,
  });

  factory RiwayatMingguanZona.dariJson(Map<String, dynamic> j) {
    final p = _peta(j['periode']);
    final pt = j['petugas'];
    return RiwayatMingguanZona(
      periodeKode: p['kode'] as String? ?? '',
      tanggalMulai: p['tanggal_mulai'] as String?,
      tanggalTugas: j['tanggal_tugas'] as String?,
      status: j['status'] as String? ?? '',
      nominalTagihan: _int(j['nominal_tagihan']),
      nominalDiterima: _int(j['nominal_diterima']),
      petugasNama: pt is Map ? pt['nama'] as String? : null,
      petugasKode: pt is Map ? pt['kode_petugas'] as String? : null,
    );
  }

  final String periodeKode;
  final String? tanggalMulai;
  final String? tanggalTugas;
  final String status;
  final int nominalTagihan;
  final int nominalDiterima;
  final String? petugasNama;
  final String? petugasKode;
}

class DetailRumahZona {
  const DetailRumahZona({required this.rumah, required this.riwayat, this.dataResmiSampai});

  factory DetailRumahZona.dariJson(Map<String, dynamic> j) => DetailRumahZona(
    rumah: RumahZonaSaya.dariJson(j),
    dataResmiSampai: j['data_resmi_sampai'] as String?,
    riwayat: [for (final r in _daftar(j['riwayat'])) RiwayatMingguanZona.dariJson(r)],
  );

  final RumahZonaSaya rumah;
  final String? dataResmiSampai;
  final List<RiwayatMingguanZona> riwayat;
}

/// Saring daftar rumah Zona Saya menurut teks cari (kode, alamat, nama KK).
List<RumahZonaSaya> saringRumahZona(List<RumahZonaSaya> rumah, String cari) => [
  for (final r in rumah)
    if (r.cocok(cari)) r,
];
