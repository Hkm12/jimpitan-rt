import 'dart:async';
import 'dart:convert';

import 'package:firebase_core/firebase_core.dart';
import 'package:firebase_messaging/firebase_messaging.dart';
import 'package:flutter_local_notifications/flutter_local_notifications.dart';

import '../domain/pesan_notifikasi.dart';
import 'layanan_notifikasi.dart';

/// Penangan pesan saat aplikasi di latar belakang/tertutup. Wajib fungsi top-level.
/// Notifikasi dengan payload `notification` ditampilkan oleh sistem (sesuai kanal
/// bawaan di AndroidManifest), jadi di sini tidak ada kerja tambahan.
@pragma('vm:entry-point')
Future<void> tanganiPesanLatar(RemoteMessage pesan) async {}

/// Implementasi FCM dari [LayananNotifikasi].
///
/// Firebase diinisialisasi dari konfigurasi native (google-services.json) TANPA
/// firebase_options.dart: bila file itu belum dipasang, inisialisasi gagal dan layanan
/// menonaktifkan diri dengan aman (aplikasi tetap berjalan normal).
class LayananNotifikasiFcm implements LayananNotifikasi {
  /// Id kanal Android — HARUS sama dengan `PengirimFcm::CHANNEL_ID` di backend dan
  /// meta-data `default_notification_channel_id` di AndroidManifest.
  static const idKanal = 'tugas_jimpitan';
  static const namaKanal = 'Tugas Jimpitan';

  final _plugin = FlutterLocalNotificationsPlugin();
  final _ketuk = StreamController<PesanNotifikasi>.broadcast();
  final _depan = StreamController<PesanNotifikasi>.broadcast();

  @override
  Stream<String> get tokenBerubah => FirebaseMessaging.instance.onTokenRefresh;

  @override
  Stream<PesanNotifikasi> get pesanDiketuk => _ketuk.stream;

  @override
  Stream<PesanNotifikasi> get pesanDiDepan => _depan.stream;

  @override
  Future<bool> inisialisasi() async {
    try {
      await Firebase.initializeApp();
    } on Object catch (_) {
      return false; // google-services.json belum dipasang / konfigurasi tidak valid.
    }
    try {
      FirebaseMessaging.onBackgroundMessage(tanganiPesanLatar);

      await _plugin.initialize(
        settings: const InitializationSettings(android: AndroidInitializationSettings('@mipmap/ic_launcher')),
        onDidReceiveNotificationResponse: (respons) {
          final payload = respons.payload;
          if (payload == null || payload.isEmpty) return;
          try {
            final data = (jsonDecode(payload) as Map).cast<String, dynamic>();
            _ketuk.add(PesanNotifikasi.dariData(data));
          } on Object catch (_) {
            // Payload tidak dikenal: abaikan.
          }
        },
      );
      await _plugin
          .resolvePlatformSpecificImplementation<AndroidFlutterLocalNotificationsPlugin>()
          ?.createNotificationChannel(
            const AndroidNotificationChannel(
              idKanal,
              namaKanal,
              description: 'Pengingat jadwal dan tugas jimpitan dari Admin.',
              importance: Importance.high,
            ),
          );

      FirebaseMessaging.onMessage.listen((pesan) => unawaited(_tampilkanDiDepan(pesan)));
      FirebaseMessaging.onMessageOpenedApp.listen((pesan) => _ketuk.add(PesanNotifikasi.dariData(pesan.data)));
      final awal = await FirebaseMessaging.instance.getInitialMessage();
      if (awal != null) _ketuk.add(PesanNotifikasi.dariData(awal.data));
      return true;
    } on Object catch (_) {
      return false;
    }
  }

  /// FCM tidak menampilkan notifikasi saat aplikasi di latar depan — tampilkan sebagai
  /// notifikasi lokal pada kanal yang sama agar petugas tetap melihatnya.
  Future<void> _tampilkanDiDepan(RemoteMessage pesan) async {
    _depan.add(PesanNotifikasi.dariData(pesan.data));
    final n = pesan.notification;
    if (n == null) return;
    try {
      await _plugin.show(
        id: pesan.hashCode,
        title: n.title,
        body: n.body,
        notificationDetails: const NotificationDetails(
          android: AndroidNotificationDetails(
            idKanal,
            namaKanal,
            importance: Importance.high,
            priority: Priority.high,
          ),
        ),
        payload: jsonEncode(pesan.data),
      );
    } on Object catch (_) {
      // Gagal menampilkan tidak fatal.
    }
  }

  @override
  Future<void> mintaIzin() async {
    try {
      await FirebaseMessaging.instance.requestPermission();
    } on Object catch (_) {}
    try {
      await _plugin
          .resolvePlatformSpecificImplementation<AndroidFlutterLocalNotificationsPlugin>()
          ?.requestNotificationsPermission();
    } on Object catch (_) {}
  }

  @override
  Future<String?> tokenSaatIni() async {
    try {
      return await FirebaseMessaging.instance.getToken();
    } on Object catch (_) {
      return null;
    }
  }
}
