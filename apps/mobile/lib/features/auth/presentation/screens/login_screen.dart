import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';

import '../../../../core/config/konfigurasi.dart';
import '../../../../core/network/galat_api.dart';
import '../../../../core/ui/komponen.dart';
import '../../data/auth_repository.dart';
import '../providers/sesi_provider.dart';

/// AP-01: login petugas.
class LoginScreen extends ConsumerStatefulWidget {
  const LoginScreen({super.key, this.pesan, this.usernameTerakhir});

  final String? pesan;
  final String? usernameTerakhir;

  @override
  ConsumerState<LoginScreen> createState() => _LoginScreenState();
}

class _LoginScreenState extends ConsumerState<LoginScreen> {
  late final _username = TextEditingController(text: widget.usernameTerakhir ?? '');
  final _password = TextEditingController();
  final _form = GlobalKey<FormState>();
  bool _proses = false;
  bool _sembunyikan = true;
  String? _galat;

  @override
  void dispose() {
    _username.dispose();
    _password.dispose();
    super.dispose();
  }

  Future<void> _masuk({bool paksa = false}) async {
    if (!_form.currentState!.validate()) return;
    setState(() {
      _proses = true;
      _galat = null;
    });
    try {
      await ref.read(sesiProvider.notifier).login(username: _username.text, password: _password.text, paksa: paksa);
    } on GalatServer catch (g) {
      if (!mounted) return;
      if (g.kode == 'PERANGKAT_LAIN_AKTIF' && !paksa) {
        final perangkat = (g.detail?['perangkat'] as List?)
            ?.whereType<Map<dynamic, dynamic>>()
            .map((p) => p['nama_perangkat'] ?? 'perangkat lain')
            .join(', ');
        final lanjut = await konfirmasi(
          context,
          judul: 'Akun aktif di HP lain',
          isi:
              '${g.pesan}\n\n${perangkat == null || perangkat.isEmpty ? '' : 'Perangkat: $perangkat\n\n'}'
              'Jika dilanjutkan, HP lama akan keluar otomatis.',
          ya: 'Lanjutkan login',
        );
        if (lanjut) return _masuk(paksa: true);
        setState(() => _galat = 'Login dibatalkan.');
      } else if (g.kode == 'VERSI_APLIKASI_USANG') {
        setState(
          () =>
              _galat = '${g.pesan}\nMinta file APK terbaru (versi ${g.detail?['versi_minimum'] ?? ''}) ke pengurus RT.',
        );
      } else {
        setState(() => _galat = g.galatField('username') ?? g.galatField('password') ?? g.pesan);
      }
    } on GalatJaringan catch (g) {
      if (mounted) setState(() => _galat = '${g.pesan}\nLogin memerlukan koneksi internet.');
    } on GalatOutboxPenggunaLain catch (g) {
      if (mounted) setState(() => _galat = g.pesan);
    } finally {
      if (mounted) setState(() => _proses = false);
    }
  }

  @override
  Widget build(BuildContext context) {
    final teks = Theme.of(context).textTheme;
    return Scaffold(
      body: SafeArea(
        child: Center(
          child: SingleChildScrollView(
            padding: const EdgeInsets.all(24),
            child: Form(
              key: _form,
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.stretch,
                children: [
                  Image.asset('assets/images/logo_nextara.png', width: 96, height: 96),
                  const SizedBox(height: 12),
                  Text('NEXTARA', textAlign: TextAlign.center, style: teks.headlineMedium),
                  Text('Aplikasi Petugas', textAlign: TextAlign.center, style: teks.titleMedium),
                  const SizedBox(height: 8),
                  Text(
                    'Bersama menciptakan perubahan, membangun koneksi, dan tumbuh menjadi generasi yang berdampak.',
                    textAlign: TextAlign.center,
                    style: teks.bodyMedium,
                  ),
                  const SizedBox(height: 4),
                  Text('KARANG TARUNA KENDAL SARI · RT 01 / RW 01', textAlign: TextAlign.center, style: teks.bodySmall),
                  const SizedBox(height: 24),
                  if (widget.pesan != null) ...[Spanduk(widget.pesan!), const SizedBox(height: 16)],
                  TextFormField(
                    controller: _username,
                    decoration: const InputDecoration(labelText: 'Username', prefixIcon: Icon(Icons.person)),
                    textInputAction: TextInputAction.next,
                    autocorrect: false,
                    validator: (v) => (v ?? '').trim().isEmpty ? 'Username wajib diisi.' : null,
                  ),
                  const SizedBox(height: 16),
                  TextFormField(
                    controller: _password,
                    obscureText: _sembunyikan,
                    decoration: InputDecoration(
                      labelText: 'Password',
                      prefixIcon: const Icon(Icons.lock),
                      suffixIcon: IconButton(
                        tooltip: _sembunyikan ? 'Tampilkan password' : 'Sembunyikan password',
                        icon: Icon(_sembunyikan ? Icons.visibility : Icons.visibility_off),
                        onPressed: () => setState(() => _sembunyikan = !_sembunyikan),
                      ),
                    ),
                    onFieldSubmitted: (_) => _masuk(),
                    validator: (v) => (v ?? '').isEmpty ? 'Password wajib diisi.' : null,
                  ),
                  const SizedBox(height: 16),
                  if (_galat != null) ...[Spanduk(_galat!, galat: true), const SizedBox(height: 16)],
                  FilledButton.icon(
                    onPressed: _proses ? null : () => _masuk(),
                    icon: _proses
                        ? const SizedBox.square(dimension: 20, child: CircularProgressIndicator(strokeWidth: 2))
                        : const Icon(Icons.login),
                    label: const Text('Masuk'),
                  ),
                  const SizedBox(height: 24),
                  Text('Server: ${Konfigurasi.apiBaseUrl}', textAlign: TextAlign.center, style: teks.bodySmall),
                ],
              ),
            ),
          ),
        ),
      ),
    );
  }
}
