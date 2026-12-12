import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:intl/intl.dart';

import '../../../../core/network/galat_api.dart';
import '../../../../core/ui/komponen.dart';
import '../../../../core/utils/format.dart';
import '../../domain/zona_saya.dart';
import '../providers/zona_saya_provider.dart';
import '../screens/detail_rumah_zona_screen.dart';
import 'keterangan_tunggakan.dart';

/// Tampilan "Zona Saya" pada tab Rumah (desain 2026-12-08): semua rumah di zona regu
/// sendiri dengan posisi bulanan RESMI (sudah diverifikasi Admin) — untuk menjawab
/// pertanyaan warga di depan rumahnya. Diambil dari server saat dibuka; bukan realtime.
class ZonaSayaView extends ConsumerStatefulWidget {
  const ZonaSayaView({super.key});

  @override
  ConsumerState<ZonaSayaView> createState() => _ZonaSayaViewState();
}

class _ZonaSayaViewState extends ConsumerState<ZonaSayaView> {
  final _cari = TextEditingController();

  @override
  void dispose() {
    _cari.dispose();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) {
    final data = ref.watch(zonaSayaProvider);
    return switch (data) {
      AsyncData(:final value) => _isi(value),
      AsyncError(:final error) => Padding(
        padding: const EdgeInsets.all(16),
        child: Spanduk(
          error is GalatJaringan
              ? 'Zona Saya memerlukan koneksi internet. ${error.pesan}'
              : 'Gagal memuat Zona Saya: $error',
          galat: true,
        ),
      ),
      _ => const Center(child: CircularProgressIndicator()),
    };
  }

  Widget _isi(ZonaSayaData d) {
    final teks = Theme.of(context).textTheme;
    final skema = Theme.of(context).colorScheme;
    if (!d.punyaZona) {
      return const Padding(
        padding: EdgeInsets.all(16),
        child: Spanduk('Anda belum memiliki zona tugas. Zona Saya tampil setelah Anda terjadwal dalam sebuah regu.'),
      );
    }
    final hasil = saringRumahZona(d.rumah, _cari.text);
    final namaBulan = DateFormat('MMMM y', 'id_ID').format(DateTime(d.tahun, d.bulan));
    return RefreshIndicator(
      onRefresh: () async => ref.invalidate(zonaSayaProvider),
      child: ListView(
        padding: const EdgeInsets.fromLTRB(16, 16, 16, 24),
        children: [
          Card(
            color: skema.primaryContainer,
            child: Padding(
              padding: const EdgeInsets.all(16),
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  Text(
                    'Zona ${d.zonaNama} · $namaBulan',
                    style: teks.titleMedium?.copyWith(color: skema.onPrimaryContainer, fontWeight: FontWeight.bold),
                  ),
                  const SizedBox(height: 4),
                  Text(
                    '${d.ringkasan.jumlahLunas} dari ${d.ringkasan.totalRumah} rumah LUNAS · '
                    'terkumpul ${Format.rupiah(d.ringkasan.totalTerkumpul)}',
                    style: teks.bodyLarge?.copyWith(color: skema.onPrimaryContainer),
                  ),
                  Text(
                    'Target per rumah ${Format.rupiah(d.target)}',
                    style: teks.bodyMedium?.copyWith(color: skema.onPrimaryContainer),
                  ),
                ],
              ),
            ),
          ),
          const SizedBox(height: 8),
          Spanduk(
            d.dataResmiSampai == null
                ? 'Belum ada penarikan terverifikasi di zona ini.'
                : 'Data resmi s.d. penarikan ${Format.tanggal(d.dataResmiSampai!)} yang sudah diverifikasi. '
                      'Penarikan yang belum diverifikasi Admin belum termasuk di sini.',
            ikon: Icons.verified_outlined,
          ),
          const SizedBox(height: 12),
          TextField(
            controller: _cari,
            decoration: InputDecoration(
              prefixIcon: const Icon(Icons.search),
              hintText: 'Cari kode, nama, atau alamat',
              suffixIcon: _cari.text.isEmpty
                  ? null
                  : IconButton(
                      tooltip: 'Hapus pencarian',
                      icon: const Icon(Icons.clear),
                      onPressed: () => setState(_cari.clear),
                    ),
            ),
            onChanged: (_) => setState(() {}),
          ),
          const SizedBox(height: 8),
          if (hasil.isEmpty)
            Padding(
              padding: const EdgeInsets.symmetric(vertical: 16),
              child: Text('Tidak ada rumah yang cocok.', style: TextStyle(color: skema.outline)),
            )
          else
            for (final r in hasil) ...[_KartuRumahZona(r), const SizedBox(height: 8)],
        ],
      ),
    );
  }
}

class _KartuRumahZona extends StatelessWidget {
  const _KartuRumahZona(this.r);
  final RumahZonaSaya r;

  @override
  Widget build(BuildContext context) {
    final skema = Theme.of(context).colorScheme;
    final warnaLunas = Theme.of(context).brightness == Brightness.dark
        ? const Color(0xFF81C784)
        : const Color(0xFF2E7D32);
    return Card(
      child: ListTile(
        contentPadding: const EdgeInsets.symmetric(horizontal: 16, vertical: 4),
        title: Text(
          '${r.kodeRumah}${r.namaKepalaKeluarga == null ? '' : ' · ${r.namaKepalaKeluarga}'}',
          style: const TextStyle(fontWeight: FontWeight.bold, fontSize: 17),
        ),
        subtitle: Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            Text(
              [
                if (r.alamat != null) r.alamat!,
                'terbayar ${Format.rupiah(r.total)} dari ${Format.rupiah(r.target)}',
              ].join(' · '),
            ),
            const SizedBox(height: 6),
            if (r.lunas)
              Lencana(
                r.status == 'lunas_terverifikasi' ? 'LUNAS — disahkan Admin' : 'LUNAS',
                warna: warnaLunas,
                ikon: Icons.verified,
              )
            else
              Lencana('Kurang ${Format.rupiah(r.kurang)}', warna: skema.error, ikon: Icons.schedule),
            KeteranganTunggakan(r.keterangan),
          ],
        ),
        trailing: const Icon(Icons.chevron_right, size: 30),
        onTap: () =>
            Navigator.of(context).push(MaterialPageRoute<void>(builder: (_) => DetailRumahZonaScreen(rumahId: r.id))),
      ),
    );
  }
}
