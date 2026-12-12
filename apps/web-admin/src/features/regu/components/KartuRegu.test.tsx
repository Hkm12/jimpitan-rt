import { screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { renderDenganPenyedia } from '@/test/render';
import { buatAnggota, buatRegu, buatRumah } from '../uji-data';
import { KartuRegu } from './KartuRegu';

const regu = buatRegu(
  [buatAnggota({ tugas_id: 't1', nama: 'Budi', total_diterima: 4000 }), buatAnggota({ tugas_id: 't2', nama: 'Siti', status_tugas: 'berlangsung', total_diterima: 2000, uang_diserahkan: null })],
  [buatRumah('A-01', 'Budi'), buatRumah('A-02', null), buatRumah('A-03', 'Siti')],
);

const kodeTampil = () =>
  within(screen.getByRole('list', { name: 'Daftar rumah' }))
    .getAllByRole('listitem')
    .map((li) => li.querySelector('.font-semibold')?.textContent);

describe('KartuRegu', () => {
  it('menampilkan total regu dan menyaring rumah Semua/Belum/Sudah', async () => {
    renderDenganPenyedia(<KartuRegu data={regu} onSetor={() => {}} />);
    // Total regu tampil dengan animasi count-up; tunggu nilai akhirnya.
    await waitFor(() => expect(screen.getByTestId('total-regu-z-a')).toHaveTextContent('Rp 6.000'), { timeout: 3000 });
    expect(kodeTampil()).toEqual(['A-01', 'A-02', 'A-03']);
    await userEvent.click(screen.getByRole('button', { name: /Belum \(1\)/ }));
    expect(kodeTampil()).toEqual(['A-02']);
    await userEvent.click(screen.getByRole('button', { name: /Sudah \(2\)/ }));
    expect(kodeTampil()).toEqual(['A-01', 'A-03']);
    await userEvent.type(screen.getByLabelText('Cari rumah'), 'siti');
    expect(kodeTampil()).toEqual(['A-03']);
  });

  it('tombol Setor regu ini memanggil onSetor bila ada anggota siap', async () => {
    const onSetor = vi.fn();
    renderDenganPenyedia(<KartuRegu data={regu} onSetor={onSetor} />);
    expect(screen.getByText('1 petugas siap disetor ke bendahara.')).toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: 'Setor regu ini' }));
    expect(onSetor).toHaveBeenCalledWith(regu);
  });
});
