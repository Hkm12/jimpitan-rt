import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:intl/intl.dart';

import '../../../../core/network/galat_api.dart';
import '../../../../core/ui/komponen.dart';
import '../../../../core/utils/format.dart';
import '../../domain/rekap_bulanan.dart';
import '../providers/rekap_bulanan_provider.dart';
import '../../../zona_saya/presentation/widgets/keterangan_tunggakan.dart';
import '../screens/detail_rumah_rekap_screen.dart';

/// Segmen "Rekap Bulanan" pada tab Rumah (Kunci Zona, 2026-12-09): tabel posisi bulanan
/// RESMI semua zona, hanya-lihat — menggantikan segmen "Tugas malam ini". Zona petugas
/// yang membuka tampil paling atas dengan chip ZONA SAYA. Diambil online dari server;
/// keadaan live malam berjalan tetap di Rekap Regu, bukan di sini.
class RekapBulananView extends ConsumerStatefulWidget {
  const RekapBulananView({super.key});

  @override
  ConsumerState<RekapBulananView> createState() => _RekapBulananViewState();
}

class _RekapBulananViewState extends ConsumerState<RekapBulananView> {
  late KunciBulan _kunci;

  /// Pilihan bulan: bulan berjalan + 5 bulan sebelumnya.
  late final List<KunciBulan> _pilihan;

  @override
  void initState() {
    super.initState();
    final sekarang = DateTime.now();
    _pilihan = [
      for (var i = 0; i < 6; i++)
        () {
          final d = DateTime(sekarang.year, sekarang.month - i);
          return (tahun: d.year, bulan: d.month);
        }(),
    ];
    _kunci = _pilihan.first;
  }

  @override
  Widget build(BuildContext context) {
    final data = ref.watch(rekapBulananProvider(_kunci));
    return Column(
      crossAxisAlignment: CrossAxisAlignment.stretch,
      children: [
        Padding(
          padding: const EdgeInsets.fromLTRB(16, 16, 16, 0),
          child: DropdownButtonFormField<KunciBulan>(
            initialValue: _kunci,
            decoration: const InputDecoration(labelText: 'Bulan', border: OutlineInputBorder()),
            items: [
              for (final p in _pilihan)
                DropdownMenuItem(
                  value: p,
                  child: Text(DateFormat('MMMM y', 'id_ID').format(DateTime(p.tahun, p.bulan))),
                ),
            ],
            onChanged: (p) => setState(() => _kunci = p ?? _kunci),
          ),
        ),
        Expanded(
          child: switch (data) {
            AsyncData(:final value) => _isi(value),
            AsyncError(:final error) => Padding(
              padding: const EdgeInsets.all(16),
              child: Spanduk(
                error is GalatJaringan
                    ? 'Rekap Bulanan memerlukan koneksi internet. ${error.pesan}'
                    : 'Gagal memuat Rekap Bulanan: $error',
                galat: true,
              ),
            ),
            _ => const Center(child: CircularProgressIndicator()),
          },
        ),
      ],
    );
  }

  Widget _isi(RekapBulananData d) {
    return RefreshIndicator(
      onRefresh: () async => ref.invalidate(rekapBulananProvider(_kunci)),
      child: ListView(
        padding: const EdgeInsets.fromLTRB(16, 12, 16, 24),
        children: [
          Spanduk(
            d.dataResmiSampai == null
                ? 'Belum ada penarikan terverifikasi pada bulan ini.'
                : 'Data terverifikasi per ${Format.tanggal(d.dataResmiSampai!)}. '
                      'Penarikan yang belum diverifikasi Admin belum termasuk di sini.',
            ikon: Icons.verified_outlined,
          ),
          if (d.zona.isEmpty)
            const Padding(padding: EdgeInsets.only(top: 16), child: Spanduk('Belum ada data zona dari server.'))
          else
            for (final z in d.zonaTerurut) ...[
              const SizedBox(height: 20),
              _KepalaZona(z, zonaSaya: z.id == d.zonaSayaId),
              const SizedBox(height: 8),
              _TabelZona(z, minggu: d.minggu, tahun: _kunci.tahun, bulan: _kunci.bulan),
            ],
        ],
      ),
    );
  }
}

class _KepalaZona extends StatelessWidget {
  const _KepalaZona(this.z, {required this.zonaSaya});
  final ZonaRekapBulanan z;
  final bool zonaSaya;

  @override
  Widget build(BuildContext context) {
    final teks = Theme.of(context).textTheme;
    final skema = Theme.of(context).colorScheme;
    return Row(
      crossAxisAlignment: CrossAxisAlignment.center,
      children: [
        Flexible(
          child: Text(z.nama, style: teks.titleLarge?.copyWith(fontWeight: FontWeight.bold)),
        ),
        if (zonaSaya) ...[
          const SizedBox(width: 8),
          Lencana('ZONA SAYA', warna: skema.primary, ikon: Icons.place_outlined),
        ],
        const Spacer(),
        Text(
          '${z.jumlahLunas} lunas dari ${z.totalRumah} rumah',
          style: teks.bodyMedium?.copyWith(color: skema.outline),
        ),
      ],
    );
  }
}

/// Tabel satu zona: kolom Rumah membeku di kiri (lebar tetap, menimpa konten yang
/// digeser), kolom minggu + Total + Keterangan bergeser horizontal bersama-sama.
/// Tinggi baris tetap agar kolom beku dan bagian geser selalu sejajar.
class _TabelZona extends StatelessWidget {
  const _TabelZona(this.z, {required this.minggu, required this.tahun, required this.bulan});

  final ZonaRekapBulanan z;
  final List<MingguRekap> minggu;
  final int tahun;
  final int bulan;

  static const double _lebarRumah = 148;
  static const double _lebarMinggu = 64;
  static const double _lebarTotal = 76;
  static const double _lebarKeterangan = 156;
  static const double _tinggiKepala = 52;
  static const double _tinggiBaris = 60;

  /// Tinggi satu baris: tetap 60 tanpa keterangan (tampilan lama persis); dengan
  /// keterangan, baris memanjang agar chip status + baris-baris kecil di bawahnya
  /// muat di kolom Keterangan. Tinggi teks diukur sungguhan (TextPainter, font &
  /// skala teks perangkat) agar tidak terpotong/overflow pada ukuran teks apa pun.
  static double _tinggiBarisUntuk(BuildContext context, RumahRekapBulanan r) {
    final keterangan = r.posisi.keterangan;
    if (keterangan.isEmpty) return _tinggiBaris;
    final pengukur = TextPainter(
      textDirection: Directionality.of(context),
      textScaler: MediaQuery.textScalerOf(context),
      textAlign: TextAlign.center,
    );
    double ukur(String teks, TextStyle gaya) {
      pengukur.text = TextSpan(text: teks, style: gaya);
      pengukur.layout(maxWidth: _lebarKeterangan - 12);
      return pengukur.height;
    }

    // Chip status: teks 13 tebal (atau ikon 16 bila lunas) + padding vertikal 8
    // + garis tepi 2,4.
    final tinggiTeksChip = ukur(
      r.posisi.lunas ? 'LUNAS' : 'Kurang ${Format.rupiah(r.posisi.kurang)}',
      const TextStyle(fontWeight: FontWeight.w700, fontSize: 13),
    );
    final tinggiChip = (tinggiTeksChip < 16 ? 16.0 : tinggiTeksChip) + 10.4;
    var tinggiKeterangan = 0.0;
    for (final k in keterangan) {
      tinggiKeterangan += ukur(k, const TextStyle(fontSize: 11.5, height: 1.3));
    }
    pengukur.dispose();
    // padding sel 12 + chip + jarak atas keterangan 4 + teks + cadangan 6.
    final perlu = 12 + tinggiChip + 4 + tinggiKeterangan + 6;
    return perlu < _tinggiBaris ? _tinggiBaris : perlu;
  }

  @override
  Widget build(BuildContext context) {
    final skema = Theme.of(context).colorScheme;
    final lebarGeser = minggu.length * _lebarMinggu + _lebarTotal + _lebarKeterangan;
    final lebarTotal = _lebarRumah + lebarGeser;
    final tinggi = _tinggiKepala + z.rumah.fold<double>(0, (a, r) => a + _tinggiBarisUntuk(context, r));
    return Card(
      clipBehavior: Clip.antiAlias,
      margin: EdgeInsets.zero,
      child: SizedBox(
        height: tinggi,
        child: Stack(
          children: [
            SingleChildScrollView(
              scrollDirection: Axis.horizontal,
              child: SizedBox(
                width: lebarTotal,
                child: Column(children: [_kepalaGeser(context), for (final r in z.rumah) _barisGeser(context, r)]),
              ),
            ),
            Positioned(
              left: 0,
              top: 0,
              bottom: 0,
              width: _lebarRumah,
              child: Container(
                color: skema.surface,
                child: Column(
                  children: [
                    Container(
                      height: _tinggiKepala,
                      width: _lebarRumah,
                      color: skema.surfaceContainerHigh,
                      alignment: Alignment.centerLeft,
                      padding: const EdgeInsets.symmetric(horizontal: 12),
                      child: const Text('Rumah', style: TextStyle(fontWeight: FontWeight.bold)),
                    ),
                    for (final r in z.rumah) _selRumah(context, r),
                  ],
                ),
              ),
            ),
          ],
        ),
      ),
    );
  }

  Widget _kepalaGeser(BuildContext context) {
    final skema = Theme.of(context).colorScheme;
    Widget sel(String atas, String? bawah, double lebar, {bool kanan = false}) => Container(
      width: lebar,
      height: _tinggiKepala,
      color: skema.surfaceContainerHigh,
      alignment: kanan ? Alignment.centerRight : Alignment.center,
      padding: const EdgeInsets.symmetric(horizontal: 6),
      // FittedBox: label kepala tidak pernah overflow pada font besar / skala teks
      // tinggi; pada ukuran normal tidak ada perubahan tampilan.
      child: FittedBox(
        fit: BoxFit.scaleDown,
        child: Column(
          mainAxisAlignment: MainAxisAlignment.center,
          mainAxisSize: MainAxisSize.min,
          crossAxisAlignment: kanan ? CrossAxisAlignment.end : CrossAxisAlignment.center,
          children: [
            Text(atas, style: const TextStyle(fontWeight: FontWeight.bold), maxLines: 1, softWrap: false),
            if (bawah != null)
              Text(bawah, style: TextStyle(fontSize: 12, color: skema.outline), maxLines: 1, softWrap: false),
          ],
        ),
      ),
    );
    return Row(
      children: [
        SizedBox(width: _lebarRumah, height: _tinggiKepala),
        for (final m in minggu) sel(m.label, m.tanggalSabtu == null ? null : _ddMm(m.tanggalSabtu!), _lebarMinggu),
        sel('Total', null, _lebarTotal, kanan: true),
        sel('Keterangan', null, _lebarKeterangan),
      ],
    );
  }

  Widget _barisGeser(BuildContext context, RumahRekapBulanan r) {
    final tinggiBaris = _tinggiBarisUntuk(context, r);
    return InkWell(
      onTap: () => _bukaRincian(context, r),
      // DecoratedBox, bukan Container: Container menambah padding sebesar lebar
      // border dekorasinya (1px/baris) sehingga kolom geser lebih tinggi dari
      // kolom beku dan overflow di dasar tabel.
      child: DecoratedBox(
        decoration: BoxDecoration(
          border: Border(top: BorderSide(color: Theme.of(context).colorScheme.outlineVariant)),
        ),
        child: Row(
          children: [
            SizedBox(width: _lebarRumah, height: tinggiBaris),
            for (final m in minggu) _selNominal(context, r.nominalUntuk(m.periodeId), tinggiBaris),
            Container(
              width: _lebarTotal,
              height: tinggiBaris,
              alignment: Alignment.centerRight,
              padding: const EdgeInsets.symmetric(horizontal: 6),
              child: Text(Format.angka(r.posisi.terbayarBulanIni), style: const TextStyle(fontWeight: FontWeight.bold)),
            ),
            Container(
              width: _lebarKeterangan,
              height: tinggiBaris,
              alignment: Alignment.center,
              padding: const EdgeInsets.symmetric(horizontal: 6, vertical: 6),
              child: Column(
                mainAxisSize: MainAxisSize.min,
                children: [
                  FittedBox(fit: BoxFit.scaleDown, child: _chipKeterangan(context, r)),
                  KeteranganTunggakan(r.posisi.keterangan, ukuranFont: 11.5, rataTengah: true),
                ],
              ),
            ),
          ],
        ),
      ),
    );
  }

  Widget _selNominal(BuildContext context, int? nominal, double tinggiBaris) {
    final skema = Theme.of(context).colorScheme;
    final (teks, gaya) = switch (nominal) {
      null => ('–', TextStyle(color: skema.outline)),
      0 => (
        'Kosong',
        TextStyle(
          color: Theme.of(context).brightness == Brightness.dark ? const Color(0xFFFFB74D) : const Color(0xFFB26A00),
          fontWeight: FontWeight.w600,
          fontSize: 13,
        ),
      ),
      final n => (Format.angka(n), const TextStyle()),
    };
    return Container(
      width: _lebarMinggu,
      height: tinggiBaris,
      alignment: Alignment.center,
      padding: const EdgeInsets.symmetric(horizontal: 4),
      child: Text(teks, style: gaya),
    );
  }

  Widget _chipKeterangan(BuildContext context, RumahRekapBulanan r) {
    final skema = Theme.of(context).colorScheme;
    final warnaLunas = Theme.of(context).brightness == Brightness.dark
        ? const Color(0xFF81C784)
        : const Color(0xFF2E7D32);
    if (r.posisi.lunas) return Lencana('LUNAS', warna: warnaLunas, ikon: Icons.verified);
    return Lencana('Kurang ${Format.rupiah(r.posisi.kurang)}', warna: skema.error);
  }

  Widget _selRumah(BuildContext context, RumahRekapBulanan r) {
    final skema = Theme.of(context).colorScheme;
    final p = r.posisi;
    return InkWell(
      onTap: () => _bukaRincian(context, r),
      child: Container(
        width: _lebarRumah,
        height: _tinggiBarisUntuk(context, r),
        decoration: BoxDecoration(
          border: Border(top: BorderSide(color: skema.outlineVariant)),
        ),
        padding: const EdgeInsets.symmetric(horizontal: 12, vertical: 8),
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          mainAxisAlignment: MainAxisAlignment.center,
          children: [
            Text(
              p.kodeRumah,
              style: const TextStyle(fontWeight: FontWeight.bold, fontSize: 16),
              overflow: TextOverflow.ellipsis,
            ),
            if (p.namaKepalaKeluarga != null)
              Text(
                p.namaKepalaKeluarga!,
                style: TextStyle(color: skema.outline, fontSize: 13),
                overflow: TextOverflow.ellipsis,
              ),
          ],
        ),
      ),
    );
  }

  void _bukaRincian(BuildContext context, RumahRekapBulanan r) {
    Navigator.of(context).push(
      MaterialPageRoute<void>(
        builder: (_) => DetailRumahRekapScreen(rumahId: r.posisi.id, tahun: tahun, bulan: bulan),
      ),
    );
  }

  /// `2026-12-05` → `5/12` (subjudul kolom minggu, tanggal Sabtu).
  static String _ddMm(String tanggal) {
    final d = DateTime.parse(tanggal);
    return '${d.day}/${d.month}';
  }
}
