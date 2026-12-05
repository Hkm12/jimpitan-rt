import '../../../core/database/app_database.dart';
import '../../../core/utils/format.dart';

/// Status lunas bulanan satu rumah untuk bulan berjalan, sebagaimana dihitung server
/// (PosisiBulanan) dan diterima lewat pull `lunas_bulanan`. Ditampilkan petugas di lapangan
/// secara offline: banner di form pencatatan dan penanda di daftar rumah.
class StatusLunasRumah {
  const StatusLunasRumah({
    required this.rumahId,
    required this.bulan,
    required this.target,
    required this.saldoAwal,
    required this.terbayarBulanIni,
    required this.total,
    required this.lunas,
    required this.terverifikasi,
    required this.saldoBulanDepan,
  });

  factory StatusLunasRumah.dariBaris(LunasBulananLokalData b) => StatusLunasRumah(
    rumahId: b.rumahId,
    bulan: b.bulan,
    target: b.target,
    saldoAwal: b.saldoAwal,
    terbayarBulanIni: b.terbayarBulanIni,
    total: b.total,
    lunas: b.lunas,
    terverifikasi: b.terverifikasi,
    saldoBulanDepan: b.saldoBulanDepan,
  );

  final String rumahId;

  /// Kunci bulan posisi ini, format `YYYY-MM` (bulan berjalan WIB dari server).
  final String bulan;

  /// Target flat bulanan (pengaturan `jimpitan.target_bulanan`).
  final int target;

  /// Kredit dari kelebihan bulan sebelumnya yang ikut menutup bulan ini.
  final int saldoAwal;

  /// Total diterima pada pencatatan bulan ini saja.
  final int terbayarBulanIni;

  /// saldoAwal + terbayarBulanIni.
  final int total;

  /// Mencapai target (total >= target).
  final bool lunas;

  /// Sudah disahkan Admin (verifikasi lunas bulanan).
  final bool terverifikasi;

  /// Kelebihan di atas target yang menjadi kredit bulan berikutnya.
  final int saldoBulanDepan;

  /// `November 2026`.
  String get namaBulan => Format.namaBulan(bulan);

  /// `Desember 2026`.
  String get namaBulanDepan => Format.namaBulan(Format.bulanBerikutnya(bulan));

  /// Pecahan progres 0..1 untuk progress bar (target 0 dianggap penuh).
  double get pecahanProgres => target <= 0 ? 1 : (total / target).clamp(0.0, 1.0).toDouble();

  /// `Rp 6.000 / Rp 8.000`.
  String get teksProgres => '${Format.rupiah(total)} / ${Format.rupiah(target)}';
}

/// Keputusan alur form pencatatan terkait status lunas (fungsi murni agar mudah diuji).
abstract final class AturanLunas {
  /// Pencatatan BARU bernominal positif pada rumah yang sudah lunas adalah pembayaran
  /// bulan depan: wajib dikonfirmasi petugas lebih dulu (keputusan Ilham).
  static bool perluKonfirmasiBulanDepan(StatusLunasRumah? status, int nominalDiterima) =>
      status?.lunas == true && nominalDiterima > 0;

  /// Label tombol simpan form: berubah menjadi "Catat untuk Bulan Depan" persis pada
  /// kondisi yang memicu dialog konfirmasi, agar petugas tidak terkejut.
  static String labelTombolSimpan(StatusLunasRumah? status, {required bool ubah, required int nominalDiterima}) {
    if (!ubah && perluKonfirmasiBulanDepan(status, nominalDiterima)) return 'Catat untuk Bulan Depan';
    return 'Simpan';
  }

  /// Isi dialog konfirmasi pencatatan pasca-lunas.
  static String isiKonfirmasiBulanDepan(StatusLunasRumah status, int nominalDiterima) =>
      'Rumah ini SUDAH LUNAS ${status.namaBulan}. '
      'Catat ${Format.rupiah(nominalDiterima)} sebagai pembayaran ${status.namaBulanDepan}?';
}
