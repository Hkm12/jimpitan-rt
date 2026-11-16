import { screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { ApiError } from '@/lib/http';
import { renderDenganPenyedia } from '@/test/render';
import { buatAnggota, buatRegu } from '../uji-data';
import { DialogSetorRegu } from './DialogSetorRegu';

const setorRegu = vi.fn();
vi.mock('../api', () => ({
  kunciRegu: { setoran: ['setoran-regu'] },
  setorRegu: (...a: unknown[]) => setorRegu(...a),
}));

const regu = buatRegu([
  buatAnggota({ tugas_id: 't1', nama: 'Budi', total_diterima: 4000, uang_diserahkan: 4000 }),
  buatAnggota({ tugas_id: 't2', nama: 'Siti', total_diterima: 1000, uang_diserahkan: 1000 }),
  buatAnggota({ tugas_id: 't3', nama: 'Andi', status_tugas: 'berlangsung', total_diterima: 2000, uang_diserahkan: null }),
]);

const total = () => screen.getByTestId('total-gabungan');

describe('DialogSetorRegu', () => {
  beforeEach(() => {
    setorRegu.mockReset();
  });

  it('mencentang anggota yang sudah menyerahkan, menghitung total gabungan & selisih', async () => {
    renderDenganPenyedia(<DialogSetorRegu regu={regu} onTutup={() => {}} />);
    expect(screen.getByLabelText('Setor Budi')).toBeChecked();
    expect(screen.getByLabelText('Setor Siti')).toBeChecked();
    const andi = screen.getByLabelText('Setor Andi');
    expect(andi).not.toBeChecked();
    expect(andi).toBeDisabled();
    expect(screen.getByText('Belum menyerahkan uang')).toBeInTheDocument();
    expect(total()).toHaveTextContent('Rp 5.000');

    await userEvent.type(screen.getByLabelText(/Uang dihitung bendahara/), '4500');
    expect(screen.getByTestId('selisih')).toHaveTextContent('Selisih -Rp 500');

    await userEvent.click(screen.getByLabelText('Setor Siti'));
    expect(total()).toHaveTextContent('Rp 4.000');
    expect(screen.getByTestId('selisih')).toHaveTextContent('Selisih +Rp 500');

    await userEvent.click(screen.getByLabelText('Setor Siti'));
    await userEvent.clear(screen.getByLabelText(/Uang dihitung bendahara/));
    await userEvent.click(screen.getByRole('button', { name: 'Isi sama dengan total tercatat' }));
    expect(screen.getByTestId('selisih')).toHaveTextContent('Cocok');
  });

  it('mewajibkan catatan bila uang berbeda lalu mengirim setoran dan menampilkan nomor kas', async () => {
    setorRegu.mockResolvedValue({
      id: 's1', tanggal_tugas: '2026-11-21', regu: 'Blok A', zona_id: 'z-a', jumlah_tugas: 2, total_tercatat: 5000,
      uang_diterima_admin: 4500, selisih: -500, catatan: 'Kurang 500', kas: { id: 'k1', nomor: 'KM-2026-000007', nominal: 4500 }, created_at: '',
    });
    renderDenganPenyedia(<DialogSetorRegu regu={regu} onTutup={() => {}} />);
    await userEvent.type(screen.getByLabelText(/Uang dihitung bendahara/), '4500');
    await userEvent.click(screen.getByRole('button', { name: /Setor & catat kas/ }));
    expect(await screen.findByText('Catatan wajib diisi karena uang dihitung berbeda dari total tercatat regu.')).toBeInTheDocument();
    expect(setorRegu).not.toHaveBeenCalled();

    await userEvent.type(screen.getByLabelText(/^Catatan/), 'Kurang 500');
    await userEvent.click(screen.getByRole('button', { name: /Setor & catat kas/ }));
    await waitFor(() =>
      expect(setorRegu).toHaveBeenCalledWith({
        periode_id: 'per-1', tanggal_tugas: '2026-11-21', zona_id: 'z-a', tugas_ids: ['t1', 't2'], uang_diterima_admin: 4500, catatan: 'Kurang 500',
      }),
    );
    expect(await screen.findByText('KM-2026-000007')).toBeInTheDocument();
    expect(screen.getByRole('link', { name: /Lihat rincian setoran/ })).toHaveAttribute('href', '/setoran-regu/s1');
  });

  it('memetakan galat TUGAS_BELUM_DISERAHKAN ke baris anggota', async () => {
    setorRegu.mockRejectedValue(
      new ApiError(409, 'TUGAS_BELUM_DISERAHKAN', 'Tugas berikut belum diserahkan atau sudah diverifikasi: Siti.', { tugas_ids: ['t2'] }),
    );
    renderDenganPenyedia(<DialogSetorRegu regu={regu} onTutup={() => {}} />);
    await userEvent.click(screen.getByRole('button', { name: 'Isi sama dengan total tercatat' }));
    await userEvent.click(screen.getByRole('button', { name: /Setor & catat kas/ }));
    expect(await screen.findByText('Tugas berikut belum diserahkan atau sudah diverifikasi: Siti.')).toBeInTheDocument();
    const barisSiti = screen.getByLabelText('Setor Siti').closest('li')!;
    expect(within(barisSiti).getByText('Belum diserahkan atau sudah diverifikasi')).toBeInTheDocument();
    const barisBudi = screen.getByLabelText('Setor Budi').closest('li')!;
    expect(within(barisBudi).queryByText('Belum diserahkan atau sudah diverifikasi')).not.toBeInTheDocument();
  });
});
