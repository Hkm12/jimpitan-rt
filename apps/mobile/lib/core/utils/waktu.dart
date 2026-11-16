/// Utilitas waktu. Zona bisnis adalah Asia/Jakarta (WIB, UTC+7, tanpa DST) — A-01.
library;

/// Sumber waktu yang dapat diganti saat pengujian.
abstract interface class Jam {
  DateTime sekarang();
}

class JamSistem implements Jam {
  const JamSistem();

  @override
  DateTime sekarang() => DateTime.now();
}

const Duration selisihWib = Duration(hours: 7);

/// Mengubah waktu apa pun menjadi "jam dinding" WIB (objek UTC yang digeser +7 jam).
/// Hanya untuk tampilan/perhitungan tanggal — jangan dikirim ke server.
DateTime keWib(DateTime waktu) => waktu.toUtc().add(selisihWib);

/// Tanggal WIB berformat `YYYY-MM-DD`.
String tanggalWib(DateTime waktu) {
  final w = keWib(waktu);
  return '${w.year.toString().padLeft(4, '0')}-${_dua(w.month)}-${_dua(w.day)}';
}

/// Menggeser tanggal `YYYY-MM-DD` sebanyak [hari].
String geserTanggal(String tanggal, int hari) {
  final d = DateTime.parse('${tanggal}T00:00:00Z').add(Duration(days: hari));
  return '${d.year.toString().padLeft(4, '0')}-${_dua(d.month)}-${_dua(d.day)}';
}

/// ISO 8601 dengan offset WIB, mis. `2026-11-16T20:41:12+07:00` (format yang diterima server).
String isoWib(DateTime waktu) {
  final w = keWib(waktu);
  return '${w.year.toString().padLeft(4, '0')}-${_dua(w.month)}-${_dua(w.day)}'
      'T${_dua(w.hour)}:${_dua(w.minute)}:${_dua(w.second)}+07:00';
}

/// Parse waktu ISO dari server (boleh null). Hasil dalam UTC.
DateTime? parseWaktu(Object? nilai) {
  if (nilai is! String || nilai.isEmpty) return null;
  return DateTime.tryParse(nilai)?.toUtc();
}

String _dua(int n) => n.toString().padLeft(2, '0');
