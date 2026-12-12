import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';

import '../../../core/database/app_database.dart';
import '../../../core/providers.dart';
import '../../../core/ui/komponen.dart';
import '../../../core/utils/format.dart';
import '../../absensi/presentation/providers/absensi_provider.dart';
import '../domain/aturan_pencatatan.dart';
import 'providers/pencatatan_provider.dart';
import 'screens/form_pencatatan_screen.dart';

/// Alur membuka form pencatatan untuk sebuah rumah (dari scan QR, kode manual, atau daftar):
/// cek tugas aktif & absen masuk (A-43), lalu Kunci Zona Permanen (2026-12-09):
/// rumah di luar zona efektif petugas DITOLAK (bukan lagi peringatan lunak), dan rumah
/// yang sudah dicatat petugas lain pada periode ini hanya diberi keterangan pencatat
/// pertama — tidak ada lagi jalur "Tetap catat". Catatan milik sendiri tetap bisa diubah.
Future<void> bukaPencatatanRumah(
  BuildContext context,
  WidgetRef ref, {
  required RumahLokalData rumah,
  required MetodeInput metode,
  String? isiQr,
  bool gantiHalaman = false,
}) async {
  final jadwalRepo = ref.read(jadwalRepositoryProvider);
  final repo = ref.read(pencatatanRepositoryProvider);

  final tugas = await jadwalRepo.tugasUntukMencatat();
  if (!context.mounted) return;
  if (tugas == null) {
    final relevan = await jadwalRepo.jadwalRelevan();
    if (!context.mounted) return;
    final alasan = relevan.isEmpty
        ? 'Anda tidak memiliki jadwal tugas hari ini, sehingga belum dapat mencatat jimpitan.'
        : (relevan.first.alasanTidakBisaMencatat ?? 'Tugas belum dapat dipakai untuk mencatat.');
    return infoDialog(context, judul: 'Belum bisa mencatat', isi: alasan);
  }

  // Zona efektif: zona permanen dari profil lebih dulu; bila profil belum memuatnya
  // (profil lama), pakai zona jadwal tugas. Server tetap penentu akhir saat push.
  final profil = await ref.read(kredensialProvider).profil();
  if (!context.mounted) return;
  final zonaEfektifId = profil?.zonaId ?? tugas.jadwal.zonaId;
  final zonaEfektifNama = profil?.zonaId != null ? profil?.zonaNama : tugas.jadwal.zonaNama;
  if (rumah.zonaId != null && zonaEfektifId != null && rumah.zonaId != zonaEfektifId) {
    final zonaRumah = await _namaZona(ref, rumah.zonaId!);
    if (!context.mounted) return;
    return infoDialog(
      context,
      judul: 'Di luar zona tugas',
      isi:
          'Rumah ini di ${zonaRumah ?? 'zona lain'}. Zona tugasmu ${zonaEfektifNama ?? 'zona Anda'}, '
          'jadi rumah ini hanya bisa dilihat, tidak bisa dicatat.',
    );
  }

  final periodeId = tugas.jadwal.periodeId;
  final peringatan = <String>[];

  final milikSaya = await repo.milikSayaUntukRumah(periodeId, rumah.id);
  if (!context.mounted) return;
  if (milikSaya != null) {
    final kTugas = milikSaya.tugasId == null ? null : await jadwalRepo.konteksTugas(milikSaya.tugasId!);
    if (!context.mounted) return;
    if (kTugas != null && kTugas.tugasTerbuka) {
      final ubah = await konfirmasi(
        context,
        judul: 'Rumah ${rumah.kodeRumah} sudah Anda catat',
        isi:
            'Pencatatan periode ini: ${StatusPencatatan.cobaDariNilai(milikSaya.status)?.label ?? '-'}, '
            '${Format.rupiah(milikSaya.nominalDiterima ?? 0)}.\n\nUbah pencatatan tersebut?',
        ya: 'Ubah',
      );
      if (!ubah || !context.mounted) return;
      return _buka(context, FormPencatatanScreen.ubah(pencatatanId: milikSaya.id), gantiHalaman);
    }
    final lanjut = await konfirmasi(
      context,
      judul: 'Sudah dicatat di tugas lain',
      isi:
          'Rumah ${rumah.kodeRumah} sudah Anda catat pada tugas lain yang sudah diserahkan. '
          'Pencatatan baru akan menjadi KONFLIK dan diputuskan Admin. Lanjutkan?',
      ya: 'Tetap catat',
    );
    if (!lanjut || !context.mounted) return;
    peringatan.add('Rumah ini sudah tercatat pada periode ini. Pencatatan baru akan ditandai konflik.');
  } else if (await repo.milikLain(periodeId, rumah.id) case final lain?) {
    if (!context.mounted) return;
    final siapa = lain.petugasNama == null
        ? 'petugas lain'
        : '${lain.petugasNama}${lain.petugasKode == null ? '' : ' (${lain.petugasKode})'}';
    final jam = lain.dicatatAtPerangkat == null ? '' : ' pukul ${Format.jamMenitWib(lain.dicatatAtPerangkat!)}';
    return infoDialog(
      context,
      judul: 'Sudah dicatat',
      isi:
          'Rumah ${rumah.kodeRumah} sudah dicatat oleh $siapa$jam pada periode ini. '
          'Rumah yang sudah dicatat tidak bisa dicatat lagi oleh petugas lain.',
    );
  }

  if (!context.mounted) return;
  return _buka(
    context,
    FormPencatatanScreen.baru(
      tugasId: tugas.tugas!.id,
      rumahId: rumah.id,
      metode: metode,
      isiQr: isiQr,
      peringatan: peringatan,
      // Jalur yang mengganti halaman (scan QR) menandai form agar setelah
      // simpan petugas kembali ke layar scan, bukan ke Beranda.
      kembaliKePindai: gantiHalaman,
    ),
    gantiHalaman,
  );
}

/// Nama zona dari tabel lokal (untuk menyebut zona rumah pada pesan penolakan).
Future<String?> _namaZona(WidgetRef ref, String zonaId) async {
  final db = ref.read(databaseProvider);
  final zona = await (db.select(db.zonaLokal)..where((z) => z.id.equals(zonaId))).getSingleOrNull();
  return zona?.nama;
}

Future<void> _buka(BuildContext context, Widget halaman, bool ganti) {
  final rute = MaterialPageRoute<void>(builder: (_) => halaman);
  return ganti ? Navigator.of(context).pushReplacement(rute) : Navigator.of(context).push(rute);
}
