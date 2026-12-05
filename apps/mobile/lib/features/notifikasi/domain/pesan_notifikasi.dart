/// Isi data notifikasi push yang diterima aplikasi (payload `data` FCM dari backend).
///
/// Backend (PemberitahuJadwal) mengirim: jenis=jadwal, jadwal_id, tugas_id, tanggal_tugas.
class PesanNotifikasi {
  const PesanNotifikasi({required this.jenis, this.jadwalId, this.tugasId, this.tanggalTugas});

  factory PesanNotifikasi.dariData(Map<String, dynamic> data) => PesanNotifikasi(
    jenis: data['jenis']?.toString() ?? '',
    jadwalId: data['jadwal_id']?.toString(),
    tugasId: data['tugas_id']?.toString(),
    tanggalTugas: data['tanggal_tugas']?.toString(),
  );

  final String jenis;
  final String? jadwalId;
  final String? tugasId;

  /// Tanggal tugas `YYYY-MM-DD`.
  final String? tanggalTugas;

  /// Notifikasi jadwal yang bisa dibuka ke rekap tugas terkait.
  bool get bisaDibuka => jenis == 'jadwal' && tugasId != null;
}
