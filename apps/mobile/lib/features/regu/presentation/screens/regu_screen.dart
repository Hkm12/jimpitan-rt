import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';

import '../../../../core/network/galat_api.dart';
import '../../../../core/ui/komponen.dart';
import '../../../../core/utils/format.dart';
import '../../../rekap_tugas/domain/rekap_tugas.dart';
import '../../../rekap_tugas/presentation/widgets/bagian_tugas_saya.dart';
import '../../data/regu_repository.dart';
import '../../domain/pantauan_regu.dart';
import '../../domain/ringkasan_regu.dart';
import '../pengendali_polling.dart';
import '../providers/regu_provider.dart';
import '../widgets/bagian_serahkan_regu.dart';
import '../widgets/komponen_regu.dart';

/// Rekap gabungan regu (K-34, K-36, A-108 + desain 2026-12-08): SATU layar rekap malam
/// ini — kepala regu (total kelompok, sisa rumah, status serahan), blok per petugas
/// (jam absen, kehadiran, rumah yang ia tarik, subtotalnya), rumah belum ditarik, dan
/// bagian "Tugas saya" di kaki. Diperbarui otomatis tiap ±15 detik hanya selama layar
/// terbuka & aplikasi di depan. Offline → data terakhir dari cache, digabung dengan
/// pencatatan lokal milik sendiri.
class ReguScreen extends ConsumerStatefulWidget {
  const ReguScreen({super.key, required this.tugasId, this.modePantau});

  final String tugasId;

  /// Mode pantau ketua zona (Kunci Zona, 2026-12-09): diisi → layar hanya-lihat untuk
  /// malam (periode + tanggal) ini, data dari endpoint pantauan, tanpa tombol aksi,
  /// tanpa gabungan data lokal, dan tanpa bagian "Tugas saya". Null → mode regu biasa.
  final ModePantauRegu? modePantau;

  bool get pantau => modePantau != null;

  @override
  ConsumerState<ReguScreen> createState() => _ReguScreenState();
}

class _ReguScreenState extends ConsumerState<ReguScreen> {
  late final PengendaliPolling _polling;
  late final AppLifecycleListener _siklus;
  HasilRegu? _hasil;
  Object? _galat;
  bool _memuat = false;

  @override
  void initState() {
    super.initState();
    _polling = PengendaliPolling(muat: _muat);
    _siklus = AppLifecycleListener(
      onStateChange: (s) {
        if (s == AppLifecycleState.resumed) {
          _polling.mulai();
        } else if (s == AppLifecycleState.hidden || s == AppLifecycleState.paused) {
          _polling.jeda();
        }
      },
    );
    WidgetsBinding.instance.addPostFrameCallback((_) {
      if (mounted) _polling.mulai();
    });
  }

  @override
  void dispose() {
    _polling.tutup();
    _siklus.dispose();
    super.dispose();
  }

  Future<void> _muat() async {
    if (!mounted) return;
    setState(() => _memuat = true);
    try {
      final repo = ref.read(reguRepositoryProvider);
      final hasil = widget.modePantau != null
          ? await repo.muatPantauanDetail(widget.modePantau!)
          : await repo.muat(widget.tugasId);
      if (!mounted) return;
      setState(() {
        _hasil = hasil;
        _galat = null;
      });
    } on Object catch (e) {
      if (!mounted) return;
      setState(() => _galat = e);
    } finally {
      if (mounted) setState(() => _memuat = false);
    }
  }

  @override
  Widget build(BuildContext context) {
    // Mode pantau: data lokal gabung TIDAK diterapkan (tugasSayaId null di server).
    final lokal = widget.pantau ? null : ref.watch(dataLokalReguProvider(widget.tugasId)).value;
    final hasil = _hasil;
    final regu = hasil == null || lokal == null
        ? hasil?.regu
        : hasil.regu.gabungLokal(lokal.pencatatanSaya, rumahLokal: lokal.rumah);

    return Scaffold(
      appBar: AppBar(
        title: const Text('Rekap Regu'),
        actions: [
          IconButton(
            tooltip: 'Segarkan',
            onPressed: _memuat ? null : () => _polling.segarkan(),
            icon: const Icon(Icons.refresh),
          ),
        ],
      ),
      body: RefreshIndicator(
        onRefresh: _polling.segarkan,
        child: regu == null ? _tanpaData(widget.pantau ? null : lokal) : _isi(hasil!, regu),
      ),
    );
  }

  Widget _tanpaData(DataLokalRegu? lokal) {
    final teks = Theme.of(context).textTheme;
    final galat = _galat;
    final pesan = galat == null
        ? null
        : galat is GalatJaringan
        ? 'Belum ada data regu di HP dan server tidak dapat dihubungi. ${galat.pesan}'
        : galat is GalatServer && galat.status == 404
        ? 'Data regu untuk tugas ini tidak ditemukan.'
        : 'Gagal memuat data regu: $galat';
    final rekap = lokal == null ? null : RekapTugas.hitung(lokal.pencatatanSaya);
    return ListView(
      physics: const AlwaysScrollableScrollPhysics(),
      padding: const EdgeInsets.all(16),
      children: [
        if (pesan == null) const Center(child: CircularProgressIndicator()) else Spanduk(pesan, galat: true),
        if (rekap != null && pesan != null) ...[
          const SizedBox(height: 16),
          Card(
            child: Padding(
              padding: const EdgeInsets.all(16),
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  Text('Uang saya (dari HP)', style: teks.titleMedium),
                  Text(
                    Format.rupiah(rekap.totalDiterima),
                    style: teks.displaySmall?.copyWith(fontWeight: FontWeight.bold),
                  ),
                  Text('${rekap.jumlahRumah} rumah'),
                ],
              ),
            ),
          ),
        ],
      ],
    );
  }

  Widget _isi(HasilRegu hasil, RingkasanRegu regu) {
    final teks = Theme.of(context).textTheme;
    final skema = Theme.of(context).colorScheme;
    final konflik = regu.rumah.where((r) => r.adaKonflik).length;
    final belum = regu.rumahBelumDitarik;
    final petugasSaya = regu.anggotaSaya?.petugas.id;

    return ListView(
      physics: const AlwaysScrollableScrollPhysics(),
      padding: const EdgeInsets.fromLTRB(16, 16, 16, 32),
      children: [
        if (widget.pantau) ...[
          const Spanduk('Mode pantau — hanya lihat', ikon: Icons.visibility_outlined),
          const SizedBox(height: 12),
        ],
        Row(
          children: [
            Expanded(
              child: Text(regu.nama, style: teks.headlineSmall?.copyWith(fontWeight: FontWeight.bold)),
            ),
            Lencana(StatusRegu.label(regu.status), warna: warnaStatusRegu(context, regu.status)),
          ],
        ),
        if (regu.tanggalTugas.isNotEmpty)
          Text(
            [
              Format.tanggal(regu.tanggalTugas),
              if (regu.periodeKode != null) 'Periode ${regu.periodeKode}',
            ].join(' · '),
            style: teks.bodyLarge,
          ),
        const SizedBox(height: 8),
        LabelPembaruanRegu(hasil, memuat: _memuat),
        if (_galat != null && !hasil.dariCache) ...[
          const SizedBox(height: 8),
          Spanduk('Pembaruan terakhir gagal: $_galat', galat: true),
        ],
        const SizedBox(height: 12),
        KartuTotalRegu(regu),
        const SizedBox(height: 8),
        ProgresRumahRegu(regu),
        if (konflik > 0 || regu.ringkasan.jumlahKonflik > 0) ...[
          const SizedBox(height: 8),
          Spanduk(
            'Ada ${konflik > 0 ? konflik : regu.ringkasan.jumlahKonflik} rumah/pencatatan KONFLIK '
            '(dicatat lebih dari satu kali). Admin yang memutuskan; konflik tidak dihitung ke total.',
            galat: true,
          ),
        ],
        if (!widget.pantau) ...[
          const SizedBox(height: 12),
          BagianSerahkanRegu(regu: regu, tugasId: widget.tugasId, onBerubah: _muat),
        ],
        const SizedBox(height: 16),
        Text('Anggota regu', style: teks.titleLarge),
        const SizedBox(height: 8),
        if (regu.anggota.isEmpty)
          const Spanduk('Regu ini belum memiliki anggota.')
        else
          for (final a in regu.anggotaTerurut) ...[
            BlokAnggotaRekap(anggota: a, rumah: regu.rumahOleh(a.petugas.id), saya: a.tugasId == regu.tugasSayaId),
            const SizedBox(height: 8),
          ],
        if (belum.isNotEmpty) ...[
          const SizedBox(height: 8),
          Text('Belum ditarik (${belum.length})', style: teks.titleLarge),
          const SizedBox(height: 8),
          for (final r in belum) ...[BarisRumahRegu(r, tugasSayaPetugasId: petugasSaya), const SizedBox(height: 8)],
        ],
        if (!widget.pantau) ...[const SizedBox(height: 8), BagianTugasSaya(tugasId: widget.tugasId)],
        if (regu.anggota.isNotEmpty && !widget.pantau)
          Padding(
            padding: const EdgeInsets.only(top: 12),
            child: Text(
              'Blok Anda selalu di atas. Angka per petugas hanya rincian — angka resmi regu adalah total kelompok.',
              style: teks.bodySmall?.copyWith(color: skema.outline),
            ),
          ),
      ],
    );
  }
}
