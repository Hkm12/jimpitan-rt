import { screen, waitFor } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { renderDenganPenyedia } from '@/test/render';
import type { DataDashboard } from '../types';
import DashboardPage from './DashboardPage';

const data: DataDashboard = {
  waktu_server: '2026-11-16T20:00:00+07:00',
  kas: { total_masuk: 300000, total_keluar: 50000, saldo: 250000, masuk_bulan_ini: 100000, keluar_bulan_ini: 20000 },
  kas_denda: { total_masuk: 30000, total_keluar: 5000, saldo: 25000 },
  periode_berjalan: null,
  perlu_tindakan: { tugas_menunggu_verifikasi: 0, absensi_perlu_tinjauan: 0, pencatatan_konflik: 0, kas_draft: 0, denda_belum_dibayar: 2, total_denda_belum_dibayar: 20000 },
  tren: [],
};
vi.mock('../api', () => ({ useDashboard: () => ({ data, isPending: false, error: null, refetch: vi.fn() }) }));
vi.mock('../components/GrafikTren', () => ({ GrafikTren: () => null }));
vi.mock('@/features/regu/components/KartuPantauDashboard', () => ({ KartuPantauDashboard: () => null }));

describe('DashboardPage', () => {
  it('menampilkan saldo kas RT dan kartu Kas Denda terpisah yang menaut ke /kas?buku=denda', async () => {
    renderDenganPenyedia(<DashboardPage />);
    const kartu = screen.getByRole('link', { name: 'Kas Denda' });
    expect(kartu).toHaveAttribute('href', '/kas?buku=denda');
    expect(screen.getByRole('link', { name: /Denda belum dibayar/ })).toHaveTextContent('Rp 20.000');
    // Angka statistik tampil dengan animasi count-up; tunggu nilai akhirnya.
    await waitFor(
      () => {
        expect(screen.getByText('Saldo kas RT').nextElementSibling).toHaveTextContent('Rp 250.000');
        expect(kartu).toHaveTextContent('Rp 25.000');
      },
      { timeout: 3000 },
    );
  });
});
