import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';

import '../../../../core/network/galat_api.dart';
import '../../../../core/ui/komponen.dart';
import '../../../../core/utils/format.dart';
import '../../../rekap_tugas/domain/rekap_tugas.dart';
import '../../data/regu_repository.dart';
import '../../domain/ringkasan_regu.dart';
import '../pengendali_polling.dart';
import '../providers/regu_provider.dart';
import '../widgets/bagian_serahkan_regu.dart';
import '../widgets/komponen_regu.dart';

/// "Regu Saya" (K-34, K-36, A-108): anggota, total uang regu, rumah sudah/belum ditarik beserta
/// pencatatnya. Diperbarui otomatis tiap ±15 detik hanya selama layar terbuka & aplikasi di
/// depan. Offline → data terakhir dari cache, digabung dengan pencatatan lokal milik sendiri.
class ReguScreen extends ConsumerStatefulWidget {
  const ReguScreen({super.key, required this.tugasId});

  final String tugasId;

  @override
  ConsumerState<ReguScreen> createState() => _ReguScreenState();
}

class _ReguScreenState extends ConsumerState<ReguScreen> {
  late final PengendaliPolling _polling;
  late final AppLifecycleListener _siklus;
  final _cari = TextEditingController();
  HasilRegu? _hasil;
  Object? _galat;
  bool _memuat = false;
  FilterRumahRegu _filter = FilterRumahRegu.semua;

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
    _cari.dispose();
    super.dispose();
  }

  Future<void> _muat() async {
    if (!mounted) return;
    setState(() => _memuat = true);
    try {
      final hasil = await ref.read(reguRepositoryProvider).muat(widget.tugasId);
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
    final lokal = ref.watch(dataLokalReguProvider(widget.tugasId)).value;
    final hasil = _hasil;
    final regu = hasil == null || lokal == null
        ? hasil?.regu
        : hasil.regu.gabungLokal(lokal.pencatatanSaya, rumahLokal: lokal.rumah);

    return Scaffold(
      appBar: AppBar(
        title: const Text('Regu Saya'),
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
        child: regu == null ? _tanpaData(lokal) : _isi(hasil!, regu),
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
    final rumah = saringRumahRegu(regu.rumah, _filter, _cari.text);
    final jumlah = {
      FilterRumahRegu.semua: regu.rumah.length,
      FilterRumahRegu.belum: regu.ringkasan.belumDitarik,
      FilterRumahRegu.sudah: regu.ringkasan.sudahDitarik,
    };
    final konflik = regu.rumah.where((r) => r.adaKonflik).length;
    final petugasSaya = regu.anggotaSaya?.petugas.id;

    final kepala = <Widget>[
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
          [Format.tanggal(regu.tanggalTugas), if (regu.periodeKode != null) 'Periode ${regu.periodeKode}'].join(' · '),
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
      const SizedBox(height: 12),
      BagianSerahkanRegu(regu: regu, tugasId: widget.tugasId, onBerubah: _muat),
      const SizedBox(height: 16),
      Text('Anggota (${regu.anggota.length})', style: teks.titleLarge),
      const SizedBox(height: 8),
      DaftarAnggotaRegu(regu),
      const SizedBox(height: 16),
      Text('Rumah', style: teks.titleLarge),
      const SizedBox(height: 8),
      Wrap(
        spacing: 8,
        runSpacing: 8,
        children: [
          for (final f in FilterRumahRegu.values)
            ChoiceChip(
              label: Text('${f.label} (${jumlah[f]})'),
              selected: _filter == f,
              onSelected: (_) => setState(() => _filter = f),
            ),
        ],
      ),
      const SizedBox(height: 8),
      TextField(
        controller: _cari,
        decoration: const InputDecoration(prefixIcon: Icon(Icons.search), hintText: 'Cari rumah atau nama petugas'),
        onChanged: (_) => setState(() {}),
      ),
      const SizedBox(height: 8),
      if (rumah.isEmpty)
        Padding(
          padding: const EdgeInsets.symmetric(vertical: 16),
          child: Text('Tidak ada rumah pada filter ini.', style: TextStyle(color: skema.outline)),
        ),
    ];

    return ListView.builder(
      physics: const AlwaysScrollableScrollPhysics(),
      padding: const EdgeInsets.fromLTRB(16, 16, 16, 32),
      itemCount: kepala.length + rumah.length,
      itemBuilder: (context, i) => i < kepala.length
          ? kepala[i]
          : Padding(
              padding: const EdgeInsets.only(bottom: 8),
              child: BarisRumahRegu(rumah[i - kepala.length], tugasSayaPetugasId: petugasSaya),
            ),
    );
  }
}
