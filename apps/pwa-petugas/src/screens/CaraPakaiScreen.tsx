import { Kartu, Tombol } from '@/components/ui';

/**
 * Cara Pakai (desain 2026-12-08) — port PERSIS `CaraPakaiScreen` Android:
 * panduan ringkas 4 langkah + kartu kehadiran & sinkronisasi, agar petugas
 * baru bisa belajar tanpa diajari lisan berulang kali.
 */
const LANGKAH: { judul: string; isi: string }[] = [
  {
    judul: '1. Absen masuk',
    isi:
      'Begitu tiba untuk bertugas, absen masuk dari kartu jadwal di Beranda. Tanpa absen masuk, ' +
      'pencatatan tidak bisa dilakukan. Absen masuk ditutup setelah regu diserahkan, jadi jangan menunda.',
  },
  {
    judul: '2. Datangi rumah & scan QR',
    isi:
      'Datangi rumah warga lalu pindai stiker QR-nya. Pemindaian hanya dari kamera langsung — foto QR ' +
      'dari galeri tidak bisa dipakai. Tempat gelap? Nyalakan senter di layar pindai. Rumah tanpa QR ' +
      'yang terbaca bisa dicatat manual dari Daftar Rumah, dengan catatan alasannya.',
  },
  {
    judul: '3. Catat nominalnya',
    isi:
      'Isi uang yang diterima, atau pakai tombol preset kelipatan Rp2.000. Rumah kosong atau tidak ada ' +
      'orang: pilih "Kosong (Rp 0)" supaya rumah tetap tercatat sudah didatangi. Salah catat? Ubah ' +
      'atau batalkan dari menu Riwayat — selama regu belum diserahkan.',
  },
  {
    judul: '4. Serahkan bersama regu',
    isi:
      'Setelah semua rumah selesai ditarik dan semua anggota sudah absen pulang, SATU anggota menekan ' +
      '"Serahkan Regu" di layar Rekap Regu — tugas seluruh anggota terkirim sekaligus. Uang diserahkan ' +
      'bersama saat kumpul di rumah bendahara. Boleh sekalian foto bersama regu sebagai dokumentasi ' +
      '(opsional, bisa dilewati).',
  },
];

export function CaraPakaiScreen({ onKembali }: { onKembali: () => void }) {
  return (
    <div className="layar-masuk space-y-3">
      <button
        type="button"
        onClick={onKembali}
        className="min-h-[44px] text-base font-semibold text-brand-700"
      >
        ← Kembali
      </button>

      {LANGKAH.map((l) => (
        <Kartu key={l.judul}>
          <h2 className="text-lg font-bold text-slate-900">{l.judul}</h2>
          <p className="mt-1 text-base text-slate-700">{l.isi}</p>
        </Kartu>
      ))}

      <Kartu>
        <h2 className="text-lg font-bold text-slate-900">Soal kehadiran</h2>
        <p className="mt-1 text-base text-slate-700">
          Kehadiran dihitung dari absen masuk DAN minimal menarik 1 rumah malam itu. Bila Anda hadir
          tetapi malam itu tidak menarik satu rumah pun, sampaikan ke bendahara saat kumpul setor —
          bendahara yang mengonfirmasi kehadiran Anda di sistem.
        </p>
        <h2 className="mt-4 text-lg font-bold text-slate-900">Soal sinkronisasi</h2>
        <p className="mt-1 text-base text-slate-700">
          Tulisan "Tertunda" artinya catatan masih tersimpan di HP dan akan terkirim otomatis begitu
          ada internet. "Terkirim" artinya sudah diterima server. Jangan hapus aplikasi selama masih
          ada yang tertunda.
        </p>
      </Kartu>

      <Tombol varian="biasa" onClick={onKembali}>
        Kembali
      </Tombol>
    </div>
  );
}
