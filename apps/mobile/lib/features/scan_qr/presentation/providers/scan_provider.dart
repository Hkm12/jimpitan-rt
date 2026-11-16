import 'package:flutter_riverpod/flutter_riverpod.dart';

import '../../../../core/providers.dart';
import '../../data/pencocok_qr.dart';

final pencocokQrProvider = Provider<PencocokQr>((ref) => PencocokQr(ref.watch(databaseProvider)));
