import 'dart:async';

import 'package:flutter/material.dart';
import 'package:flutter/services.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';

import '../../../../core/database/app_database.dart';
import '../../../../core/ui/komponen.dart';
import '../../../../core/ui/umpan_balik.dart';
import '../../../../core/utils/format.dart';
import '../../../lunas_bulanan/domain/status_lunas.dart';
import '../../../lunas_bulanan/presentation/providers/lunas_provider.dart';
import '../../../lunas_bulanan/presentation/widgets/banner_lunas.dart';
import '../../../scan_qr/presentation/screens/scan_qr_screen.dart';
import '../../../sinkronisasi/presentation/providers/sinkron_provider.dart';
import '../../data/pencatatan_repository.dart';
import '../../domain/aturan_pencatatan.dart';
import '../providers/pencatatan_provider.dart';

/// AP-05: form pencatatan jimpitan (baru atau ubah).
class FormPencatatanScreen extends ConsumerStatefulWidget {
  const FormPencatatanScreen.baru({
    super.key,
    required String this.tugasId,
    required String this.rumahId,
    required MetodeInput this.metode,
    this.isiQr,
    this.peringatan = const [],
    this.kembaliKePindai = false,
  }) : pencatatanId = null;

  const FormPencatatanScreen.ubah({super.key, required String this.pencatatanId})
    : tugasId = null,
      rumahId = null,
      metode = null,
      isiQr = null,
      peringatan = const [],
      kembaliKePindai = false;

  final String? pencatatanId;
  final String? tugasId;
  final String? rumahId;
  final MetodeInput? metode;
  final String? isiQr;
  final List<String> peringatan;

  /// Alur berangkat dari layar scan (scan QR memakai pushReplacement):
  /// setelah tersimpan, form DIGANTI layar scan baru agar rumah berikutnya
  /// langsung bisa dipindai — bukan pop kembali ke Beranda (koreksi UX
  /// Ilham 2026-12-09 malam). Alur lain (daftar rumah, rekap, ubah) tetap
  /// pop seperti biasa.
  final bool kembaliKePindai;

  @override
  ConsumerState<FormPencatatanScreen> createState() => _FormPencatatanScreenState();
}

class _FormPencatatanScreenState extends ConsumerState<FormPencatatanScreen> {
  final _diterima = TextEditingController();
  final _catatan = TextEditingController();
  RumahLokalData? _rumah;
  PencatatanLokalData? _lama;
  StatusLunasRumah? _lunas;
  late MetodeInput _metode;
  int _tagihan = 0;
  StatusPencatatan? _status;
  bool _memuat = true;
  bool _proses = false;
  String? _galatMuat;
  Map<String, List<String>> _galat = const {};

  bool get _ubah => widget.pencatatanId != null;

  @override
  void initState() {
    super.initState();
    unawaited(_muat());
  }

  @override
  void dispose() {
    _diterima.dispose();
    _catatan.dispose();
    super.dispose();
  }

  Future<void> _muat() async {
    final repo = ref.read(pencatatanRepositoryProvider);
    if (_ubah) {
      final p = await repo.ambil(widget.pencatatanId!);
      if (p == null) return setState(() => _galatMuat = 'Pencatatan tidak ditemukan.');
      final r = await repo.rumah(p.rumahId);
      _lama = p;
      _rumah = r;
      _lunas = await ref.read(lunasRepositoryProvider).untukRumah(p.rumahId);
      _metode = MetodeInput.dariNilai(p.metodeInput ?? MetodeInput.manual.nilai);
      _tagihan = p.pernahTerkirim ? (p.nominalTagihan ?? 0) : (r?.nominalDefault ?? p.nominalTagihan ?? 0);
      _diterima.text = '${p.nominalDiterima ?? 0}';
      _catatan.text = p.catatan ?? '';
      _status = StatusPencatatan.cobaDariNilai(p.status);
    } else {
      final r = await repo.rumah(widget.rumahId!);
      if (r == null) return setState(() => _galatMuat = 'Rumah tidak ditemukan atau sudah tidak aktif.');
      _rumah = r;
      _metode = widget.metode!;
      _tagihan = r.nominalDefault; // A-20: snapshot nominal default
      _diterima.text = '$_tagihan';
      _lunas = await ref.read(lunasRepositoryProvider).untukRumah(r.id);
    }
    _sesuaikanStatus();
    if (mounted) setState(() => _memuat = false);
  }

  int get _nilaiDiterima => Format.uraiRupiah(_diterima.text) ?? 0;

  void _sesuaikanStatus() {
    final pilihan = AturanPencatatan.pilihanStatus(_tagihan, _nilaiDiterima);
    if (_status == null || !pilihan.contains(_status)) {
      _status =
          _nilaiDiterima == 0 && _rumah?.statusHunian == 'kosong' && pilihan.contains(StatusPencatatan.tidakAdaPenghuni)
          ? StatusPencatatan.tidakAdaPenghuni
          : AturanPencatatan.sarankanStatus(_tagihan, _nilaiDiterima);
      if (!pilihan.contains(_status)) _status = pilihan.first;
    }
    _galat = const {};
  }

  void _aturDiterima(int nilai) {
    _diterima.text = '$nilai';
    setState(_sesuaikanStatus);
  }

  Future<void> _simpan() async {
    final status = _status!;
    final galat = AturanPencatatan.periksa(
      status: status,
      tagihan: _tagihan,
      diterima: _nilaiDiterima,
      metode: _metode,
      catatan: _catatan.text,
    );
    if (galat.isNotEmpty) return setState(() => _galat = galat);

    // Rumah sudah lunas bulan ini: pencatatan baru adalah pembayaran bulan depan dan
    // wajib dikonfirmasi dulu agar tidak tercatat tanpa disadari (keputusan Ilham).
    if (!_ubah && AturanLunas.perluKonfirmasiBulanDepan(_lunas, _nilaiDiterima)) {
      final ya = await konfirmasi(
        context,
        judul: 'Catat untuk bulan depan?',
        isi: AturanLunas.isiKonfirmasiBulanDepan(_lunas!, _nilaiDiterima),
        ya: 'Catat',
      );
      if (!ya || !mounted) return;
    }

    setState(() => _proses = true);
    final repo = ref.read(pencatatanRepositoryProvider);
    try {
      if (_ubah) {
        await repo.ubah(_lama!.id, nominalDiterima: _nilaiDiterima, status: status, catatan: _catatan.text);
      } else {
        await repo.simpanBaru(
          tugasId: widget.tugasId!,
          rumahId: _rumah!.id,
          nominalDiterima: _nilaiDiterima,
          status: status,
          metode: _metode,
          qrToken: widget.isiQr,
          catatan: _catatan.text,
        );
      }
      // Push segera (debounce) agar regu & Admin cepat melihat; bila offline, data aman di outbox.
      ref.read(pemicuPushSegeraProvider).picu();
      if (!mounted) return;
      // Momen kunci (aturan Ilham): bunyi sukses hanya saat catatan tersimpan.
      unawaited(UmpanBalikSukses.bunyikan());
      if (widget.kembaliKePindai) {
        // Alur scan (koreksi UX Ilham 2026-12-09 malam): form diganti layar
        // scan baru — petugas langsung bisa memindai rumah berikutnya tanpa
        // mampir Beranda. Catatan kecil "Terakhir tersimpan: …" di layar
        // scan menjadi penanda catatan ini sudah masuk (pengganti SnackBar
        // untuk alur ini).
        Navigator.of(context).pushReplacement(
          MaterialPageRoute<void>(
            builder: (_) => ScanQrScreen(catatanTerakhirKode: _rumah?.kodeRumah),
          ),
        );
      } else {
        tampilkanPesan(context, 'Pencatatan ${_rumah?.kodeRumah ?? ''} tersimpan. Dikirim otomatis saat online.');
        Navigator.of(context).pop();
      }
    } on GalatPencatatan catch (g) {
      setState(
        () => _galat = g.perField.isEmpty
            ? {
                'umum': [g.pesan],
              }
            : g.perField,
      );
    } finally {
      if (mounted) setState(() => _proses = false);
    }
  }

  @override
  Widget build(BuildContext context) {
    final judul = _ubah ? 'Ubah Pencatatan' : 'Catat Jimpitan';
    if (_memuat) {
      return Scaffold(
        appBar: AppBar(title: Text(judul)),
        body: _galatMuat != null
            ? Padding(padding: const EdgeInsets.all(16), child: Spanduk(_galatMuat!, galat: true))
            : const Center(child: CircularProgressIndicator()),
      );
    }
    final r = _rumah;
    final teks = Theme.of(context).textTheme;
    final pilihan = AturanPencatatan.pilihanStatus(_tagihan, _nilaiDiterima);
    final catatanWajib = AturanPencatatan.catatanWajib(
      status: _status!,
      tagihan: _tagihan,
      diterima: _nilaiDiterima,
      metode: _metode,
    );

    return Scaffold(
      appBar: AppBar(title: Text(judul)),
      body: ListView(
        padding: const EdgeInsets.all(16),
        children: [
          for (final p in widget.peringatan) ...[Spanduk(p, ikon: Icons.warning_amber), const SizedBox(height: 8)],
          if (_lama?.pesanSync != null) ...[Spanduk(_lama!.pesanSync!, galat: true), const SizedBox(height: 8)],
          Card(
            child: Padding(
              padding: const EdgeInsets.all(16),
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  Row(
                    children: [
                      Expanded(
                        child: Text(
                          r?.kodeRumah ?? '-',
                          style: teks.headlineSmall?.copyWith(fontWeight: FontWeight.bold),
                        ),
                      ),
                      Lencana(_metode.label, ikon: _metode == MetodeInput.scanQr ? Icons.qr_code : Icons.edit_note),
                    ],
                  ),
                  if (r?.namaKepalaKeluarga != null) Text(r!.namaKepalaKeluarga!, style: teks.titleMedium),
                  if (r?.alamat != null) Text([r!.alamat!, if (r.nomorRumah != null) 'No. ${r.nomorRumah}'].join(' ')),
                  if (r?.statusHunian == 'kosong') const Text('Status hunian: kosong'),
                  const Divider(height: 24),
                  Text('Tagihan', style: teks.labelLarge),
                  Text(Format.rupiah(_tagihan), style: teks.headlineMedium),
                ],
              ),
            ),
          ),
          if (_lunas != null) ...[const SizedBox(height: 16), BannerLunas(_lunas!)],
          const SizedBox(height: 16),
          TextField(
            controller: _diterima,
            keyboardType: TextInputType.number,
            inputFormatters: [FilteringTextInputFormatter.digitsOnly, LengthLimitingTextInputFormatter(8)],
            style: teks.headlineSmall,
            decoration: const InputDecoration(labelText: 'Nominal diterima (Rp)', prefixText: 'Rp '),
            onChanged: (_) => setState(_sesuaikanStatus),
          ),
          const SizedBox(height: 8),
          // Preset nominal (aturan Ilham 2026-12-08): kelipatan Rp2.000 + Kosong.
          // Kolom nominal tetap bisa diisi bebas di atas.
          Wrap(
            spacing: 8,
            runSpacing: 8,
            children: [
              for (final n in const [2000, 4000, 6000, 8000, 10000])
                OutlinedButton(onPressed: () => _aturDiterima(n), child: Text(Format.rupiah(n))),
              OutlinedButton(onPressed: () => _aturDiterima(_tagihan), child: const Text('Sesuai tagihan')),
              OutlinedButton(onPressed: () => _aturDiterima(0), child: const Text('Kosong (Rp 0)')),
            ],
          ),
          const SizedBox(height: 16),
          Text('Status', style: teks.titleMedium),
          const SizedBox(height: 8),
          Wrap(
            spacing: 8,
            runSpacing: 8,
            children: [
              for (final s in pilihan)
                ChoiceChip(
                  label: Padding(
                    padding: const EdgeInsets.all(6),
                    child: Text(s.label, style: const TextStyle(fontSize: 16)),
                  ),
                  selected: _status == s,
                  onSelected: (_) => setState(() {
                    _status = s;
                    _galat = const {};
                  }),
                ),
            ],
          ),
          if (_galat['status'] != null) ...[const SizedBox(height: 8), Spanduk(_galat['status']!.first, galat: true)],
          const SizedBox(height: 16),
          TextField(
            controller: _catatan,
            maxLines: 3,
            maxLength: 1000,
            decoration: InputDecoration(
              labelText: catatanWajib ? 'Catatan (wajib)' : 'Catatan (opsional)',
              helperText: _metode == MetodeInput.manual
                  ? 'Jelaskan alasan tanpa scan QR (mis. stiker QR rusak/hilang).'
                  : (catatanWajib ? 'Jelaskan mengapa nominal berbeda dari tagihan.' : null),
              errorText: _galat['catatan']?.first,
            ),
            onChanged: (_) {
              if (_galat.isNotEmpty) setState(() => _galat = const {});
            },
          ),
          if (_galat['umum'] != null) ...[const SizedBox(height: 8), Spanduk(_galat['umum']!.first, galat: true)],
          const SizedBox(height: 16),
          FilledButton.icon(
            onPressed: _proses ? null : _simpan,
            icon: const Icon(Icons.save),
            label: Text(
              _proses
                  ? 'Menyimpan…'
                  : AturanLunas.labelTombolSimpan(_lunas, ubah: _ubah, nominalDiterima: _nilaiDiterima),
            ),
          ),
        ],
      ),
    );
  }
}
