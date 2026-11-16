import 'package:flutter/material.dart';

/// Tema Material 3 kontras tinggi dengan tombol besar — dipakai petugas di malam hari (NF-06).
abstract final class TemaAplikasi {
  static const Color _benih = Color(0xFF00897B);

  static ThemeData gelap() => _bangun(Brightness.dark);
  static ThemeData terang() => _bangun(Brightness.light);

  static ThemeData _bangun(Brightness kecerahan) {
    final skema = ColorScheme.fromSeed(seedColor: _benih, brightness: kecerahan, contrastLevel: 1.0);
    final dasar = ThemeData(colorScheme: skema, useMaterial3: true, visualDensity: VisualDensity.standard);
    const bentuk = RoundedRectangleBorder(borderRadius: BorderRadius.all(Radius.circular(14)));
    const teksTombol = TextStyle(fontSize: 18, fontWeight: FontWeight.w700);
    return dasar.copyWith(
      filledButtonTheme: FilledButtonThemeData(
        style: FilledButton.styleFrom(minimumSize: const Size(64, 56), textStyle: teksTombol, shape: bentuk),
      ),
      outlinedButtonTheme: OutlinedButtonThemeData(
        style: OutlinedButton.styleFrom(
          minimumSize: const Size(64, 56),
          textStyle: teksTombol,
          shape: bentuk,
          side: BorderSide(color: skema.outline, width: 1.5),
        ),
      ),
      textButtonTheme: TextButtonThemeData(
        style: TextButton.styleFrom(minimumSize: const Size(48, 48), textStyle: teksTombol),
      ),
      inputDecorationTheme: const InputDecorationTheme(
        border: OutlineInputBorder(borderRadius: BorderRadius.all(Radius.circular(12))),
        contentPadding: EdgeInsets.symmetric(horizontal: 16, vertical: 18),
      ),
      cardTheme: const CardThemeData(margin: EdgeInsets.zero, shape: bentuk),
      listTileTheme: const ListTileThemeData(minVerticalPadding: 12),
    );
  }
}
