/// Ringkasan regu (K-34, K-36) dari `GET /mobile/tugas/{id}/regu`
/// (`App\Modules\Regu\Support\PenentuRegu::ringkasan` + `tugas_saya_id`).
///
/// Parsing sengaja toleran: field yang tidak ada diberi nilai aman agar data cache lama
/// tetap bisa ditampilkan.
library;

import '../../../core/database/app_database.dart';
import '../../../core/sync/status_sync.dart';
import '../../../core/utils/waktu.dart';
import '../../pencatatan/data/pencatatan_repository.dart';
import '../../pencatatan/domain/aturan_pencatatan.dart';

int _int(Object? v) => (v as num?)?.toInt() ?? 0;
int? _intAtauNull(Object? v) => (v as num?)?.toInt();
Map<String, dynamic> _peta(Object? v) => v is Map ? Map<String, dynamic>.from(v) : const <String, dynamic>{};
List<Map<String, dynamic>> _daftar(Object? v) =>
    v is List ? [for (final x in v.whereType<Map<dynamic, dynamic>>()) Map<String, dynamic>.from(x)] : const [];

/// Status regu (A-109).
abstract final class StatusRegu {
  static const berlangsung = 'berlangsung';
  static const siapDisetor = 'siap_disetor';
  static const sudahDisetor = 'sudah_disetor';
  static const tanpaAnggota = 'tanpa_anggota';

  static String label(String status) => switch (status) {
    berlangsung => 'Berlangsung',
    siapDisetor => 'Siap disetor',
    sudahDisetor => 'Sudah disetor',
    tanpaAnggota => 'Tanpa anggota',
    _ => status,
  };
}

class PetugasRegu {
  const PetugasRegu({required this.id, required this.kode, required this.nama, this.ketuaZona});

  factory PetugasRegu.dariJson(Map<String, dynamic> j) => PetugasRegu(
    id: j['id'] as String? ?? '',
    kode: j['kode_petugas'] as String? ?? '',
    nama: j['nama'] as String? ?? '-',
    // Kunci Zona (2026-12-09): nama zona yang dipimpin petugas ini; null bila bukan ketua.
    ketuaZona: j['ketua_zona'] as String?,
  );

  final String id;
  final String kode;
  final String nama;

  /// Nama zona yang dipimpinnya sebagai ketua zona; null bila bukan ketua zona.
  final String? ketuaZona;
}

class AbsensiAnggota {
  const AbsensiAnggota({
    required this.status,
    this.waktuMasuk,
    this.waktuPulang,
    this.dihitungHadir,
    this.konfirmasiManual = false,
  });

  factory AbsensiAnggota.dariJson(Map<String, dynamic> j) => AbsensiAnggota(
    status: j['status'] as String? ?? '',
    waktuMasuk: parseWaktu(j['waktu_masuk']),
    waktuPulang: parseWaktu(j['waktu_pulang']),
    // Field aditif rekap gabungan 2026-12-08; respons lama tidak memilikinya → null/false aman.
    dihitungHadir: j['dihitung_hadir'] as bool?,
    konfirmasiManual: j['konfirmasi_manual'] == true,
  );

  final String status;
  final DateTime? waktuMasuk;
  final DateTime? waktuPulang;

  /// Kehadiran terhitung sah menurut aturan server (ada penarikan / konfirmasi manual /
  /// masih masa tenggang). Null bila server belum mengirim field ini.
  final bool? dihitungHadir;

  /// Kehadiran dikonfirmasi manual oleh bendahara/Admin (kasus hadir tanpa penarikan).
  final bool konfirmasiManual;
}

class AnggotaRegu {
  const AnggotaRegu({
    required this.tugasId,
    required this.petugas,
    required this.statusTugas,
    required this.absensi,
    required this.jumlahRumah,
    required this.totalDiterima,
    required this.jumlahKonflik,
    this.uangDiserahkan,
    this.diserahkanAt,
    this.adaTertunda = false,
  });

  factory AnggotaRegu.dariJson(Map<String, dynamic> j) => AnggotaRegu(
    tugasId: j['tugas_id'] as String? ?? '',
    petugas: PetugasRegu.dariJson(_peta(j['petugas'])),
    statusTugas: j['status_tugas'] as String? ?? '',
    absensi: j['absensi'] is Map ? AbsensiAnggota.dariJson(_peta(j['absensi'])) : null,
    jumlahRumah: _int(j['jumlah_rumah']),
    totalDiterima: _int(j['total_diterima']),
    jumlahKonflik: _int(j['jumlah_konflik']),
    uangDiserahkan: _intAtauNull(j['uang_diserahkan']),
    diserahkanAt: parseWaktu(j['diserahkan_at']),
  );

  final String tugasId;
  final PetugasRegu petugas;
  final String statusTugas;
  final AbsensiAnggota? absensi;
  final int jumlahRumah;
  final int totalDiterima;
  final int jumlahKonflik;
  final int? uangDiserahkan;
  final DateTime? diserahkanAt;

  /// Ada pencatatan lokal yang belum terkirim (hanya untuk baris milik sendiri).
  final bool adaTertunda;

  bool get sudahAbsen => absensi != null;
  bool get sudahPulang => absensi?.waktuPulang != null;
  bool get sudahSerah => statusTugas == StatusTugas.diserahkan || statusTugas == StatusTugas.diverifikasi;

  AnggotaRegu salin({int? jumlahRumah, int? totalDiterima, int? jumlahKonflik, bool? adaTertunda}) => AnggotaRegu(
    tugasId: tugasId,
    petugas: petugas,
    statusTugas: statusTugas,
    absensi: absensi,
    jumlahRumah: jumlahRumah ?? this.jumlahRumah,
    totalDiterima: totalDiterima ?? this.totalDiterima,
    jumlahKonflik: jumlahKonflik ?? this.jumlahKonflik,
    uangDiserahkan: uangDiserahkan,
    diserahkanAt: diserahkanAt,
    adaTertunda: adaTertunda ?? this.adaTertunda,
  );
}

class PencatatanRegu {
  const PencatatanRegu({
    required this.id,
    required this.status,
    required this.nominalTagihan,
    required this.nominalDiterima,
    required this.metodeInput,
    required this.petugas,
    this.dicatatAt,
    this.tertunda = false,
  });

  factory PencatatanRegu.dariJson(Map<String, dynamic> j) => PencatatanRegu(
    id: j['id'] as String? ?? '',
    status: j['status'] as String? ?? '',
    nominalTagihan: _int(j['nominal_tagihan']),
    nominalDiterima: _int(j['nominal_diterima']),
    metodeInput: j['metode_input'] as String? ?? '',
    dicatatAt: parseWaktu(j['dicatat_at']),
    petugas: PetugasRegu.dariJson(_peta(j['petugas'])),
  );

  final String id;
  final String status;
  final int nominalTagihan;
  final int nominalDiterima;
  final String metodeInput;
  final DateTime? dicatatAt;
  final PetugasRegu petugas;

  /// Pencatatan lokal milik sendiri yang belum terkirim ke server.
  final bool tertunda;

  String get labelStatus => StatusPencatatan.cobaDariNilai(status)?.label ?? status;
}

class RumahRegu {
  const RumahRegu({
    required this.rumahId,
    required this.kodeRumah,
    required this.nominalDefault,
    required this.statusHunian,
    required this.sudahDitarik,
    required this.adaKonflik,
    this.alamat,
    this.namaKepalaKeluarga,
    this.pencatatan,
  });

  factory RumahRegu.dariJson(Map<String, dynamic> j) => RumahRegu(
    rumahId: j['rumah_id'] as String? ?? '',
    kodeRumah: j['kode_rumah'] as String? ?? '-',
    alamat: j['alamat'] as String?,
    namaKepalaKeluarga: j['nama_kepala_keluarga'] as String?,
    nominalDefault: _int(j['nominal_default']),
    statusHunian: j['status_hunian'] as String? ?? '',
    sudahDitarik: j['sudah_ditarik'] == true,
    adaKonflik: j['ada_konflik'] == true,
    pencatatan: j['pencatatan'] is Map ? PencatatanRegu.dariJson(_peta(j['pencatatan'])) : null,
  );

  final String rumahId;
  final String kodeRumah;
  final String? alamat;
  final String? namaKepalaKeluarga;
  final int nominalDefault;
  final String statusHunian;
  final bool sudahDitarik;
  final bool adaKonflik;
  final PencatatanRegu? pencatatan;

  RumahRegu salin({bool? sudahDitarik, bool? adaKonflik, PencatatanRegu? pencatatan}) => RumahRegu(
    rumahId: rumahId,
    kodeRumah: kodeRumah,
    alamat: alamat,
    namaKepalaKeluarga: namaKepalaKeluarga,
    nominalDefault: nominalDefault,
    statusHunian: statusHunian,
    sudahDitarik: sudahDitarik ?? this.sudahDitarik,
    adaKonflik: adaKonflik ?? this.adaKonflik,
    pencatatan: pencatatan ?? this.pencatatan,
  );

  bool cocok(String cari) {
    final c = cari.trim().toLowerCase();
    if (c.isEmpty) return true;
    return [
      kodeRumah,
      alamat,
      namaKepalaKeluarga,
      pencatatan?.petugas.nama,
    ].whereType<String>().any((s) => s.toLowerCase().contains(c));
  }
}

class SetoranRegu {
  const SetoranRegu({
    required this.id,
    required this.jumlahTugas,
    required this.totalTercatat,
    required this.uangDiterimaAdmin,
    required this.selisih,
    this.kasNomor,
    this.createdAt,
  });

  factory SetoranRegu.dariJson(Map<String, dynamic> j) => SetoranRegu(
    id: j['id'] as String? ?? '',
    jumlahTugas: _int(j['jumlah_tugas']),
    totalTercatat: _int(j['total_tercatat']),
    uangDiterimaAdmin: _int(j['uang_diterima_admin']),
    selisih: _int(j['selisih']),
    kasNomor: j['kas_nomor'] as String?,
    createdAt: parseWaktu(j['created_at']),
  );

  final String id;
  final int jumlahTugas;
  final int totalTercatat;
  final int uangDiterimaAdmin;
  final int selisih;
  final String? kasNomor;
  final DateTime? createdAt;
}

class SerahanReguInfo {
  const SerahanReguInfo({
    required this.id,
    required this.petugas,
    required this.jumlahTugas,
    required this.totalTercatat,
    required this.adaFoto,
    this.dibuatAt,
  });

  factory SerahanReguInfo.dariJson(Map<String, dynamic> j) => SerahanReguInfo(
    id: j['id'] as String? ?? '',
    petugas: PetugasRegu.dariJson(_peta(j['diserahkan_oleh'])),
    jumlahTugas: _int(j['jumlah_tugas']),
    totalTercatat: _int(j['total_tercatat']),
    adaFoto: j['ada_foto'] == true,
    dibuatAt: parseWaktu(j['dibuat_at']),
  );

  final String id;
  final PetugasRegu petugas;
  final int jumlahTugas;
  final int totalTercatat;
  final bool adaFoto;
  final DateTime? dibuatAt;
}

class RingkasanAngkaRegu {
  const RingkasanAngkaRegu({
    required this.jumlahRumah,
    required this.sudahDitarik,
    required this.belumDitarik,
    required this.totalTagihan,
    required this.totalDiterima,
    required this.perStatus,
    required this.jumlahKonflik,
    required this.anggotaTotal,
    required this.anggotaSudahAbsen,
    required this.anggotaSudahSerah,
    required this.anggotaDiverifikasi,
    this.selesai = false,
    this.bisaSerahkan = false,
  });

  factory RingkasanAngkaRegu.dariJson(Map<String, dynamic> j) => RingkasanAngkaRegu(
    jumlahRumah: _int(j['jumlah_rumah']),
    sudahDitarik: _int(j['sudah_ditarik']),
    belumDitarik: _int(j['belum_ditarik']),
    totalTagihan: _int(j['total_tagihan']),
    totalDiterima: _int(j['total_diterima']),
    perStatus: {for (final e in _peta(j['per_status']).entries) e.key: _int(e.value)},
    jumlahKonflik: _int(j['jumlah_konflik']),
    anggotaTotal: _int(j['anggota_total']),
    anggotaSudahAbsen: _int(j['anggota_sudah_absen']),
    anggotaSudahSerah: _int(j['anggota_sudah_serah']),
    anggotaDiverifikasi: _int(j['anggota_diverifikasi']),
    selesai: j['selesai'] == true,
    bisaSerahkan: j['bisa_serahkan'] == true,
  );

  final int jumlahRumah;
  final int sudahDitarik;
  final int belumDitarik;
  final int totalTagihan;
  final int totalDiterima;
  final Map<String, int> perStatus;
  final int jumlahKonflik;
  final int anggotaTotal;
  final int anggotaSudahAbsen;
  final int anggotaSudahSerah;
  final int anggotaDiverifikasi;

  /// Desain 2026-12-08: semua rumah tercatat (dibayar/KOSONG) & tanpa konflik.
  final bool selesai;

  /// Tombol Serahkan Regu boleh ditekan (selesai + masih ada tugas yang belum diserahkan).
  final bool bisaSerahkan;

  RingkasanAngkaRegu salin({
    int? jumlahRumah,
    int? sudahDitarik,
    int? belumDitarik,
    int? totalTagihan,
    int? totalDiterima,
    int? jumlahKonflik,
    bool? selesai,
    bool? bisaSerahkan,
  }) => RingkasanAngkaRegu(
    jumlahRumah: jumlahRumah ?? this.jumlahRumah,
    sudahDitarik: sudahDitarik ?? this.sudahDitarik,
    belumDitarik: belumDitarik ?? this.belumDitarik,
    totalTagihan: totalTagihan ?? this.totalTagihan,
    totalDiterima: totalDiterima ?? this.totalDiterima,
    perStatus: perStatus,
    jumlahKonflik: jumlahKonflik ?? this.jumlahKonflik,
    anggotaTotal: anggotaTotal,
    anggotaSudahAbsen: anggotaSudahAbsen,
    anggotaSudahSerah: anggotaSudahSerah,
    anggotaDiverifikasi: anggotaDiverifikasi,
    selesai: selesai ?? this.selesai,
    bisaSerahkan: bisaSerahkan ?? this.bisaSerahkan,
  );
}

class RingkasanRegu {
  const RingkasanRegu({
    required this.nama,
    required this.tanggalTugas,
    required this.status,
    required this.ringkasan,
    required this.anggota,
    required this.rumah,
    required this.setoran,
    this.serahan,
    this.zonaNama,
    this.periodeKode,
    this.waktuServer,
    this.tugasSayaId,
  });

  factory RingkasanRegu.dariJson(Map<String, dynamic> j) {
    final regu = _peta(j['regu']);
    return RingkasanRegu(
      nama: regu['nama'] as String? ?? 'Regu',
      tanggalTugas: regu['tanggal_tugas'] as String? ?? '',
      status: regu['status'] as String? ?? StatusRegu.berlangsung,
      zonaNama: _peta(regu['zona'])['nama'] as String?,
      periodeKode: _peta(regu['periode'])['kode'] as String?,
      ringkasan: RingkasanAngkaRegu.dariJson(_peta(j['ringkasan'])),
      anggota: [for (final a in _daftar(j['anggota'])) AnggotaRegu.dariJson(a)],
      rumah: [for (final r in _daftar(j['rumah'])) RumahRegu.dariJson(r)],
      setoran: [for (final s in _daftar(j['setoran'])) SetoranRegu.dariJson(s)],
      serahan: j['serahan'] is Map ? SerahanReguInfo.dariJson(_peta(j['serahan'])) : null,
      waktuServer: parseWaktu(j['waktu_server']),
      tugasSayaId: j['tugas_saya_id'] as String?,
    );
  }

  final String nama;
  final String tanggalTugas;
  final String status;
  final String? zonaNama;
  final String? periodeKode;
  final RingkasanAngkaRegu ringkasan;
  final List<AnggotaRegu> anggota;
  final List<RumahRegu> rumah;
  final List<SetoranRegu> setoran;

  /// Catatan penyerahan bersama regu (desain 2026-12-08); null bila belum diserahkan bersama.
  final SerahanReguInfo? serahan;
  final DateTime? waktuServer;
  final String? tugasSayaId;

  AnggotaRegu? get anggotaSaya => anggota.where((a) => a.tugasId == tugasSayaId).firstOrNull;

  /// Anggota terurut untuk rekap gabungan: blok milik sendiri ("Anda") selalu paling atas,
  /// sisanya mengikuti urutan server (kode petugas).
  List<AnggotaRegu> get anggotaTerurut {
    final saya = anggotaSaya;
    if (saya == null) return anggota;
    return [saya, ...anggota.where((a) => a.tugasId != tugasSayaId)];
  }

  /// Rumah yang pencatatannya dilakukan petugas tertentu (dasar blok per petugas di rekap).
  List<RumahRegu> rumahOleh(String petugasId) => [
    for (final r in rumah)
      if (r.pencatatan?.petugas.id == petugasId) r,
  ];

  /// Rumah wilayah regu yang belum tercatat siapa pun.
  List<RumahRegu> get rumahBelumDitarik => [
    for (final r in rumah)
      if (!r.sudahDitarik) r,
  ];

  RingkasanRegu salin({RingkasanAngkaRegu? ringkasan, List<AnggotaRegu>? anggota, List<RumahRegu>? rumah}) =>
      RingkasanRegu(
        nama: nama,
        tanggalTugas: tanggalTugas,
        status: status,
        zonaNama: zonaNama,
        periodeKode: periodeKode,
        ringkasan: ringkasan ?? this.ringkasan,
        anggota: anggota ?? this.anggota,
        rumah: rumah ?? this.rumah,
        setoran: setoran,
        serahan: serahan,
        waktuServer: waktuServer,
        tugasSayaId: tugasSayaId,
      );

  /// Menggabungkan data server dengan pencatatan lokal milik sendiri untuk tugas ini
  /// (termasuk yang belum terkirim) agar **total sendiri selalu akurat** walau server/cache
  /// tertinggal. Pencatatan lokal dianggap paling baru untuk milik sendiri; data anggota lain
  /// tetap dari server.
  ///
  /// [rumahLokal] dipakai untuk rumah yang dicatat sendiri tetapi belum ada di daftar regu
  /// (mis. rumah di luar zona, A-110).
  RingkasanRegu gabungLokal(List<PencatatanLokalData> milikSaya, {Map<String, RumahLokalData> rumahLokal = const {}}) {
    final saya = anggotaSaya;
    if (saya == null) return this;

    final berlaku = milikSaya.where((p) => p.milikSaya && p.tugasId == tugasSayaId && pencatatanBerlaku(p)).toList();
    final aktif = berlaku.where((p) => p.statusData == StatusData.aktif).toList();
    final idSaya = {for (final p in berlaku) p.id};
    final idLokal = {for (final p in milikSaya) p.id};
    final aktifPerRumah = {for (final p in aktif) p.rumahId: p};

    final baris = <RumahRegu>[];
    final sudahAda = <String>{};
    for (final r in rumah) {
      sudahAda.add(r.rumahId);
      final lokal = aktifPerRumah[r.rumahId];
      final pServer = r.pencatatan;
      final milikSayaDiServer =
          pServer != null && (idSaya.contains(pServer.id) || pServer.petugas.id == saya.petugas.id);
      if (lokal == null) {
        if (pServer != null && milikSayaDiServer && idLokal.contains(pServer.id)) {
          // Di HP pencatatan ini sudah tidak aktif (mis. dibatalkan/konflik) — server menyusul.
          baris.add(
            RumahRegu(
              rumahId: r.rumahId,
              kodeRumah: r.kodeRumah,
              alamat: r.alamat,
              namaKepalaKeluarga: r.namaKepalaKeluarga,
              nominalDefault: r.nominalDefault,
              statusHunian: r.statusHunian,
              sudahDitarik: false,
              adaKonflik: r.adaKonflik,
            ),
          );
        } else {
          // Tidak ada pencatatan aktif sendiri untuk rumah ini → data server apa adanya.
          baris.add(r);
        }
        continue;
      }
      final dimilikiLain = pServer != null && !milikSayaDiServer;
      baris.add(
        r.salin(
          sudahDitarik: true,
          // Rumah sudah ditarik anggota lain tetapi juga dicatat sendiri → konflik (A-24).
          adaKonflik: r.adaKonflik || dimilikiLain,
          pencatatan: dimilikiLain ? pServer : _dariLokal(lokal, saya.petugas),
        ),
      );
    }
    for (final p in aktif.where((p) => !sudahAda.contains(p.rumahId))) {
      final rl = rumahLokal[p.rumahId];
      baris.add(
        RumahRegu(
          rumahId: p.rumahId,
          kodeRumah: rl?.kodeRumah ?? '-',
          alamat: rl?.alamat,
          namaKepalaKeluarga: rl?.namaKepalaKeluarga,
          nominalDefault: rl?.nominalDefault ?? p.nominalTagihan ?? 0,
          statusHunian: rl?.statusHunian ?? '',
          sudahDitarik: true,
          adaKonflik: false,
          pencatatan: _dariLokal(p, saya.petugas),
        ),
      );
    }
    baris.sort((a, b) => a.kodeRumah.compareTo(b.kodeRumah));

    // Pencatatan sendiri yang ada di server tetapi tidak dikenal HP sama sekali (jarang; mis.
    // pull belum berjalan) tetap dihitung dari data server.
    final serverSaja = rumah
        .map((r) => r.pencatatan)
        .whereType<PencatatanRegu>()
        .where((p) => p.petugas.id == saya.petugas.id && !idLokal.contains(p.id))
        .toList();
    final tagihanSayaServer = rumah
        .map((r) => r.pencatatan)
        .whereType<PencatatanRegu>()
        .where((p) => p.petugas.id == saya.petugas.id)
        .fold<int>(0, (a, p) => a + p.nominalTagihan);

    final totalSaya =
        aktif.fold<int>(0, (a, p) => a + (p.nominalDiterima ?? 0)) +
        serverSaja.fold<int>(0, (a, p) => a + p.nominalDiterima);
    final tagihanSaya =
        aktif.fold<int>(0, (a, p) => a + (p.nominalTagihan ?? 0)) +
        serverSaja.fold<int>(0, (a, p) => a + p.nominalTagihan);
    final jumlahSaya = aktif.length + serverSaja.length;
    final konflikSaya = idLokal.isEmpty
        ? saya.jumlahKonflik
        : berlaku.where((p) => p.statusData == StatusData.konflik).length;
    final tertunda = milikSaya.any((p) => p.tugasId == tugasSayaId && p.statusSync == StatusSync.tertunda);
    final sudah = baris.where((r) => r.sudahDitarik).length;

    final anggotaBaru = [
      for (final a in anggota)
        a.tugasId == tugasSayaId
            ? a.salin(
                jumlahRumah: jumlahSaya,
                totalDiterima: totalSaya,
                jumlahKonflik: konflikSaya,
                adaTertunda: tertunda,
              )
            : a,
    ];
    final konflikGabungan = ringkasan.jumlahKonflik - saya.jumlahKonflik + konflikSaya;
    // Status selesai dihitung ulang dari data gabungan (lokal + server) agar tombol
    // Serahkan Regu mengikuti keadaan terakhir di HP petugas.
    final selesaiGabungan = baris.isNotEmpty && (baris.length - sudah) == 0 && konflikGabungan == 0;
    final bisaSerahkanGabungan =
        selesaiGabungan &&
        anggotaBaru.any((a) => a.statusTugas == StatusTugas.berlangsung || a.statusTugas == StatusTugas.ditolak);

    return salin(
      anggota: anggotaBaru,
      rumah: baris,
      ringkasan: ringkasan.salin(
        jumlahRumah: baris.length,
        sudahDitarik: sudah,
        belumDitarik: baris.length - sudah,
        totalDiterima: ringkasan.totalDiterima - saya.totalDiterima + totalSaya,
        totalTagihan: ringkasan.totalTagihan - tagihanSayaServer + tagihanSaya,
        jumlahKonflik: konflikGabungan,
        selesai: selesaiGabungan,
        bisaSerahkan: bisaSerahkanGabungan,
      ),
    );
  }

  static PencatatanRegu _dariLokal(PencatatanLokalData p, PetugasRegu saya) => PencatatanRegu(
    id: p.id,
    status: p.status ?? '',
    nominalTagihan: p.nominalTagihan ?? 0,
    nominalDiterima: p.nominalDiterima ?? 0,
    metodeInput: p.metodeInput ?? '',
    dicatatAt: p.dicatatAtPerangkat,
    petugas: saya,
    tertunda: p.statusSync == StatusSync.tertunda,
  );
}

/// Filter daftar rumah di layar regu.
enum FilterRumahRegu {
  semua('Semua'),
  belum('Belum ditarik'),
  sudah('Sudah ditarik');

  const FilterRumahRegu(this.label);
  final String label;
}

/// Menyaring rumah regu menurut [filter] dan teks [cari] (kode, alamat, nama KK, pencatat).
List<RumahRegu> saringRumahRegu(List<RumahRegu> rumah, FilterRumahRegu filter, [String cari = '']) => [
  for (final r in rumah)
    if ((switch (filter) {
          FilterRumahRegu.semua => true,
          FilterRumahRegu.belum => !r.sudahDitarik,
          FilterRumahRegu.sudah => r.sudahDitarik,
        }) &&
        r.cocok(cari))
      r,
];
