import '../../../core/security/kredensial.dart';

/// Status sesi aplikasi.
sealed class Sesi {
  const Sesi();
}

class SesiMemuat extends Sesi {
  const SesiMemuat();
}

/// Belum login atau sesi berakhir. Outbox TIDAK dihapus (docs/04 §3.7).
class SesiBelumLogin extends Sesi {
  const SesiBelumLogin({this.pesan, this.usernameTerakhir});

  final String? pesan;
  final String? usernameTerakhir;
}

/// Login pertama: wajib ganti password sebelum memakai fitur lain (A-60).
class SesiWajibGantiPassword extends Sesi {
  const SesiWajibGantiPassword(this.profil);
  final ProfilPengguna profil;
}

class SesiAktif extends Sesi {
  const SesiAktif(this.profil);
  final ProfilPengguna profil;
}
