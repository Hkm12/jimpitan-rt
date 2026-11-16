/// Perhitungan selisih waktu HP terhadap server (K-30, A-41, docs/05 §6.1).
library;

/// Offset = waktu server − waktu HP (ms).
///
/// Server mengisi `epoch_ms` pada saat request mulai diproses. Karena waktu tempuh request
/// tidak diketahui, perkiraan terbaik waktu HP pada saat itu adalah titik tengah antara
/// waktu kirim ([kirimMs]) dan waktu terima respons ([terimaMs]).
int hitungOffsetServerMs({required int epochMsServer, required int kirimMs, required int terimaMs}) {
  final tengah = kirimMs + ((terimaMs - kirimMs) / 2).round();
  return epochMsServer - tengah;
}

/// Estimasi waktu server dari waktu HP dan offset terakhir (null → dianggap 0).
DateTime estimasiWaktuServer(DateTime waktuPerangkat, int? offsetServerMs) =>
    waktuPerangkat.toUtc().add(Duration(milliseconds: offsetServerMs ?? 0));

/// Sama seperti perhitungan server untuk absensi offline:
/// `waktu_perangkat + offset`, dibatasi tidak melebihi waktu server saat diterima.
DateTime waktuAbsensiOffline({
  required DateTime waktuPerangkat,
  required int? offsetServerMs,
  required DateTime waktuServerSaatDiterima,
}) {
  final estimasi = estimasiWaktuServer(waktuPerangkat, offsetServerMs);
  return estimasi.isAfter(waktuServerSaatDiterima) ? waktuServerSaatDiterima.toUtc() : estimasi;
}
