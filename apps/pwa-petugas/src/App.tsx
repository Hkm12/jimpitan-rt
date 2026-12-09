import { lazy, Suspense, useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { api, GalatServer, tetapkanPenanganSesi } from '@/lib/api';
import { hariIniWib, labelJam } from '@/lib/format';
import { konteksRelevan, konteksUntukMencatat, penolakanZona, petaLunas, statusCatatRumah, tugasTerbuka, zonaEfektifPetugas } from '@/lib/konteks';
import { dataPencatatan } from '@/lib/outbox';
import { bacaSesi, dataLokal, hapusToken, simpanProfil, useVersiData } from '@/lib/store';
import { pasangPemicuSinkron, sinkronSekarang } from '@/lib/sync';
import type { PencatatanSayaPull, ProfilPengguna, RumahPull } from '@/lib/types';
import { IndikatorSinkron } from '@/components/IndikatorSinkron';
import { BatasGalat } from '@/components/BatasGalat';
import { FormKodeManual } from '@/components/FormKodeManual';
import { DialogKonfirmasi, PesanGalat, Toast, Tombol, useToast } from '@/components/ui';
import { muatDenganCobaLagi } from '@/lib/muatMalas';
import { BerandaScreen } from '@/screens/BerandaScreen';
import { RumahScreen } from '@/screens/RumahScreen';

// Pemindai QR (html5-qrcode) besar — dimuat malas hanya saat layar pindai dibuka,
// dengan satu percobaan ulang agar kegagalan muat chunk sesaat tidak fatal.
const ScanScreen = lazy(() =>
  muatDenganCobaLagi(() =>
    import('@/screens/ScanScreen').then((m) => ({ default: m.ScanScreen })),
  ),
);
import { RiwayatScreen } from '@/screens/RiwayatScreen';
import { RekapTabScreen } from '@/screens/RekapTabScreen';
import { RekapSayaScreen } from '@/screens/RekapSayaScreen';
import { ReguScreen } from '@/screens/ReguScreen';
import { CaraPakaiScreen } from '@/screens/CaraPakaiScreen';
import { StatusSinkronScreen } from '@/screens/StatusSinkronScreen';
import { GantiPasswordScreen, LoginScreen } from '@/screens/LoginScreen';
import {
  FormPencatatanScreen,
  type PermintaanForm,
} from '@/screens/FormPencatatanScreen';

/** Tab navigasi bawah — PERSIS aplikasi Android: Beranda · Rumah · Riwayat · Rekap. */
type Tab = 'beranda' | 'rumah' | 'riwayat' | 'rekap';

/** Layar tumpuk di atas tab (setara rute Navigator.push di Android). */
type LayarTumpuk =
  | { jenis: 'pindai' }
  | { jenis: 'status-sinkron' }
  | { jenis: 'rekap-saya' }
  | { jenis: 'cara-pakai' }
  | { jenis: 'regu'; tugasId: string }
  | { jenis: 'pantau-regu'; periodeId: string; tanggal: string }
  | null;

interface DialogCatat {
  /** 'info' = dialog informasi saja (zona terkunci / sudah dicatat petugas lain), tanpa tombol lanjut. */
  jenis: 'ubah-saya' | 'konflik' | 'info';
  rumah: RumahPull;
  metode: 'scan_qr' | 'manual';
  isiQr: string | null;
  server?: PencatatanSayaPull;
  pesan: string;
  /** Judul khusus dialog 'info' (dialog lain memakai judul baku di render). */
  judul?: string;
  /**
   * Penolakan gerbang zona di momen pindai: setelah dialog ditutup petugas
   * tetap di layar pindai dan pemindai dipasang ulang (kamera menyala lagi),
   * karena penolakan terjadi di momen pindai — bukan sesudah form.
   */
  pindaiUlang?: boolean;
}

/** Dialog informasi satu tombol (pola DialogKonfirmasi tanpa pilihan "lanjut"). */
function DialogInfo({ judul, isi, onTutup }: { judul: string; isi: string; onTutup: () => void }) {
  useEffect(() => {
    const tangani = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onTutup();
    };
    window.addEventListener('keydown', tangani);
    return () => window.removeEventListener('keydown', tangani);
  }, [onTutup]);

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-slate-900/50 p-4 sm:items-center"
      role="dialog"
      aria-modal="true"
      aria-label={judul}
      onClick={onTutup}
    >
      <div
        className="dialog-masuk w-full max-w-md rounded-2xl bg-white p-5 shadow-xl"
        onClick={(e) => e.stopPropagation()}
      >
        <h2 className="text-lg font-bold text-slate-900">{judul}</h2>
        <p className="mt-2 whitespace-pre-line text-base text-slate-700">{isi}</p>
        <div className="mt-5">
          <Tombol onClick={onTutup}>Tutup</Tombol>
        </div>
      </div>
    </div>
  );
}

function Ikon({ d, aktif }: { d: string; aktif: boolean }) {
  return (
    <svg
      viewBox="0 0 24 24"
      className={`h-6 w-6 ${aktif ? 'text-brand-700' : 'text-slate-400'}`}
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d={d} />
    </svg>
  );
}

const IKON: Record<Tab, string> = {
  // home, house, history, summarize — setara ikon NavigationDestination Android.
  beranda: 'M3 10.5 12 3l9 7.5M5 9.5V21h14V9.5',
  rumah: 'M4 21V8l8-5 8 5v13M9 21v-6h6v6',
  riwayat: 'M3 12a9 9 0 1 0 2.6-6.3M3 4v5h5M12 7v5l3.5 2',
  rekap: 'M7 3h7l4 4v14H7zM14 3v4h4M10 12h5M10 16h5',
};

const JUDUL_TAB: Record<Tab, string> = {
  beranda: 'Beranda',
  rumah: 'Daftar Rumah',
  riwayat: 'Riwayat Pencatatan',
  rekap: 'Rekap Tugas',
};

const DAFTAR_TAB: Tab[] = ['beranda', 'rumah', 'riwayat', 'rekap'];

export default function App() {
  useVersiData();
  const [siap, setSiap] = useState(false);
  const [profil, setProfil] = useState<ProfilPengguna | null>(() => bacaSesi()?.profil ?? null);
  const [tab, setTab] = useState<Tab>('beranda');
  const [layar, setLayar] = useState<LayarTumpuk>(null);
  const [form, setForm] = useState<PermintaanForm | null>(null);
  const [gantiPw, setGantiPw] = useState(false);
  const [menuBuka, setMenuBuka] = useState(false);
  const [konfirmasiKeluar, setKonfirmasiKeluar] = useState(false);
  const [kunciPemulihan, setKunciPemulihan] = useState(0);
  const [kunciPindai, setKunciPindai] = useState(0);
  // Asal form pencatatan: true bila dibuka dari layar pindai (scan QR / kode
  // manual di layar pindai, termasuk lanjutan dialognya). Setelah simpan dari
  // alur ini petugas kembali ke layar pindai, bukan ke Beranda/Riwayat
  // (koreksi UX Ilham 2026-12-09 malam).
  const [formDariPindai, setFormDariPindai] = useState(false);
  // Kode rumah terakhir yang tersimpan dari alur pindai — ditampilkan sebagai
  // catatan kecil di layar pindai agar petugas yakin catatan sebelumnya masuk
  // dan tidak memindai ulang karena ragu.
  const [tersimpanTerakhir, setTersimpanTerakhir] = useState<string | null>(null);
  const [dialogCatat, setDialogCatat] = useState<DialogCatat | null>(null);
  const { toast, tampilkan } = useToast();
  const menuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    void dataLokal.muat().then(() => setSiap(true));
    pasangPemicuSinkron();
  }, []);

  useEffect(() => {
    tetapkanPenanganSesi((galat: GalatServer) => {
      if (galat.kode === 'AKUN_NONAKTIF') {
        hapusToken();
        setProfil(null);
        tampilkan('Akun dinonaktifkan. Hubungi Admin.');
        return;
      }
      if (galat.perluTindakanAkun) {
        // WAJIB_GANTI_PASSWORD: tandai profil agar gerbang ganti password tampil.
        setProfil((p) => (p ? { ...p, wajib_ganti_password: true } : p));
        return;
      }
      if (galat.sesiBerakhir) {
        hapusToken();
        setProfil(null);
        tampilkan('Sesi berakhir. Silakan login kembali.');
      }
    });
  }, [tampilkan]);

  useEffect(() => {
    if (profil) void sinkronSekarang();
  }, [profil?.id]); // eslint-disable-line react-hooks/exhaustive-deps

  // Tutup menu ⋮ saat klik di luar atau tombol Escape.
  useEffect(() => {
    if (!menuBuka) return;
    const tanganiKlik = (e: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) setMenuBuka(false);
    };
    const tanganiTombol = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setMenuBuka(false);
    };
    document.addEventListener('mousedown', tanganiKlik);
    document.addEventListener('keydown', tanganiTombol);
    return () => {
      document.removeEventListener('mousedown', tanganiKlik);
      document.removeEventListener('keydown', tanganiTombol);
    };
  }, [menuBuka]);

  /** Alur membuka form pencatatan (setara `bukaPencatatanRumah` Android). */
  const mintaCatat = useCallback(
    (rumah: RumahPull, metode: 'scan_qr' | 'manual', isiQr: string | null) => {
      const pull = dataLokal.pull;
      if (!pull) {
        tampilkan('Data belum tersedia. Lakukan sinkronisasi dulu.');
        return;
      }
      const hariIni = hariIniWib();
      const konteks = konteksUntukMencatat(pull, hariIni);
      if (!konteks || !konteks.tugas) {
        const relevan = konteksRelevan(pull, hariIni);
        tampilkan(
          relevan[0]?.alasanTidakBisaMencatat ??
            'Anda tidak memiliki jadwal tugas hari ini, sehingga belum dapat mencatat jimpitan.',
        );
        return;
      }

      // Semua jalur mintaCatat berangkat dari layar pindai (atau cadangan kode
      // manualnya): tandai asal form agar setelah simpan petugas kembali ke
      // layar pindai.
      setFormDariPindai(true);

      // Kunci Zona Permanen — gerbang di MOMEN pindai/input (koreksi UX
      // 2026-12-09 malam): rumah luar zona ditolak seketika, SEBELUM layar
      // pindai ditutup dan sebelum form pencatatan dibuka — tidak ada catatan
      // dan tidak ada entri outbox yang sempat dibuat. Zona efektif diambil
      // dari data lokal (profil sesi, atau zona jadwal tugas bila profil
      // belum memuat zona — sesi login lama), jadi gerbang ini bekerja penuh
      // saat offline. Server tetap penentu akhir saat push.
      const zonaSaya = zonaEfektifPetugas(profil, konteks.jadwal);
      const tolakZona = penolakanZona(rumah, zonaSaya, pull.zona);
      if (tolakZona) {
        setDialogCatat({
          jenis: 'info',
          rumah,
          metode,
          isiQr,
          judul: tolakZona.judul,
          pesan: tolakZona.pesan,
          pindaiUlang: true,
        });
        return;
      }

      const periodeId = konteks.tugas.periode_id;
      const status = statusCatatRumah(pull, dataLokal.outbox, periodeId, rumah.id);

      setLayar(null);
      const peringatan: string[] = [];
      if (status.sayaOutbox) {
        setForm({
          rumah,
          metode,
          isiQr,
          tugasId: konteks.tugas.id,
          peringatan,
          ubah: { sumber: 'outbox', entri: status.sayaOutbox },
        });
        return;
      }
      if (status.sayaServer) {
        const tugasAsal = pull.tugas.find((t) => t.id === status.sayaServer!.tugas_id);
        if (tugasAsal && tugasTerbuka(tugasAsal.status)) {
          setDialogCatat({
            jenis: 'ubah-saya',
            rumah,
            metode,
            isiQr,
            server: status.sayaServer,
            pesan:
              `Pencatatan periode ini: ${status.sayaServer.status}, ` +
              `Rp ${status.sayaServer.nominal_diterima.toLocaleString('id-ID')}. Ubah pencatatan tersebut?`,
          });
          return;
        }
        setDialogCatat({
          jenis: 'konflik',
          rumah,
          metode,
          isiQr,
          pesan:
            'Rumah ini sudah Anda catat pada tugas lain yang sudah diserahkan. ' +
            'Pencatatan baru akan menjadi KONFLIK dan diputuskan Admin. Lanjutkan?',
        });
        return;
      }
      if (status.lain) {
        // Anti data ganda (2026-12-09): rumah yang sudah dicatat petugas lain
        // malam ini TIDAK bisa dicatat ulang — dialog informasi saja, tanpa
        // tombol "Tetap catat". Perilaku ini dipertahankan persis seperti
        // versi yang sudah Ilham verifikasi sendiri di perangkatnya
        // (2026-12-09 22:35): dialog tampil di momen pindai sebelum form.
        const siapa = status.lain.petugas_nama ?? 'petugas lain';
        const jam = status.lain.dicatat_at_perangkat
          ? labelJam(status.lain.dicatat_at_perangkat)
          : null;
        setDialogCatat({
          jenis: 'info',
          rumah,
          metode,
          isiQr,
          judul: 'Sudah dicatat',
          pesan:
            `Rumah ${rumah.kode_rumah} sudah dicatat oleh ${siapa}` +
            `${jam ? ` pukul ${jam}` : ''}.`,
        });
        return;
      }
      setForm({ rumah, metode, isiQr, tugasId: konteks.tugas.id, peringatan });
    },
    [tampilkan, profil],
  );

  /** Keluar — setara menu "Keluar" Android: outbox TIDAK dihapus. */
  const keluar = useCallback(async () => {
    try {
      await api.logout();
    } catch {
      // Offline atau token sudah tidak berlaku: tetap keluar di perangkat ini.
    }
    hapusToken();
    setKonfirmasiKeluar(false);
    setLayar(null);
    setForm(null);
    setProfil(null);
  }, []);

  const judulLayar = form
    ? 'Form Pencatatan'
    : layar?.jenis === 'pindai'
      ? 'Scan QR Rumah'
      : layar?.jenis === 'status-sinkron'
        ? 'Status Sinkronisasi'
        : layar?.jenis === 'rekap-saya'
          ? 'Rekap Saya'
          : layar?.jenis === 'cara-pakai'
            ? 'Cara Pakai'
            : layar?.jenis === 'regu'
              ? 'Rekap Regu'
              : layar?.jenis === 'pantau-regu'
                ? 'Pantauan Regu'
                : JUDUL_TAB[tab];

  const isiLayar = useMemo((): ReactNode => {
    if (!profil) return null;
    if (form) {
      const lunas = dataLokal.pull ? (petaLunas(dataLokal.pull).get(form.rumah.id) ?? null) : null;
      return (
        <FormPencatatanScreen
          permintaan={form}
          lunas={lunas}
          onSelesai={(pesan) => {
            if (formDariPindai) {
              // Alur dari layar pindai (koreksi UX Ilham 2026-12-09 malam):
              // setelah tersimpan, langsung kembali ke layar pindai agar
              // rumah berikutnya bisa dipindai tanpa mampir Beranda/Riwayat.
              // Catatan kecil "Terakhir tersimpan: …" di layar pindai menjadi
              // penanda bahwa catatan sebelumnya sudah masuk.
              setTersimpanTerakhir(form.rumah.kode_rumah);
              setForm(null);
              setFormDariPindai(false);
              setLayar({ jenis: 'pindai' });
              setKunciPindai((k) => k + 1);
              return;
            }
            setForm(null);
            setTab('riwayat');
            tampilkan(pesan);
          }}
          onBatal={() => setForm(null)}
        />
      );
    }
    if (layar) {
      switch (layar.jenis) {
        case 'pindai':
          return (
            <div className="space-y-3">
              {tersimpanTerakhir ? (
                <p className="rounded-xl bg-emerald-50 px-4 py-3 text-base font-semibold text-emerald-900 ring-1 ring-emerald-200">
                  ✓ Terakhir tersimpan: {tersimpanTerakhir}
                </p>
              ) : null}
              <BatasGalat
                cadangan={(_galat, cobaLagi) => (
                  <div className="space-y-4">
                    <button
                      type="button"
                      onClick={() => setLayar(null)}
                      className="min-h-[44px] text-base font-semibold text-brand-700"
                    >
                      ← Kembali
                    </button>
                    <PesanGalat pesan="Layar pindai bermasalah di perangkat ini. Pencatatan tetap bisa lewat kode rumah manual di bawah ini." />
                    <FormKodeManual onCatat={mintaCatat} />
                    <Tombol varian="biasa" onClick={cobaLagi}>
                      Coba Buka Kamera Lagi
                    </Tombol>
                  </div>
                )}
              >
                <Suspense fallback={<p className="text-base text-slate-500">Menyiapkan pemindai…</p>}>
                  <ScanScreen
                    key={kunciPindai}
                    onCatat={mintaCatat}
                    onKembali={() => {
                      setLayar(null);
                      setTersimpanTerakhir(null);
                    }}
                  />
                </Suspense>
              </BatasGalat>
            </div>
          );
        case 'status-sinkron':
          return <StatusSinkronScreen onKembali={() => setLayar(null)} />;
        case 'rekap-saya':
          return <RekapSayaScreen onKembali={() => setLayar(null)} />;
        case 'cara-pakai':
          return <CaraPakaiScreen onKembali={() => setLayar(null)} />;
        case 'regu':
          return <ReguScreen tugasId={layar.tugasId} onKembali={() => setLayar(null)} />;
        case 'pantau-regu':
          return (
            <ReguScreen
              pantau={{ periodeId: layar.periodeId, tanggal: layar.tanggal }}
              onKembali={() => setLayar(null)}
            />
          );
      }
    }
    switch (tab) {
      case 'beranda':
        return (
          <BerandaScreen
            onPindai={() => {
              // Masuk layar pindai secara manual dari Beranda: catatan
              // "terakhir tersimpan" dari kunjungan sebelumnya dibersihkan.
              setTersimpanTerakhir(null);
              setLayar({ jenis: 'pindai' });
            }}
            onRekapSaya={() => setLayar({ jenis: 'rekap-saya' })}
            onCaraPakai={() => setLayar({ jenis: 'cara-pakai' })}
            onBukaRegu={(id) => setLayar({ jenis: 'regu', tugasId: id })}
            onBukaStatusSinkron={() => setLayar({ jenis: 'status-sinkron' })}
          />
        );
      case 'rumah':
        return <RumahScreen />;
      case 'riwayat':
        return (
          <RiwayatScreen
            onUbah={(rumah, entri) => {
              const dataEntri = dataPencatatan(entri.item);
              if (!dataEntri) return;
              // Ubah dari Riwayat BUKAN alur pindai: setelah simpan tetap
              // kembali ke Riwayat seperti biasa.
              setFormDariPindai(false);
              const pull = dataLokal.pull;
              const tugas = pull?.tugas.find((t) => t.id === dataEntri.tugas_id);
              setForm({
                rumah,
                metode: dataEntri.metode_input === 'scan_qr' ? 'scan_qr' : 'manual',
                isiQr: dataEntri.qr_token,
                tugasId: dataEntri.tugas_id,
                peringatan: tugas ? [] : ['Tugas asal entri ini tidak ditemukan di data terakhir.'],
                ubah: { sumber: 'outbox', entri },
              });
            }}
          />
        );
      case 'rekap':
        return (
          <RekapTabScreen
            onBukaRekap={(id) => setLayar({ jenis: 'regu', tugasId: id })}
            onBukaPantau={(periodeId, tanggal) =>
              setLayar({ jenis: 'pantau-regu', periodeId, tanggal })
            }
          />
        );
    }
  }, [profil, tab, form, layar, mintaCatat, tampilkan, kunciPindai, formDariPindai, tersimpanTerakhir]);

  if (!siap) {
    return (
      <div className="flex min-h-dvh items-center justify-center">
        <p className="text-base text-slate-500">Memuat NEXTARA Petugas…</p>
      </div>
    );
  }

  if (!profil) {
    return (
      <>
        <LoginScreen onMasuk={(p) => setProfil(p)} />
        <Toast pesan={toast} />
      </>
    );
  }

  if (profil.wajib_ganti_password || gantiPw) {
    return (
      <GantiPasswordScreen
        wajib={profil.wajib_ganti_password}
        onSelesai={(p) => {
          simpanProfil(p);
          setProfil(p);
          setGantiPw(false);
          tampilkan('Kata sandi berhasil diganti.');
        }}
        onBatal={profil.wajib_ganti_password ? undefined : () => setGantiPw(false)}
      />
    );
  }

  const jumlahOutbox = dataLokal.outbox.length;

  return (
    <div className="mx-auto flex min-h-dvh w-full max-w-md flex-col">
      <header className="sticky top-0 z-40 flex items-center gap-1 bg-brand-700 px-4 py-2.5 text-white shadow">
        <div className="min-w-0 flex-1 py-0.5">
          <p className="truncate text-lg leading-tight font-bold">{judulLayar}</p>
          <p className="truncate text-xs text-brand-100">{profil.nama}</p>
          {profil.petugas?.ketua_zona ? (
            <p className="truncate text-xs font-semibold text-amber-200">
              Ketua {profil.petugas.ketua_zona.nama}
            </p>
          ) : null}
        </div>
        <IndikatorSinkron
          onHasil={(pesan) => tampilkan(pesan)}
        />
        <div className="relative" ref={menuRef}>
          <button
            type="button"
            aria-label="Menu lainnya"
            aria-haspopup="menu"
            aria-expanded={menuBuka}
            onClick={() => setMenuBuka((b) => !b)}
            className="flex h-11 w-11 items-center justify-center rounded-full text-2xl leading-none font-bold text-white active:bg-white/15"
          >
            ⋮
          </button>
          {menuBuka ? (
            <div
              role="menu"
              className="absolute top-full right-0 z-50 mt-1 w-72 overflow-hidden rounded-xl bg-white py-1.5 shadow-xl ring-1 ring-slate-200"
            >
              {(
                [
                  {
                    nilai: 'rekap-saya',
                    label: 'Rekap Saya (absensi & denda)',
                    aksi: () => setLayar({ jenis: 'rekap-saya' }),
                  },
                  {
                    nilai: 'cara-pakai',
                    label: 'Cara Pakai Aplikasi',
                    aksi: () => setLayar({ jenis: 'cara-pakai' }),
                  },
                  {
                    nilai: 'sinkron',
                    label: 'Status sinkronisasi',
                    aksi: () => setLayar({ jenis: 'status-sinkron' }),
                  },
                  { nilai: 'password', label: 'Ganti password', aksi: () => setGantiPw(true) },
                  { nilai: 'keluar', label: 'Keluar', aksi: () => setKonfirmasiKeluar(true) },
                ] as const
              ).map((item) => (
                <button
                  key={item.nilai}
                  type="button"
                  role="menuitem"
                  onClick={() => {
                    setMenuBuka(false);
                    item.aksi();
                  }}
                  className="block min-h-[48px] w-full px-4 py-2.5 text-left text-base text-slate-800 active:bg-slate-100"
                >
                  {item.label}
                </button>
              ))}
            </div>
          ) : null}
        </div>
      </header>

      <main className="flex-1 px-4 pt-4 pb-28">
        <BatasGalat
          key={kunciPemulihan}
          cadangan={() => (
            <div className="space-y-4">
              <PesanGalat pesan="Terjadi gangguan saat menampilkan layar ini. Data Anda aman — pencatatan yang belum terkirim tetap tersimpan di perangkat." />
              <Tombol
                onClick={() => {
                  setForm(null);
                  setLayar(null);
                  setTab('beranda');
                  setKunciPemulihan((k) => k + 1);
                }}
              >
                Kembali ke Beranda
              </Tombol>
            </div>
          )}
        >
          {isiLayar}
        </BatasGalat>
      </main>

      <nav
        className="fixed inset-x-0 bottom-0 z-40 border-t border-slate-200 bg-white pb-[env(safe-area-inset-bottom)]"
        aria-label="Navigasi utama"
      >
        <div className="mx-auto grid w-full max-w-md grid-cols-4">
          {DAFTAR_TAB.map((t) => {
            const aktif = tab === t && !form && !layar;
            return (
              <button
                key={t}
                type="button"
                aria-current={aktif ? 'page' : undefined}
                onClick={() => {
                  setForm(null);
                  setLayar(null);
                  setTab(t);
                }}
                className="flex min-h-[60px] flex-col items-center justify-center gap-0.5 py-1.5"
              >
                <Ikon d={IKON[t]} aktif={aktif} />
                <span className={`text-[11px] font-semibold ${aktif ? 'text-brand-700' : 'text-slate-400'}`}>
                  {t === 'beranda'
                    ? 'Beranda'
                    : t === 'rumah'
                      ? 'Rumah'
                      : t === 'riwayat'
                        ? 'Riwayat'
                        : 'Rekap'}
                </span>
              </button>
            );
          })}
        </div>
      </nav>

      {konfirmasiKeluar ? (
        <DialogKonfirmasi
          judul="Keluar dari aplikasi?"
          isi={
            jumlahOutbox > 0
              ? `Masih ada ${jumlahOutbox} data yang BELUM TERKIRIM. Data tetap tersimpan di perangkat dan hanya dapat dikirim setelah Anda login kembali dengan akun yang sama. Sebaiknya sinkron dulu saat online.`
              : 'Anda perlu login kembali untuk memakai aplikasi.'
          }
          ya="Keluar"
          onYa={() => void keluar()}
          onBatal={() => setKonfirmasiKeluar(false)}
        />
      ) : null}

      {dialogCatat?.jenis === 'info' ? (
        <DialogInfo
          judul={dialogCatat.judul ?? 'Sudah dicatat'}
          isi={dialogCatat.pesan}
          onTutup={() => {
            const d = dialogCatat;
            setDialogCatat(null);
            // Penolakan gerbang zona di momen pindai: petugas tetap di layar
            // pindai; pasang ulang pemindai agar kamera menyala lagi untuk
            // rumah berikutnya (pemindai berhenti setiap QR terbaca).
            if (d?.pindaiUlang) setKunciPindai((k) => k + 1);
          }}
        />
      ) : dialogCatat ? (
        <DialogKonfirmasi
          judul={
            dialogCatat.jenis === 'ubah-saya'
              ? `Rumah ${dialogCatat.rumah.kode_rumah} sudah Anda catat`
              : 'Sudah dicatat'
          }
          isi={dialogCatat.pesan}
          ya={dialogCatat.jenis === 'ubah-saya' ? 'Ubah' : 'Tetap catat'}
          onYa={() => {
            const d = dialogCatat;
            setDialogCatat(null);
            const pull = dataLokal.pull;
            const konteks = pull ? konteksUntukMencatat(pull, hariIniWib()) : null;
            if (!konteks?.tugas) return;
            if (d.jenis === 'ubah-saya' && d.server) {
              setForm({
                rumah: d.rumah,
                metode: d.metode,
                isiQr: d.isiQr,
                tugasId: konteks.tugas.id,
                peringatan: [],
                ubah: { sumber: 'server', pencatatan: d.server },
              });
            } else {
              setForm({
                rumah: d.rumah,
                metode: d.metode,
                isiQr: d.isiQr,
                tugasId: konteks.tugas.id,
                peringatan: ['Pencatatan ini berpotensi ditandai konflik oleh server.'],
              });
            }
          }}
          onBatal={() => setDialogCatat(null)}
        />
      ) : null}

      <Toast pesan={toast} />
    </div>
  );
}
