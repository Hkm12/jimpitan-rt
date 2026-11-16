import 'package:flutter_riverpod/flutter_riverpod.dart';

import '../../../../core/providers.dart';
import '../../data/pencatatan_repository.dart';

final pencatatanRepositoryProvider = Provider<PencatatanRepository>(
  (ref) => PencatatanRepository(
    db: ref.watch(databaseProvider),
    jam: ref.watch(jamProvider),
    pembuatId: ref.watch(pembuatIdProvider),
  ),
);
