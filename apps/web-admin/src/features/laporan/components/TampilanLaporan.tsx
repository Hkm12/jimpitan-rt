import { DataTable } from '@/components/ui/DataTable';
import { StatusBadge } from '@/components/ui/StatusBadge';
import { LABEL_STATUS } from '@/components/ui/status';
import { formatAngka, formatRupiah, formatSelisih, formatTanggal } from '@/lib/format';
import type { LaporanJimpitan, LaporanKas, LaporanPetugas, LaporanTunggakan } from '../types';
import { KopLaporan, RingkasanLaporan, TandaTangan } from './KopLaporan';

const rentang = (dari: string, sampai: string) => `${formatTanggal(dari)} s.d. ${formatTanggal(sampai)}`;

export function TampilanJimpitan({ d }: { d: LaporanJimpitan }) {
  return (
    <>
      <KopLaporan rt={d.rt} judul={d.judul} subjudul={`${rentang(d.periode.tanggal_mulai, d.periode.tanggal_selesai)} · periode ${d.periode.status}`} />
      <RingkasanLaporan
        item={[
          ['Jumlah rumah', formatAngka(d.ringkasan.jumlah_rumah)],
          ['Tagihan tercatat', formatRupiah(d.ringkasan.total_tagihan_tercatat)],
          ['Total diterima', formatRupiah(d.ringkasan.total_diterima)],
          ['Total kekurangan', formatRupiah(d.ringkasan.total_kekurangan)],
        ]}
      />
      <p className="mb-3 text-xs text-slate-600">
        {Object.entries(d.ringkasan.per_status)
          .map(([s, n]) => `${LABEL_STATUS(s)}: ${n}`)
          .join(' · ')}
      </p>
      <DataTable
        padat
        data={d.baris}
        kunciBaris={(b) => b.kode_rumah}
        kosong="Tidak ada data."
        kolom={[
          { kunci: 'no', judul: 'No', className: 'w-10', isi: (_b, i) => i + 1 },
          { kunci: 'kode', judul: 'Kode', isi: (b) => <span className="font-medium">{b.kode_rumah}</span> },
          { kunci: 'alamat', judul: 'Alamat', isi: (b) => b.alamat },
          { kunci: 'kk', judul: 'Kepala keluarga', isi: (b) => b.nama_kepala_keluarga ?? '-' },
          { kunci: 'tagihan', judul: 'Tagihan', className: 'angka', isi: (b) => formatRupiah(b.nominal_tagihan) },
          { kunci: 'diterima', judul: 'Diterima', className: 'angka', isi: (b) => formatRupiah(b.nominal_diterima) },
          { kunci: 'kurang', judul: 'Kurang', className: 'angka', isi: (b) => (b.kekurangan ? formatRupiah(b.kekurangan) : '-') },
          { kunci: 'status', judul: 'Status', isi: (b) => <StatusBadge status={b.status} /> },
          { kunci: 'petugas', judul: 'Petugas', isi: (b) => b.petugas ?? '-' },
          { kunci: 'catatan', judul: 'Catatan', isi: (b) => <span className="text-xs">{b.catatan ?? ''}</span> },
        ]}
        kaki={
          <tr>
            <td colSpan={4} className="px-3 py-2">
              Total
            </td>
            <td className="angka px-3 py-2">{formatRupiah(d.ringkasan.total_tagihan_tercatat)}</td>
            <td className="angka px-3 py-2">{formatRupiah(d.ringkasan.total_diterima)}</td>
            <td className="angka px-3 py-2">{formatRupiah(d.ringkasan.total_kekurangan)}</td>
            <td colSpan={3} />
          </tr>
        }
      />
      <TandaTangan />
    </>
  );
}

export function TampilanTunggakan({ d }: { d: LaporanTunggakan }) {
  return (
    <>
      <KopLaporan rt={d.rt} judul={d.judul} subjudul={`Periode mulai ${rentang(d.dari, d.sampai)}`} />
      <RingkasanLaporan
        item={[
          ['Rumah menunggak', formatAngka(d.ringkasan.jumlah_rumah)],
          ['Total kekurangan', formatRupiah(d.ringkasan.total_kekurangan)],
        ]}
      />
      <DataTable
        padat
        data={d.baris}
        kunciBaris={(b) => b.kode_rumah}
        kosong="Tidak ada tunggakan pada rentang ini."
        kolom={[
          { kunci: 'no', judul: 'No', className: 'w-10', isi: (_b, i) => i + 1 },
          { kunci: 'kode', judul: 'Kode', isi: (b) => <span className="font-medium">{b.kode_rumah}</span> },
          { kunci: 'alamat', judul: 'Alamat', isi: (b) => b.alamat },
          { kunci: 'kk', judul: 'Kepala keluarga', isi: (b) => b.nama_kepala_keluarga ?? '-' },
          { kunci: 'zona', judul: 'Zona', isi: (b) => b.zona ?? '-' },
          { kunci: 'minggu', judul: 'Minggu kurang', className: 'angka', isi: (b) => formatAngka(b.jumlah_minggu) },
          { kunci: 'belum', judul: 'Belum bayar', className: 'angka', isi: (b) => formatAngka(b.minggu_belum_bayar) },
          { kunci: 'total', judul: 'Total kekurangan', className: 'angka', isi: (b) => <span className="font-semibold">{formatRupiah(b.total_kekurangan)}</span> },
        ]}
        kaki={
          d.baris.length > 0 && (
            <tr>
              <td colSpan={7} className="px-3 py-2">
                Total
              </td>
              <td className="angka px-3 py-2">{formatRupiah(d.ringkasan.total_kekurangan)}</td>
            </tr>
          )
        }
      />
      <TandaTangan />
    </>
  );
}

export function TampilanPetugas({ d }: { d: LaporanPetugas }) {
  const total = (k: 'total_tercatat' | 'uang_diterima_admin' | 'selisih_verifikasi' | 'rumah_dicatat' | 'denda' | 'denda_belum_dibayar') =>
    d.baris.reduce((a, b) => a + (b[k] ?? 0), 0);
  return (
    <>
      <KopLaporan rt={d.rt} judul={d.judul} subjudul={rentang(d.dari, d.sampai)} />
      <DataTable
        padat
        data={d.baris}
        kunciBaris={(b) => b.kode_petugas}
        kosong="Tidak ada jadwal petugas pada rentang ini."
        kolom={[
          {
            kunci: 'petugas',
            judul: 'Petugas',
            isi: (b) => (
              <span>
                <span className="font-medium">{b.nama}</span> <span className="text-xs text-slate-500">{b.kode_petugas}</span>
              </span>
            ),
          },
          { kunci: 'jadwal', judul: 'Jadwal', className: 'angka', isi: (b) => b.jumlah_jadwal },
          { kunci: 'hadir', judul: 'Hadir', className: 'angka', isi: (b) => b.hadir },
          { kunci: 'tidak', judul: 'Tidak hadir', className: 'angka', isi: (b) => (b.tidak_hadir ? <span className="text-red-700">{b.tidak_hadir}</span> : 0) },
          { kunci: 'offline', judul: 'Absen offline', className: 'angka', isi: (b) => b.absensi_offline },
          { kunci: 'rumah', judul: 'Rumah dicatat', className: 'angka', isi: (b) => formatAngka(b.rumah_dicatat) },
          { kunci: 'manual', judul: 'Input manual', className: 'angka', isi: (b) => b.input_manual },
          { kunci: 'tercatat', judul: 'Total tercatat', className: 'angka', isi: (b) => formatRupiah(b.total_tercatat) },
          { kunci: 'diterima', judul: 'Diterima admin', className: 'angka', isi: (b) => formatRupiah(b.uang_diterima_admin) },
          {
            kunci: 'selisih',
            judul: 'Selisih',
            className: 'angka',
            isi: (b) => <span className={b.selisih_verifikasi < 0 ? 'text-red-700' : undefined}>{formatSelisih(b.selisih_verifikasi)}</span>,
          },
          { kunci: 'verif', judul: 'Tugas diverifikasi', className: 'angka', isi: (b) => b.tugas_diverifikasi },
          { kunci: 'denda', judul: 'Denda', className: 'angka', isi: (b) => (b.denda ? <span className="text-red-700">{formatRupiah(b.denda)}</span> : formatRupiah(0)) },
          {
            kunci: 'denda_belum',
            judul: 'Denda belum dibayar',
            className: 'angka',
            isi: (b) => (b.denda_belum_dibayar ? <span className="font-medium text-red-700">{formatRupiah(b.denda_belum_dibayar)}</span> : '-'),
          },
        ]}
        kaki={
          d.baris.length > 0 && (
            <tr>
              <td colSpan={5} className="px-3 py-2">
                Total
              </td>
              <td className="angka px-3 py-2">{formatAngka(total('rumah_dicatat'))}</td>
              <td />
              <td className="angka px-3 py-2">{formatRupiah(total('total_tercatat'))}</td>
              <td className="angka px-3 py-2">{formatRupiah(total('uang_diterima_admin'))}</td>
              <td className="angka px-3 py-2">{formatSelisih(total('selisih_verifikasi'))}</td>
              <td />
              <td className="angka px-3 py-2">{formatRupiah(total('denda'))}</td>
              <td className="angka px-3 py-2">{formatRupiah(total('denda_belum_dibayar'))}</td>
            </tr>
          )
        }
      />
      <TandaTangan />
    </>
  );
}

export function TampilanKas({ d }: { d: LaporanKas }) {
  return (
    <>
      <KopLaporan rt={d.rt} judul={d.judul} subjudul={rentang(d.dari, d.sampai)} />
      <RingkasanLaporan
        item={[
          ['Saldo awal', formatRupiah(d.ringkasan.saldo_awal)],
          ['Total masuk', formatRupiah(d.ringkasan.total_masuk)],
          ['Total keluar', formatRupiah(d.ringkasan.total_keluar)],
          ['Saldo akhir', formatRupiah(d.ringkasan.saldo_akhir)],
        ]}
      />
      <DataTable
        padat
        data={d.baris}
        kunciBaris={(b) => b.nomor}
        kosong="Tidak ada transaksi terverifikasi pada rentang ini."
        kolom={[
          { kunci: 'tanggal', judul: 'Tanggal', isi: (b) => <span className="whitespace-nowrap">{formatTanggal(b.tanggal)}</span> },
          { kunci: 'nomor', judul: 'Nomor', isi: (b) => <span className="font-mono text-xs">{b.nomor}</span> },
          { kunci: 'kategori', judul: 'Kategori', isi: (b) => b.kategori },
          { kunci: 'ket', judul: 'Keterangan', isi: (b) => b.keterangan },
          { kunci: 'masuk', judul: 'Masuk', className: 'angka', isi: (b) => (b.masuk ? formatRupiah(b.masuk) : '') },
          { kunci: 'keluar', judul: 'Keluar', className: 'angka', isi: (b) => (b.keluar ? formatRupiah(b.keluar) : '') },
          { kunci: 'saldo', judul: 'Saldo', className: 'angka', isi: (b) => <span className="font-medium">{formatRupiah(b.saldo)}</span> },
        ]}
        kaki={
          <tr>
            <td colSpan={4} className="px-3 py-2">
              Total (saldo awal {formatRupiah(d.ringkasan.saldo_awal)})
            </td>
            <td className="angka px-3 py-2">{formatRupiah(d.ringkasan.total_masuk)}</td>
            <td className="angka px-3 py-2">{formatRupiah(d.ringkasan.total_keluar)}</td>
            <td className="angka px-3 py-2">{formatRupiah(d.ringkasan.saldo_akhir)}</td>
          </tr>
        }
      />
      {d.per_kategori.length > 0 && (
        <div className="mt-5 max-w-md">
          <h3 className="mb-2 text-sm font-semibold text-slate-700">Ringkasan per kategori</h3>
          <DataTable
            padat
            data={d.per_kategori}
            kunciBaris={(b) => b.kategori}
            kolom={[
              { kunci: 'k', judul: 'Kategori', isi: (b) => b.kategori },
              { kunci: 'm', judul: 'Masuk', className: 'angka', isi: (b) => formatRupiah(b.masuk) },
              { kunci: 'kl', judul: 'Keluar', className: 'angka', isi: (b) => formatRupiah(b.keluar) },
            ]}
          />
        </div>
      )}
      <TandaTangan />
    </>
  );
}
