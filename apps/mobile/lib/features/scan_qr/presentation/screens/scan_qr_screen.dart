import 'dart:async';

import 'package:flutter/material.dart';
import 'package:flutter/services.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:mobile_scanner/mobile_scanner.dart';

import '../../../../core/ui/komponen.dart';
import '../../../pencatatan/domain/aturan_pencatatan.dart';
import '../../../pencatatan/presentation/alur_pencatatan.dart';
import '../../domain/hasil_pindai.dart';
import '../providers/scan_provider.dart';

/// AP-04: pindai QR rumah (`JRT1:<token>`) dan cocokkan dengan data lokal (bisa offline).
class ScanQrScreen extends ConsumerStatefulWidget {
  const ScanQrScreen({super.key});

  @override
  ConsumerState<ScanQrScreen> createState() => _ScanQrScreenState();
}

class _ScanQrScreenState extends ConsumerState<ScanQrScreen> {
  final MobileScannerController _kamera = MobileScannerController(
    detectionSpeed: DetectionSpeed.noDuplicates,
    formats: const [BarcodeFormat.qrCode],
  );
  bool _memproses = false;

  @override
  void dispose() {
    unawaited(_kamera.dispose());
    super.dispose();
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
                'Jika tetap gagal, gunakan input manual dari daftar rumah dan laporkan ke Admin.',
          );
        case QrSudahDicabut(:final rumah):
          await infoDialog(
            context,
            judul: 'QR sudah dicabut',
            isi:
                'QR ${rumah == null ? 'ini' : 'rumah ${rumah.kodeRumah}'} sudah tidak berlaku. '
                'Gunakan QR terbaru atau input manual dari daftar rumah dengan catatan.',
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
      body: Stack(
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
    );
  }
}
