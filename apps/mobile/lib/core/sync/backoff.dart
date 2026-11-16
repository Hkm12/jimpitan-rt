import 'dart:math';

/// Exponential backoff untuk item outbox yang gagal (galat jaringan atau hasil `tunda`).
///
/// Percobaan ke-1 → 30 dtk, ke-2 → 1 mnt, ke-3 → 2 mnt, … maksimal 30 menit.
Duration jedaBackoff(
  int percobaan, {
  Duration dasar = const Duration(seconds: 30),
  Duration maksimum = const Duration(minutes: 30),
}) {
  if (percobaan <= 0) return Duration.zero;
  final faktor = pow(2, min(percobaan - 1, 20)).toInt();
  final jeda = dasar * faktor;
  return jeda > maksimum ? maksimum : jeda;
}
