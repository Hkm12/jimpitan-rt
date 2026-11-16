import 'package:device_info_plus/device_info_plus.dart';
import 'package:flutter/foundation.dart';
import 'package:package_info_plus/package_info_plus.dart';

/// Nama perangkat dan versi aplikasi yang dikirim saat login.
abstract interface class InfoPerangkat {
  Future<String?> namaPerangkat();
  Future<String> versiAplikasi();
}

class InfoPerangkatPlatform implements InfoPerangkat {
  const InfoPerangkatPlatform();

  @override
  Future<String?> namaPerangkat() async {
    try {
      if (defaultTargetPlatform == TargetPlatform.android) {
        final a = await DeviceInfoPlugin().androidInfo;
        return '${a.manufacturer} ${a.model}'.trim();
      }
    } on Object {
      // Nama perangkat bersifat opsional.
    }
    return null;
  }

  @override
  Future<String> versiAplikasi() async {
    try {
      return (await PackageInfo.fromPlatform()).version;
    } on Object {
      return '1.0.0';
    }
  }
}

class InfoPerangkatTetap implements InfoPerangkat {
  const InfoPerangkatTetap({this.nama = 'Uji', this.versi = '1.0.0'});
  final String nama;
  final String versi;

  @override
  Future<String?> namaPerangkat() async => nama;

  @override
  Future<String> versiAplikasi() async => versi;
}
