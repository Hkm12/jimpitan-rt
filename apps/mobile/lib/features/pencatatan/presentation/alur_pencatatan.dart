import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';

import '../../../core/database/app_database.dart';
import '../../../core/ui/komponen.dart';
import '../../../core/utils/format.dart';
import '../../absensi/presentation/providers/absensi_provider.dart';
import '../domain/aturan_pencatatan.dart';
import 'providers/pencatatan_provider.dart';
import 'screens/form_pencatatan_screen.dart';

/// Alur membuka form pencatatan untuk sebuah rumah (dari scan QR atau daftar rumah):
/// cek tugas aktif & absen masuk (A-43), lalu cek rumah sudah dicatat (A-24):
/// milik sendiri → tawarkan edit; milik petugas lain → peringatan konflik, tetap boleh simpan.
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

  final periodeId = tugas.jadwal.periodeId;
  final peringatan = <String>[];
  if (tugas.jadwal.zonaId != null && rumah.zonaId != tugas.jadwal.zonaId) {
    peringatan.add('Rumah ini berada di luar zona jadwal Anda (${tugas.jadwal.zonaNama}). Pencatatan tetap boleh.');
  }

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
    final lanjut = await konfirmasi(
      context,
      judul: lain.petugasNama == null ? 'Sudah dicatat petugas lain' : 'Sudah ditarik oleh ${lain.petugasNama}',
      isi:
          'Rumah ${rumah.kodeRumah} sudah ditarik oleh $siapa pada periode ini. '
          'Jika tetap dicatat, data akan ditandai KONFLIK dan Admin yang memutuskan. Lanjutkan?',
      ya: 'Tetap catat',
    );
    if (!lanjut || !context.mounted) return;
    peringatan.add('Rumah ini sudah ditarik oleh $siapa. Pencatatan Anda akan ditandai konflik.');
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
    ),
    gantiHalaman,
  );
}

Future<void> _buka(BuildContext context, Widget halaman, bool ganti) {
  final rute = MaterialPageRoute<void>(builder: (_) => halaman);
  return ganti ? Navigator.of(context).pushReplacement(rute) : Navigator.of(context).push(rute);
}
