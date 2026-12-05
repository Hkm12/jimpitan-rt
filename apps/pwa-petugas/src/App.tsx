import { lazy, Suspense, useCallback, useEffect, useMemo, useState, type ReactNode } from 'react';
import { GalatServer, tetapkanPenanganSesi } from '@/lib/api';
import { hariIniWib } from '@/lib/format';
import { konteksRelevan, konteksUntukMencatat, petaLunas, statusCatatRumah, tugasTerbuka } from '@/lib/konteks';
import { bacaSesi, dataLokal, hapusToken, simpanProfil, useVersiData } from '@/lib/store';
import { pasangPemicuSinkron, sinkronSekarang } from '@/lib/sync';
import type { PencatatanSayaPull, ProfilPengguna, RumahPull } from '@/lib/types';
import { DialogKonfirmasi, Toast, useToast } from '@/components/ui';
import { BerandaScreen } from '@/screens/BerandaScreen';
import { RumahScreen } from '@/screens/RumahScreen';

// Pemindai QR (html5-qrcode) besar — dimuat malas hanya saat tab Pindai dibuka.
const ScanScreen = lazy(() =>
  import('@/screens/ScanScreen').then((m) => ({ default: m.ScanScreen })),
);
import { RiwayatScreen } from '@/screens/RiwayatScreen';
import { RekapScreen } from '@/screens/RekapScreen';
import { AkunScreen } from '@/screens/AkunScreen';
import { GantiPasswordScreen, LoginScreen } from '@/screens/LoginScreen';
import {
  FormPencatatanScreen,
  type PermintaanForm,
} from '@/screens/FormPencatatanScreen';

type Tab = 'beranda' | 'rumah' | 'pindai' | 'riwayat' | 'akun';

interface DialogCatat {
  jenis: 'ubah-saya' | 'konflik';
  rumah: RumahPull;
  metode: 'scan_qr' | 'manual';
  isiQr: string | null;
  server?: PencatatanSayaPull;
  pesan: string;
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
  beranda: 'M3 10.5 12 3l9 7.5M5 9.5V21h14V9.5',
  rumah: 'M4 21V8l8-5 8 5v13M9 21v-6h6v6',
  pindai: 'M4 8V5a1 1 0 0 1 1-1h3M16 4h3a1 1 0 0 1 1 1v3M20 16v3a1 1 0 0 1-1 1h-3M8 20H5a1 1 0 0 1-1-1v-3M4 12h16',
  riwayat: 'M6 3h12v18l-2-1.5L14 21l-2-1.5L10 21l-2-1.5L6 21zM9 8h6M9 12h6',
  akun: 'M12 11a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM4 21c1.5-4 5-5.5 8-5.5s6.5 1.5 8 5.5',
};

export default function App() {
  useVersiData();
  const [siap, setSiap] = useState(false);
  const [profil, setProfil] = useState<ProfilPengguna | null>(() => bacaSesi()?.profil ?? null);
  const [tab, setTab] = useState<Tab>('beranda');
  const [form, setForm] = useState<PermintaanForm | null>(null);
  const [rekapId, setRekapId] = useState<string | null>(null);
  const [gantiPw, setGantiPw] = useState(false);
  const [dialogCatat, setDialogCatat] = useState<DialogCatat | null>(null);
  const { toast, tampilkan } = useToast();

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
      const periodeId = konteks.tugas.periode_id;
      const status = statusCatatRumah(pull, dataLokal.outbox, periodeId, rumah.id);
      const peringatan: string[] = [];
      const zonaJadwal = konteks.jadwal.zona;
      if (zonaJadwal && rumah.zona_id && rumah.zona_id !== zonaJadwal.id) {
        peringatan.push(
          `Rumah ini berada di luar zona jadwal Anda (${zonaJadwal.nama}). Pencatatan tetap boleh.`,
        );
      }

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
        const siapa = status.lain.petugas_nama
          ? `${status.lain.petugas_nama}${status.lain.petugas_kode ? ` (${status.lain.petugas_kode})` : ''}`
          : 'petugas lain';
        setDialogCatat({
          jenis: 'konflik',
          rumah,
          metode,
          isiQr,
          pesan:
            `Rumah ${rumah.kode_rumah} sudah ditarik oleh ${siapa} pada periode ini. ` +
            'Jika tetap dicatat, data akan ditandai KONFLIK dan Admin yang memutuskan. Lanjutkan?',
        });
        return;
      }
      setForm({ rumah, metode, isiQr, tugasId: konteks.tugas.id, peringatan });
    },
    [tampilkan],
  );

  const isiLayar = useMemo((): ReactNode => {
    if (!profil) return null;
    if (rekapId) {
      return (
        <RekapScreen
          tugasId={rekapId}
          onKembali={() => setRekapId(null)}
          onSelesai={(pesan) => {
            setRekapId(null);
            setTab('beranda');
            tampilkan(pesan);
          }}
        />
      );
    }
    if (form) {
      const lunas = dataLokal.pull ? (petaLunas(dataLokal.pull).get(form.rumah.id) ?? null) : null;
      return (
        <FormPencatatanScreen
          permintaan={form}
          lunas={lunas}
          onSelesai={(pesan) => {
            setForm(null);
            setTab('riwayat');
            tampilkan(pesan);
          }}
          onBatal={() => setForm(null)}
        />
      );
    }
    switch (tab) {
      case 'beranda':
        return (
          <BerandaScreen
            profil={profil}
            onPindai={() => setTab('pindai')}
            onPilihRumah={() => setTab('rumah')}
            onBukaRekap={(id) => setRekapId(id)}
          />
        );
      case 'rumah':
        return <RumahScreen onCatat={mintaCatat} />;
      case 'pindai':
        return (
          <Suspense
            fallback={<p className="text-base text-slate-500">Menyiapkan pemindai…</p>}
          >
            <ScanScreen onCatat={mintaCatat} />
          </Suspense>
        );
      case 'riwayat':
        return (
          <RiwayatScreen
            onUbah={(rumah, entri) => {
              const pull = dataLokal.pull;
              const tugas = pull?.tugas.find((t) => t.id === entri.item.data.tugas_id);
              setForm({
                rumah,
                metode: entri.item.data.metode_input === 'scan_qr' ? 'scan_qr' : 'manual',
                isiQr: entri.item.data.qr_token,
                tugasId: entri.item.data.tugas_id,
                peringatan: tugas ? [] : ['Tugas asal entri ini tidak ditemukan di data terakhir.'],
                ubah: { sumber: 'outbox', entri },
              });
            }}
          />
        );
      case 'akun':
        return (
          <AkunScreen
            profil={profil}
            onGantiPassword={() => setGantiPw(true)}
            onKeluar={() => setProfil(null)}
          />
        );
    }
  }, [profil, tab, form, rekapId, mintaCatat, tampilkan]);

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

  const tertunda = dataLokal.outbox.filter((e) => e.statusSync === 'tertunda').length;
  const judulTab: Record<Tab, string> = {
    beranda: 'Beranda',
    rumah: 'Daftar Rumah',
    pindai: 'Pindai QR',
    riwayat: 'Riwayat Pencatatan',
    akun: 'Akun',
  };

  return (
    <div className="mx-auto flex min-h-dvh w-full max-w-md flex-col">
      <header className="sticky top-0 z-40 flex items-center gap-2.5 bg-brand-700 px-4 py-3 text-white shadow">
        <img src="/icons/icon-192.png" alt="" className="h-9 w-9 rounded-lg bg-white" />
        <div className="min-w-0 flex-1">
          <p className="truncate text-base leading-tight font-extrabold tracking-wide">NEXTARA</p>
          <p className="truncate text-xs text-brand-100">
            {form ? 'Form Pencatatan' : rekapId ? 'Rekap Tugas' : judulTab[tab]}
          </p>
        </div>
        {tertunda > 0 ? (
          <span className="rounded-full bg-amber-400 px-2.5 py-1 text-xs font-bold text-amber-950">
            {tertunda} antre
          </span>
        ) : null}
      </header>

      <main className="flex-1 px-4 pt-4 pb-28">{isiLayar}</main>

      <nav
        className="fixed inset-x-0 bottom-0 z-40 border-t border-slate-200 bg-white pb-[env(safe-area-inset-bottom)]"
        aria-label="Navigasi utama"
      >
        <div className="mx-auto grid w-full max-w-md grid-cols-5">
          {(Object.keys(IKON) as Tab[]).map((t) => {
            const aktif = tab === t && !form && !rekapId;
            return (
              <button
                key={t}
                type="button"
                aria-current={aktif ? 'page' : undefined}
                onClick={() => {
                  setForm(null);
                  setRekapId(null);
                  setTab(t);
                }}
                className="flex min-h-[60px] flex-col items-center justify-center gap-0.5 py-1.5"
              >
                <Ikon d={IKON[t]} aktif={aktif} />
                <span className={`text-[11px] font-semibold ${aktif ? 'text-brand-700' : 'text-slate-400'}`}>
                  {judulTab[t]}
                </span>
              </button>
            );
          })}
        </div>
      </nav>

      {dialogCatat ? (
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
