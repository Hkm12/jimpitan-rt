import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { Pagination } from './Pagination';

describe('Pagination', () => {
  it('menampilkan rentang & berpindah halaman', async () => {
    const onHalaman = vi.fn();
    render(<Pagination meta={{ halaman: 2, per_halaman: 25, total: 60, total_halaman: 3 }} onHalaman={onHalaman} />);
    expect(screen.getByText('26')).toBeInTheDocument();
    expect(screen.getByText('50')).toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: /Berikutnya/ }));
    expect(onHalaman).toHaveBeenCalledWith(3);
    await userEvent.click(screen.getByRole('button', { name: /Sebelumnya/ }));
    expect(onHalaman).toHaveBeenCalledWith(1);
  });
  it('tidak tampil bila data kosong', () => {
    const { container } = render(<Pagination meta={{ halaman: 1, per_halaman: 25, total: 0, total_halaman: 0 }} onHalaman={() => {}} />);
    expect(container).toBeEmptyDOMElement();
  });
});
