/// Aturan status vs nominal (A-21, A-22) dan catatan wajib (A-23).
///
/// Paritas PERSIS dengan `App\Modules\Jimpitan\Support\AturanPencatatan` di backend
/// (pesan galat juga sama) — server tetap menjadi penentu akhir.
library;

/// K-13
enum StatusPencatatan {
  terkumpul('terkumpul', 'Terkumpul'),
  sebagian('sebagian', 'Sebagian'),
  belumBayar('belum_bayar', 'Belum bayar'),
  tidakAdaPenghuni('tidak_ada_penghuni', 'Tidak ada penghuni');

  const StatusPencatatan(this.nilai, this.label);

  /// Nilai di API/database.
  final String nilai;
  final String label;

  /// Status yang wajib bernominal 0.
  bool get wajibNol => this == belumBayar || this == tidakAdaPenghuni;

  static StatusPencatatan dariNilai(String nilai) => values.firstWhere((s) => s.nilai == nilai);

  static StatusPencatatan? cobaDariNilai(String? nilai) {
    for (final s in values) {
      if (s.nilai == nilai) return s;
    }
    return null;
  }
}

enum MetodeInput {
  scanQr('scan_qr', 'Scan QR'),
  manual('manual', 'Input manual');

  const MetodeInput(this.nilai, this.label);

  final String nilai;
  final String label;

  static MetodeInput dariNilai(String nilai) => values.firstWhere((m) => m.nilai == nilai);
}

abstract final class AturanPencatatan {
  /// Galat per field; kosong = valid. Sama dengan `AturanPencatatan::periksa`.
  static Map<String, List<String>> periksa({
    required StatusPencatatan status,
    required int tagihan,
    required int diterima,
    required MetodeInput metode,
    String? catatan,
  }) {
    final galat = <String, List<String>>{};

    final statusCocok = switch (status) {
      StatusPencatatan.terkumpul => diterima >= tagihan,
      StatusPencatatan.sebagian => diterima > 0 && diterima < tagihan,
      StatusPencatatan.belumBayar || StatusPencatatan.tidakAdaPenghuni => diterima == 0,
    };
    if (!statusCocok) {
      galat['status'] = [
        switch (status) {
          StatusPencatatan.terkumpul => 'Status terkumpul hanya jika nominal diterima minimal sebesar tagihan.',
          StatusPencatatan.sebagian =>
            'Status sebagian hanya jika nominal diterima lebih dari 0 dan kurang dari tagihan.',
          _ => 'Status belum bayar / tidak ada penghuni harus bernominal 0.',
        },
      ];
    }

    final catatanKosong = (catatan ?? '').trim().isEmpty;
    final wajibCatatan = metode == MetodeInput.manual || (diterima != tagihan && !status.wajibNol);
    if (wajibCatatan && catatanKosong) {
      galat['catatan'] = [
        metode == MetodeInput.manual
            ? 'Catatan wajib diisi untuk pencatatan tanpa scan QR.'
            : 'Catatan wajib diisi karena nominal diterima berbeda dari tagihan.',
      ];
    }

    return galat;
  }

  /// Apakah catatan wajib untuk kombinasi ini (untuk label form).
  static bool catatanWajib({
    required StatusPencatatan status,
    required int tagihan,
    required int diterima,
    required MetodeInput metode,
  }) => metode == MetodeInput.manual || (diterima != tagihan && !status.wajibNol);

  /// Status yang disarankan dari nominal (petugas memilih untuk nilai 0).
  /// Sama dengan `AturanPencatatan::sarankanStatus`.
  static StatusPencatatan sarankanStatus(int tagihan, int diterima) {
    if ((diterima >= tagihan && diterima > 0) || tagihan == 0) return StatusPencatatan.terkumpul;
    if (diterima > 0) return StatusPencatatan.sebagian;
    return StatusPencatatan.belumBayar;
  }

  /// Status yang boleh dipilih untuk nominal tertentu (A-21).
  static List<StatusPencatatan> pilihanStatus(int tagihan, int diterima) {
    if (diterima == 0) {
      return [
        if (tagihan == 0) StatusPencatatan.terkumpul,
        StatusPencatatan.belumBayar,
        StatusPencatatan.tidakAdaPenghuni,
      ];
    }
    return [sarankanStatus(tagihan, diterima)];
  }
}
