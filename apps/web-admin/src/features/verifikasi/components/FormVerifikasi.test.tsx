import { screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { renderDenganPenyedia } from '@/test/render';
import type { DetailTugas } from '../types';
import { buatSkemaVerifikasi } from '../schemas';
import { FormVerifikasi } from './FormVerifikasi';

const verifikasiTugas = vi.fn();
vi.mock('../api', () => ({
  kunciTugas: { semua: ['tugas'] },
  verifikasiTugas: (...a: unknown[]) => verifikasiTugas(...a),
}));

const detail = {
  tugas: { id: 't1', jadwal_id: 'j1', periode_id: 'p1', status: 'diserahkan', jumlah_rumah: 7, total_tercatat: 16000, uang_diserahkan: 15500, diserahkan_at: null, catatan_petugas: null, updated_at: '' },
  jadwal: { id: 'j1', periode_id: 'p1', tanggal_tugas: '2026-11-16', jam_mulai: null, jam_selesai: null, status: 'terjadwal', catatan: null },
  rekap: { jumlah_rumah: 7, per_status: {}, total_tagihan: 22000, total_diterima: 16000, jumlah_input_manual: 1, jumlah_konflik: 0 },
  pencatatan: [],
  verifikasi: [],
} as DetailTugas;

describe('skema verifikasi', () => {
  const skema = buatSkemaVerifikasi(16000);
  it('catatan wajib bila uang diterima berbeda dari total tercatat', () => {
    expect(skema.safeParse({ keputusan: 'disetujui', uang_diterima_admin: 15000, catatan: '' }).success).toBe(false);
    expect(skema.safeParse({ keputusan: 'disetujui', uang_diterima_admin: 16000, catatan: '' }).success).toBe(true);
  });
  it('tolak wajib alasan; uang boleh kosong', () => {
    expect(skema.safeParse({ keputusan: 'ditolak', uang_diterima_admin: Number.NaN, catatan: '' }).success).toBe(false);
    expect(skema.safeParse({ keputusan: 'ditolak', uang_diterima_admin: Number.NaN, catatan: 'Data kurang' }).success).toBe(true);
  });
});

describe('FormVerifikasi', () => {
  beforeEach(() => {
    verifikasiTugas.mockReset();
  });

  it('prefill uang diserahkan, wajibkan catatan, lalu kirim keputusan setuju', async () => {
    verifikasiTugas.mockResolvedValue({ tugas: detail.tugas, verifikasi: {}, kas: { nomor: 'KM-2026-000001' } });
    const onSelesai = vi.fn();
    renderDenganPenyedia(<FormVerifikasi detail={detail} onSelesai={onSelesai} />);
    const uang = screen.getByLabelText(/Uang yang diterima Admin/);
    expect(uang).toHaveValue(15500);
    await userEvent.click(screen.getByRole('button', { name: /Setujui & catat kas/ }));
    expect(await screen.findByText('Catatan wajib diisi karena uang diterima berbeda dari total tercatat.')).toBeInTheDocument();
    await userEvent.type(screen.getByLabelText(/^Catatan/), 'Kurang 500');
    await userEvent.click(screen.getByRole('button', { name: /Setujui & catat kas/ }));
    await waitFor(() => expect(verifikasiTugas).toHaveBeenCalledWith('t1', { keputusan: 'disetujui', uang_diterima_admin: 15500, catatan: 'Kurang 500' }));
    expect(onSelesai).toHaveBeenCalled();
  });

  it('menolak dengan alasan wajib', async () => {
    verifikasiTugas.mockResolvedValue({});
    renderDenganPenyedia(<FormVerifikasi detail={detail} onSelesai={() => {}} />);
    await userEvent.click(screen.getByText('Tolak'));
    await userEvent.click(screen.getByRole('button', { name: 'Tolak tugas' }));
    expect(await screen.findByText('Alasan penolakan wajib diisi.')).toBeInTheDocument();
    await userEvent.type(screen.getByLabelText(/Alasan penolakan/), 'Rumah A-03 belum dicatat');
    await userEvent.click(screen.getByRole('button', { name: 'Tolak tugas' }));
    await waitFor(() => expect(verifikasiTugas).toHaveBeenCalledWith('t1', { keputusan: 'ditolak', catatan: 'Rumah A-03 belum dicatat' }));
  });

  it('menampilkan galat MASIH_ADA_KONFLIK dari server', async () => {
    const { ApiError } = await import('@/lib/http');
    verifikasiTugas.mockImplementation(async () => {
      throw new ApiError(409, 'MASIH_ADA_KONFLIK', 'Selesaikan pencatatan konflik pada tugas ini sebelum menyetujui.');
    });
    renderDenganPenyedia(<FormVerifikasi detail={{ ...detail, tugas: { ...detail.tugas, uang_diserahkan: 16000 } }} onSelesai={() => {}} />);
    await userEvent.click(screen.getByRole('button', { name: /Setujui & catat kas/ }));
    expect(await screen.findByText('Selesaikan pencatatan konflik pada tugas ini sebelum menyetujui.')).toBeInTheDocument();
  });
});
