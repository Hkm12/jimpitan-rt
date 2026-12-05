import { useState, type FormEvent } from 'react';
import { api, GalatJaringan, GalatServer } from '@/lib/api';
import { dataLokal, pemilikUserId, profilTersimpan, simpanProfil, simpanSesi } from '@/lib/store';
import { sinkronSekarang } from '@/lib/sync';
import type { ProfilPengguna } from '@/lib/types';
import { DialogKonfirmasi, gayaInput, Kolom, PesanGalat, Tombol } from '@/components/ui';

/**
 * Login petugas (AP-01). Menangani:
 * - PERANGKAT_LAIN_AKTIF (409): tawarkan login paksa (perangkat lama dicabut server).
 * - Outbox pengguna lain belum terkirim: login diblokir di perangkat ini,
 *   sama seperti aplikasi Android, agar data petugas lain tidak hilang.
 */
export function LoginScreen({ onMasuk }: { onMasuk: (profil: ProfilPengguna) => void }) {
  const [username, setUsername] = useState(profilTersimpan()?.username ?? '');
  const [password, setPassword] = useState('');
  const [galat, setGalat] = useState<string | null>(null);
  const [proses, setProses] = useState(false);
  const [konflikPerangkat, setKonflikPerangkat] = useState<string | null>(null);

  async function cobaLogin(paksa: boolean) {
    const user = username.trim().toLowerCase();
    if (!user || !password) {
      setGalat('Username dan kata sandi wajib diisi.');
      return;
    }
    // Cegah data petugas lain yang belum terkirim tertimpa akun berbeda.
    const profilLama = profilTersimpan();
    if (
      dataLokal.outbox.length > 0 &&
      profilLama &&
      profilLama.username.toLowerCase() !== user
    ) {
      setGalat(
        `Masih ada ${dataLokal.outbox.length} data milik ${profilLama.nama} yang belum terkirim ke server. ` +
          `Login dengan akun ${profilLama.nama} terlebih dahulu agar data terkirim, baru kemudian akun lain dapat dipakai di perangkat ini.`,
      );
      return;
    }

    setProses(true);
    setGalat(null);
    try {
      const hasil = await api.login(user, password, paksa);
      const pemilik = pemilikUserId();
      if (pemilik && pemilik !== hasil.pengguna.id) {
        // Pengguna berbeda & tidak ada data tertunda: bersihkan data lokal lama.
        await dataLokal.kosongkan();
      }
      simpanSesi(hasil.token, hasil.pengguna, hasil.perangkat_id);
      onMasuk(hasil.pengguna);
      void sinkronSekarang();
    } catch (e) {
      if (e instanceof GalatServer && e.kode === 'PERANGKAT_LAIN_AKTIF' && !paksa) {
        const daftar = (e.detail?.['perangkat'] as { nama_perangkat?: string }[] | undefined) ?? [];
        setKonflikPerangkat(daftar[0]?.nama_perangkat ?? 'perangkat lain');
      } else if (e instanceof GalatJaringan) {
        setGalat(e.message);
      } else if (e instanceof GalatServer) {
        setGalat(e.galatField('username') ?? e.galatField('password') ?? e.message);
      } else {
        setGalat('Terjadi kesalahan. Coba lagi.');
      }
    } finally {
      setProses(false);
    }
  }

  function kirim(ev: FormEvent) {
    ev.preventDefault();
    void cobaLogin(false);
  }

  return (
    <div className="layar-masuk mx-auto flex min-h-dvh w-full max-w-md flex-col justify-center px-5 py-10">
      <div className="mb-8 text-center">
        <img src="/icons/icon-192.png" alt="Logo NEXTARA" className="mx-auto h-24 w-24 rounded-3xl shadow-md" />
        <h1 className="mt-4 text-3xl font-extrabold tracking-tight text-slate-900">NEXTARA</h1>
        <p className="mt-1 text-base font-medium text-brand-700">Aplikasi Petugas</p>
        <p className="mt-3 text-sm leading-relaxed text-slate-600">
          Bersama menciptakan perubahan, membangun koneksi, dan tumbuh menjadi generasi yang
          berdampak.
        </p>
        <p className="mt-2 text-xs font-semibold tracking-wide text-slate-500">
          KARANG TARUNA KENDAL SARI · RT 01 / RW 03
        </p>
      </div>

      <form onSubmit={kirim} className="space-y-4">
        <PesanGalat pesan={galat} />
        <Kolom label="Username" wajib>
          <input
            className={gayaInput}
            value={username}
            onChange={(e) => setUsername(e.target.value)}
            autoComplete="username"
            autoCapitalize="none"
            placeholder="Username petugas"
          />
        </Kolom>
        <Kolom label="Kata sandi" wajib>
          <input
            className={gayaInput}
            type="password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            autoComplete="current-password"
            placeholder="Kata sandi"
          />
        </Kolom>
        <Tombol type="submit" disabled={proses}>
          {proses ? 'Memproses…' : 'Masuk'}
        </Tombol>
      </form>

      {konflikPerangkat ? (
        <DialogKonfirmasi
          judul="Akun aktif di perangkat lain"
          isi={`Akun ini masih aktif di ${konflikPerangkat}. Lanjutkan login di perangkat ini? Perangkat tersebut akan dikeluarkan.`}
          ya="Lanjutkan"
          onYa={() => {
            setKonflikPerangkat(null);
            void cobaLogin(true);
          }}
          onBatal={() => setKonflikPerangkat(null)}
        />
      ) : null}
    </div>
  );
}

/** Validasi password baru di perangkat (A-80: minimal 8 karakter, huruf dan angka). */
export function validasiPasswordBaru(lama: string, baru: string, konfirmasi: string): string | null {
  if (baru.length < 8) return 'Password baru minimal 8 karakter.';
  if (!/[A-Za-z]/.test(baru) || !/[0-9]/.test(baru)) {
    return 'Password baru harus mengandung huruf dan angka.';
  }
  if (baru === lama) return 'Password baru harus berbeda dari password lama.';
  if (baru !== konfirmasi) return 'Konfirmasi password tidak sama.';
  return null;
}

export function GantiPasswordScreen({
  wajib = false,
  onSelesai,
  onBatal,
}: {
  wajib?: boolean;
  onSelesai: (profil: ProfilPengguna) => void;
  onBatal?: () => void;
}) {
  const [lama, setLama] = useState('');
  const [baru, setBaru] = useState('');
  const [konfirmasi, setKonfirmasi] = useState('');
  const [galat, setGalat] = useState<string | null>(null);
  const [proses, setProses] = useState(false);

  async function kirim(ev: FormEvent) {
    ev.preventDefault();
    const salah = validasiPasswordBaru(lama, baru, konfirmasi);
    if (salah) {
      setGalat(salah);
      return;
    }
    setProses(true);
    setGalat(null);
    try {
      const profil = await api.gantiPassword(lama, baru);
      simpanProfil(profil);
      onSelesai(profil);
    } catch (e) {
      if (e instanceof GalatServer) setGalat(e.galatField('password_baru') ?? e.message);
      else if (e instanceof GalatJaringan) setGalat(e.message);
      else setGalat('Terjadi kesalahan. Coba lagi.');
    } finally {
      setProses(false);
    }
  }

  return (
    <div className="layar-masuk mx-auto w-full max-w-md px-5 py-8">
      <h1 className="text-2xl font-bold text-slate-900">Ganti Kata Sandi</h1>
      {wajib ? (
        <p className="mt-2 rounded-xl bg-amber-50 px-4 py-3 text-base text-amber-900 ring-1 ring-amber-200">
          Demi keamanan, Anda wajib mengganti kata sandi awal sebelum mulai bertugas.
        </p>
      ) : null}
      <form onSubmit={kirim} className="mt-5 space-y-4">
        <PesanGalat pesan={galat} />
        <Kolom label="Kata sandi lama" wajib>
          <input
            className={gayaInput}
            type="password"
            value={lama}
            onChange={(e) => setLama(e.target.value)}
            autoComplete="current-password"
          />
        </Kolom>
        <Kolom label="Kata sandi baru" wajib>
          <input
            className={gayaInput}
            type="password"
            value={baru}
            onChange={(e) => setBaru(e.target.value)}
            autoComplete="new-password"
          />
        </Kolom>
        <Kolom label="Konfirmasi kata sandi baru" wajib>
          <input
            className={gayaInput}
            type="password"
            value={konfirmasi}
            onChange={(e) => setKonfirmasi(e.target.value)}
            autoComplete="new-password"
          />
        </Kolom>
        <Tombol type="submit" disabled={proses}>
          {proses ? 'Menyimpan…' : 'Simpan Kata Sandi Baru'}
        </Tombol>
        {!wajib && onBatal ? (
          <Tombol varian="hantu" onClick={onBatal}>
            Batal
          </Tombol>
        ) : null}
      </form>
    </div>
  );
}
