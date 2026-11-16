import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';

import '../../../../core/network/galat_api.dart';
import '../../../../core/ui/komponen.dart';
import '../../data/auth_repository.dart';
import '../providers/sesi_provider.dart';

/// Ganti password. Wajib pada login pertama (A-60); [wajib] = tidak bisa dilewati.
class GantiPasswordScreen extends ConsumerStatefulWidget {
  const GantiPasswordScreen({super.key, this.wajib = false});

  final bool wajib;

  @override
  ConsumerState<GantiPasswordScreen> createState() => _GantiPasswordScreenState();
}

class _GantiPasswordScreenState extends ConsumerState<GantiPasswordScreen> {
  final _lama = TextEditingController();
  final _baru = TextEditingController();
  final _ulang = TextEditingController();
  bool _proses = false;
  String? _galat;

  @override
  void dispose() {
    _lama.dispose();
    _baru.dispose();
    _ulang.dispose();
    super.dispose();
  }

  Future<void> _simpan() async {
    final cek = _lama.text.isEmpty
        ? 'Password lama wajib diisi.'
        : validasiPasswordBaru(_lama.text, _baru.text, _ulang.text);
    if (cek != null) return setState(() => _galat = cek);
    setState(() {
      _proses = true;
      _galat = null;
    });
    try {
      await ref.read(sesiProvider.notifier).gantiPassword(passwordLama: _lama.text, passwordBaru: _baru.text);
      if (!mounted) return;
      tampilkanPesan(context, 'Password berhasil diganti.');
      if (!widget.wajib) Navigator.of(context).pop();
    } on GalatServer catch (g) {
      setState(() => _galat = g.galatField('password_lama') ?? g.galatField('password_baru') ?? g.pesan);
    } on GalatJaringan catch (g) {
      setState(() => _galat = '${g.pesan}\nGanti password memerlukan koneksi internet.');
    } finally {
      if (mounted) setState(() => _proses = false);
    }
  }

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      appBar: AppBar(
        title: const Text('Ganti Password'),
        automaticallyImplyLeading: !widget.wajib,
        actions: [
          if (widget.wajib)
            TextButton(onPressed: () => ref.read(sesiProvider.notifier).logout(), child: const Text('Keluar')),
        ],
      ),
      body: ListView(
        padding: const EdgeInsets.all(20),
        children: [
          if (widget.wajib) ...[
            const Spanduk('Ini login pertama Anda. Demi keamanan, ganti password sebelum memakai aplikasi.'),
            const SizedBox(height: 16),
          ],
          TextField(
            controller: _lama,
            obscureText: true,
            decoration: const InputDecoration(labelText: 'Password lama'),
          ),
          const SizedBox(height: 16),
          TextField(
            controller: _baru,
            obscureText: true,
            decoration: const InputDecoration(
              labelText: 'Password baru',
              helperText: 'Minimal 8 karakter, mengandung huruf dan angka.',
            ),
          ),
          const SizedBox(height: 16),
          TextField(
            controller: _ulang,
            obscureText: true,
            decoration: const InputDecoration(labelText: 'Ulangi password baru'),
            onSubmitted: (_) => _simpan(),
          ),
          const SizedBox(height: 16),
          if (_galat != null) ...[Spanduk(_galat!, galat: true), const SizedBox(height: 16)],
          FilledButton(onPressed: _proses ? null : _simpan, child: Text(_proses ? 'Menyimpan…' : 'Simpan password')),
        ],
      ),
    );
  }
}
