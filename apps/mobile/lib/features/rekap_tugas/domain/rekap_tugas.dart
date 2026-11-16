import '../../../core/database/app_database.dart';
import '../../../core/sync/status_sync.dart';
import '../../pencatatan/data/pencatatan_repository.dart';
import '../../pencatatan/domain/aturan_pencatatan.dart';

/// Rekap tugas — paritas dengan `App\Modules\Jadwal\Support\RekapTugas::hitung` di backend,
/// dihitung dari data lokal (termasuk pencatatan yang masih tertunda).
class RekapTugas {
  const RekapTugas({
    required this.jumlahRumah,
    required this.perStatus,
    required this.totalTagihan,
    required this.totalDiterima,
    required this.jumlahInputManual,
    required this.jumlahKonflik,
    required this.jumlahTertunda,
    required this.jumlahDitolak,
    required this.jumlahUntukServer,
  });

  factory RekapTugas.hitung(List<PencatatanLokalData> semua) {
    final berlaku = semua.where((p) => p.milikSaya && pencatatanBerlaku(p)).toList();
    final aktif = berlaku.where((p) => p.statusData == StatusData.aktif).toList();
    return RekapTugas(
      jumlahRumah: aktif.length,
      perStatus: {for (final s in StatusPencatatan.values) s: aktif.where((p) => p.status == s.nilai).length},
      totalTagihan: aktif.fold(0, (a, p) => a + (p.nominalTagihan ?? 0)),
      totalDiterima: aktif.fold(0, (a, p) => a + (p.nominalDiterima ?? 0)),
      jumlahInputManual: aktif.where((p) => p.metodeInput == MetodeInput.manual.nilai).length,
      jumlahKonflik: berlaku.where((p) => p.statusData == StatusData.konflik).length,
      jumlahTertunda: semua.where((p) => p.milikSaya && p.statusSync == StatusSync.tertunda).length,
      jumlahDitolak: semua.where((p) => p.milikSaya && p.statusSync == StatusSync.ditolak).length,
      // A-90: jumlah pencatatan aktif + konflik yang ada di server (dikirim saat serahkan).
      jumlahUntukServer: semua
          .where(
            (p) =>
                p.milikSaya &&
                p.pernahTerkirim &&
                (p.statusData == StatusData.aktif || p.statusData == StatusData.konflik),
          )
          .length,
    );
  }

  final int jumlahRumah;
  final Map<StatusPencatatan, int> perStatus;
  final int totalTagihan;
  final int totalDiterima;
  final int jumlahInputManual;
  final int jumlahKonflik;
  final int jumlahTertunda;
  final int jumlahDitolak;
  final int jumlahUntukServer;
}

/// Rekap resmi dari server (`GET /tugas/{id}/rekap`).
class RekapServer {
  const RekapServer({required this.jumlahRumah, required this.totalDiterima, required this.jumlahKonflik});

  factory RekapServer.dariJson(Map<String, dynamic> j) => RekapServer(
    jumlahRumah: (j['jumlah_rumah'] as num?)?.toInt() ?? 0,
    totalDiterima: (j['total_diterima'] as num?)?.toInt() ?? 0,
    jumlahKonflik: (j['jumlah_konflik'] as num?)?.toInt() ?? 0,
  );

  final int jumlahRumah;
  final int totalDiterima;
  final int jumlahKonflik;
}

/// Catatan wajib bila uang diserahkan ≠ total tercatat (A-90).
bool catatanSerahWajib({required int uangDiserahkan, required int totalTercatat}) => uangDiserahkan != totalTercatat;
