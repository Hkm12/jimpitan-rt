import 'dart:async';

import 'package:audioplayers/audioplayers.dart';
import 'package:flutter/services.dart';

/// Umpan balik sukses (prinsip UI Ilham 2026-12-08): suara + getar HANYA pada momen kunci —
/// pencatatan tersimpan dan serahan regu selesai. Tidak dipakai untuk aksi biasa lainnya.
/// Kegagalan memutar suara tidak pernah mengganggu alur (diabaikan diam-diam).
abstract final class UmpanBalikSukses {
  static final AudioPlayer _pemain = AudioPlayer();

  static Future<void> bunyikan() async {
    unawaited(HapticFeedback.mediumImpact());
    try {
      await _pemain.stop();
      await _pemain.play(AssetSource('sounds/sukses.wav'), volume: 0.7);
    } on Object {
      // Perangkat tanpa keluaran audio / aset bermasalah: cukup getar.
    }
  }
}
