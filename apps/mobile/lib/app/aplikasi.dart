import 'package:flutter/material.dart';
import 'package:flutter_localizations/flutter_localizations.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';

import '../core/ui/tema.dart';
import '../features/auth/domain/sesi.dart';
import '../features/auth/presentation/providers/sesi_provider.dart';
import '../features/auth/presentation/screens/ganti_password_screen.dart';
import '../features/auth/presentation/screens/login_screen.dart';
import '../features/dashboard/presentation/screens/halaman_utama.dart';
import '../features/notifikasi/presentation/widgets/pemicu_notifikasi.dart';
import '../features/sinkronisasi/presentation/widgets/pemicu_sinkron.dart';

final GlobalKey<NavigatorState> kunciNavigator = GlobalKey<NavigatorState>();

class AplikasiPetugas extends StatelessWidget {
  const AplikasiPetugas({super.key});

  @override
  Widget build(BuildContext context) {
    return MaterialApp(
      title: 'Jimpitan Petugas',
      navigatorKey: kunciNavigator,
      debugShowCheckedModeBanner: false,
      theme: TemaAplikasi.terang(),
      darkTheme: TemaAplikasi.gelap(),
      themeMode: ThemeMode.dark,
      locale: const Locale('id', 'ID'),
      supportedLocales: const [Locale('id', 'ID')],
      localizationsDelegates: GlobalMaterialLocalizations.delegates,
      home: const GerbangSesi(),
    );
  }
}

/// Menentukan halaman berdasarkan status sesi. Saat sesi berakhir, semua halaman di atas
/// ditutup dan petugas diarahkan ke login (data/outbox tetap tersimpan).
class GerbangSesi extends ConsumerWidget {
  const GerbangSesi({super.key});

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    ref.listen(sesiProvider, (lama, baru) {
      if (lama.runtimeType != baru.runtimeType) {
        kunciNavigator.currentState?.popUntil((r) => r.isFirst);
      }
    });
    return switch (ref.watch(sesiProvider)) {
      SesiMemuat() => const Scaffold(body: Center(child: CircularProgressIndicator())),
      SesiBelumLogin(:final pesan, :final usernameTerakhir) => LoginScreen(
        key: ValueKey(pesan),
        pesan: pesan,
        usernameTerakhir: usernameTerakhir,
      ),
      SesiWajibGantiPassword() => const GantiPasswordScreen(wajib: true),
      SesiAktif() => PemicuNotifikasi(
        kunciNavigator: kunciNavigator,
        child: const PemicuSinkronOtomatis(child: HalamanUtama()),
      ),
    };
  }
}
