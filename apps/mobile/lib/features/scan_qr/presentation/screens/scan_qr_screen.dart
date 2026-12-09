import 'dart:async';

import 'package:flutter/material.dart';
import 'package:flutter/services.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:mobile_scanner/mobile_scanner.dart';

import '../../../../core/ui/komponen.dart';
import '../../../pencatatan/domain/aturan_pencatatan.dart';
import '../../data/pencocok_qr.dart';
import '../../../pencatatan/presentation/alur_pencatatan.dart';
import '../../domain/hasil_pindai.dart';
import '../providers/scan_provider.dart';

/// AP-04: pindai QR rumah (`JRT1:<token>`) dan cocokkan dengan data lokal (bisa offline).
class ScanQrScreen extends ConsumerStatefulWidget {
  const ScanQrScreen({super.key, this.catatanTerakhirKode});

  /// Kode rumah terakhir yang tersimpan dari alur scan (koreksi UX Ilham
  /// 2026-12-09 malam): setelah simpan, petugas kembali ke layar scan ini
  /// dan catatan kecil "Terakhir tersimpan: …" tampil di atas kamera agar
  /// ia yakin catatan sebelumnya masuk dan tidak memindai ulang karena ragu.
  final String? catatanTerakhirKode;

  @override
  ConsumerState<ScanQrScreen> createState() => _ScanQrScreenState();
}

class _ScanQrScreenState extends ConsumerState<ScanQrScreen> {
  final MobileScannerController _kamera = MobileScannerController(
    detectionSpeed: DetectionSpeed.noDuplicates,
    formats: const [BarcodeFormat.qrCode],
  );
  bool _memproses = false;
  final TextEditingController _kodeManual = TextEditingController();
  String? _galatManual;

  @override
  void dispose() {
    _kodeManual.dispose();
    unawaited(_kamera.dispose());
    super.dispose();
  }

  /// Form kode manual (Kunci Zona, 2026-12-09): rumah dicari dari data lokal menurut
  /// kode (tidak peka huruf), lalu masuk alur pencatatan yang sama dengan scan —
  /// termasuk kunci zona dan penolakan rumah yang sudah dicatat petugas lain.
  Future<void> _kirimKodeManual() async {
    if (_memproses) return;
    final kode = _kodeManual.text.trim();
    if (kode.isEmpty) {
      setState(() => _galatManual = 'Isi kode rumah terlebih dahulu.');
      return;
    }
    _memproses = true;
    try {
      final rumah = await ref.read(pencocokQrProvider).rumahDariKode(kode);
      if (!mounted) return;
      if (rumah == null) {
        setState(() => _galatManual = 'Kode rumah "$kode" tidak ditemukan. Periksa kembali kode pada stiker rumah.');
        return;
      }
      setState(() => _galatManual = null);
      await bukaPencatatanRumah(context, ref, rumah: rumah, metode: MetodeInput.manual);
    } finally {
      _memproses = false;
    }
  }

  Future<void> _saatTerdeteksi(BarcodeCapture capture) async {
    if (_memproses) return;
    final isi = capture.barcodes.map((b) => b.rawValue).whereType<String>().firstOrNull;
    if (isi == null) return;
    _memproses = true;
    try {
      await _kamera.stop();
      final hasil = await ref.read(pencocokQrProvider).cocokkan(isi);
      if (!mounted) return;
      // Umpan balik getar: sedang untuk hasil cocok, berat untuk hasil gagal —
      // petugas merasakan hasil pindai tanpa harus menatap layar.
      unawaited(hasil is QrCocok ? HapticFeedback.mediumImpact() : HapticFeedback.heavyImpact());
      switch (hasil) {
        case QrCocok(:final rumah, :final isiQr):
          await bukaPencatatanRumah(
            context,
            ref,
            rumah: rumah,
            metode: MetodeInput.scanQr,
            isiQr: isiQr,
            gantiHalaman: true,
          );
          return;
        case QrFormatTidakDikenal():
          await infoDialog(context, judul: 'QR tidak dikenal', isi: 'Ini bukan QR rumah Jimpitan RT.');
        case QrTidakDikenal():
          await infoDialog(
            context,
            judul: 'QR tidak ditemukan',
            isi:
                'QR ini tidak ada di data HP. Lakukan sinkronisasi lalu coba lagi. '
                'Jika tetap gagal, gunakan form kode manual di bawah dan laporkan ke Admin.',
          );
        case QrSudahDicabut(:final rumah):
          await infoDialog(
            context,
            judul: 'QR sudah dicabut',
            isi:
                'QR ${rumah == null ? 'ini' : 'rumah ${rumah.kodeRumah}'} sudah tidak berlaku. '
                'Gunakan QR terbaru atau form kode manual di bawah dengan catatan.',
          );
        case QrRumahTidakAktif():
          await infoDialog(
            context,
            judul: 'Rumah tidak aktif',
            isi: 'Rumah untuk QR ini tidak aktif atau sudah dihapus.',
          );
      }
    } finally {
      _memproses = false;
      if (mounted) unawaited(_kamera.start());
    }
  }

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      appBar: AppBar(
        title: const Text('Scan QR Rumah'),
        actions: [IconButton(tooltip: 'Senter', onPressed: _kamera.toggleTorch, icon: const Icon(Icons.flashlight_on))],
      ),
      body: Column(
        children: [
          if (widget.catatanTerakhirKode != null)
            Padding(
              padding: const EdgeInsets.fromLTRB(16, 16, 16, 0),
              child: Spanduk(
                'Terakhir tersimpan: ${widget.catatanTerakhirKode}',
                ikon: Icons.check_circle_outline,
              ),
            ),
          Expanded(
            child: Stack(
              fit: StackFit.expand,
              children: [
                MobileScanner(
                  controller: _kamera,
                  onDetect: _saatTerdeteksi,
                  errorBuilder: (context, galat) => Padding(
                    padding: const EdgeInsets.all(16),
                    child: Spanduk(
                      galat.errorCode == MobileScannerErrorCode.permissionDenied
                          ? 'Izin kamera ditolak. Aktifkan izin kamera di pengaturan HP, atau gunakan input manual.'
                          : 'Kamera tidak dapat dibuka: ${galat.errorDetails?.message ?? galat.errorCode.name}',
                      galat: true,
                    ),
                  ),
                ),
                Align(
                  alignment: Alignment.bottomCenter,
                  child: Container(
                    width: double.infinity,
                    color: Colors.black.withValues(alpha: 0.7),
                    padding: const EdgeInsets.all(16),
                    child: const Text(
                      'Arahkan kamera ke stiker QR di rumah warga.',
                      textAlign: TextAlign.center,
                      style: TextStyle(color: Colors.white, fontSize: 18),
                    ),
                  ),
                ),
              ],
            ),
          ),
          _kartuKodeManual(),
        ],
      ),
    );
  }

  Widget _kartuKodeManual() {
    final skema = Theme.of(context).colorScheme;
    return SafeArea(
      top: false,
      child: Padding(
        padding: const EdgeInsets.all(16),
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.stretch,
          children: [
            Text('Input Kode Rumah Manual', style: Theme.of(context).textTheme.titleMedium),
            const SizedBox(height: 8),
            Row(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Expanded(
                  child: TextField(
                    controller: _kodeManual,
                    textCapitalization: TextCapitalization.characters,
                    decoration: const InputDecoration(
                      hintText: 'Contoh: GW-01',
                      prefixIcon: Icon(Icons.keyboard_outlined),
                      border: OutlineInputBorder(),
                    ),
                    onSubmitted: (_) => _kirimKodeManual(),
                  ),
                ),
                const SizedBox(width: 8),
                FilledButton(
                  style: FilledButton.styleFrom(minimumSize: const Size(0, 56)),
                  onPressed: _kirimKodeManual,
                  child: const Text('Catat'),
                ),
              ],
            ),
            if (_galatManual != null) ...[
              const SizedBox(height: 8),
              Text(_galatManual!, style: TextStyle(color: skema.error, fontSize: 15)),
            ],
          ],
        ),
      ),
    );
  }
}
