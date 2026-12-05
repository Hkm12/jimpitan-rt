import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';

import '../../../../core/ui/komponen.dart';
import '../../../../core/utils/format.dart';
import '../../../pencatatan/domain/aturan_pencatatan.dart';
import '../../../pencatatan/presentation/alur_pencatatan.dart';
import '../../domain/rumah_dengan_status.dart';
import '../providers/rumah_provider.dart';

/// AP-06: daftar rumah aktif dengan pencarian, filter zona, dan penanda sudah/belum dicatat.
/// Mengetuk rumah membuka input manual (tanpa QR, catatan wajib).
class DaftarRumahScreen extends ConsumerStatefulWidget {
  const DaftarRumahScreen({super.key});

  @override
  ConsumerState<DaftarRumahScreen> createState() => _DaftarRumahScreenState();
}

class _DaftarRumahScreenState extends ConsumerState<DaftarRumahScreen> {
  final _cari = TextEditingController();
  String? _zonaId;
  bool _hanyaBelum = false;

  @override
  void dispose() {
    _cari.dispose();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) {
    final daftar = ref.watch(daftarRumahProvider);
    final zona = ref.watch(daftarZonaProvider).value ?? const [];
    return Column(
      children: [
        Padding(
          padding: const EdgeInsets.fromLTRB(16, 16, 16, 8),
          child: TextField(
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
        ),
        SizedBox(
          height: 56,
          child: ListView(
            scrollDirection: Axis.horizontal,
            padding: const EdgeInsets.symmetric(horizontal: 16),
            children: [
              FilterChip(
                label: const Text('Belum dicatat'),
                selected: _hanyaBelum,
                onSelected: (v) => setState(() => _hanyaBelum = v),
              ),
              const SizedBox(width: 8),
              ChoiceChip(
                label: const Text('Semua zona'),
                selected: _zonaId == null,
                onSelected: (_) => setState(() => _zonaId = null),
              ),
              for (final z in zona) ...[
                const SizedBox(width: 8),
                ChoiceChip(
                  label: Text(z.nama),
                  selected: _zonaId == z.id,
                  onSelected: (_) => setState(() => _zonaId = z.id),
                ),
              ],
            ],
          ),
        ),
        Expanded(
          child: switch (daftar) {
            AsyncData(:final value) => _daftar(value),
            AsyncError(:final error) => GalatMuat(error),
            _ => const Center(child: CircularProgressIndicator()),
          },
        ),
      ],
    );
  }

  Widget _daftar(List<RumahDenganStatus> semua) {
    final hasil = semua
        .where((r) => _zonaId == null || r.rumah.zonaId == _zonaId)
        .where((r) => !_hanyaBelum || r.status == StatusCatatRumah.belum)
        .where((r) => r.cocok(_cari.text))
        .toList();
    final belum = semua.where((r) => r.status == StatusCatatRumah.belum).length;
    if (semua.isEmpty) {
      return const Padding(
        padding: EdgeInsets.all(16),
        child: Spanduk('Belum ada data rumah di HP. Lakukan sinkronisasi saat online.'),
      );
    }
    return ListView.separated(
      padding: const EdgeInsets.fromLTRB(16, 0, 16, 24),
      itemCount: hasil.length + 1,
      separatorBuilder: (_, _) => const SizedBox(height: 8),
      itemBuilder: (context, i) {
        if (i == 0) {
          return Text('${hasil.length} rumah ditampilkan · $belum belum dicatat periode ini');
        }
        return _KartuRumah(hasil[i - 1]);
      },
    );
  }
}

class _KartuRumah extends ConsumerWidget {
  const _KartuRumah(this.item);
  final RumahDenganStatus item;

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final skema = Theme.of(context).colorScheme;
    final r = item.rumah;
    final warna = switch (item.status) {
      StatusCatatRumah.belum => skema.outline,
      StatusCatatRumah.sudahSaya => skema.primary,
      StatusCatatRumah.sudahLain => skema.secondary,
      StatusCatatRumah.konflik => skema.error,
    };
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
                if (item.zonaNama != null) item.zonaNama!,
                Format.rupiah(r.nominalDefault),
                if (r.statusHunian == 'kosong') 'kosong',
              ].join(' · '),
            ),
            const SizedBox(height: 6),
            Wrap(
              spacing: 6,
              runSpacing: 6,
              children: [
                Lencana(
                  item.labelStatus,
                  warna: warna,
                  ikon: item.status == StatusCatatRumah.belum ? Icons.radio_button_unchecked : Icons.check_circle,
                ),
                if (item.lunas?.lunas == true)
                  Lencana(
                    'Lunas ${item.lunas!.namaBulan}',
                    warna: Theme.of(context).brightness == Brightness.dark
                        ? const Color(0xFF81C784)
                        : const Color(0xFF2E7D32),
                    ikon: Icons.verified,
                  ),
              ],
            ),
          ],
        ),
        trailing: const Icon(Icons.edit_note, size: 30),
        onTap: () => bukaPencatatanRumah(context, ref, rumah: r, metode: MetodeInput.manual),
      ),
    );
  }
}
