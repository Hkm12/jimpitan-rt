import { createElement } from 'react';
import { focusManager, QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { act, render } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { opsiPantau, SELANG_PANTAU_MS, usePantau } from './api';

const ambil = vi.fn();
vi.mock('@/lib/http', () => ({
  ambil: (...a: unknown[]) => ambil(...a),
  ambilPaginasi: vi.fn(),
  kirim: vi.fn(),
}));

function Penguji() {
  usePantau({ tanggal: '2026-11-21' });
  return null;
}

describe('opsiPantau', () => {
  it('memakai refetchInterval ±10 detik dan berhenti di latar belakang', () => {
    const o = opsiPantau({ tanggal: '2026-11-21' });
    expect(SELANG_PANTAU_MS).toBe(10_000);
    expect(o.refetchInterval).toBe(10_000);
    expect(o.refetchIntervalInBackground).toBe(false);
    expect(o.queryKey).toEqual(['pantau', { tanggal: '2026-11-21' }]);
    expect(opsiPantau({}, false).refetchInterval).toBe(false);
  });
});

describe('usePantau', () => {
  beforeEach(() => {
    vi.useFakeTimers();
    ambil.mockReset().mockResolvedValue({ periode: null, tanggal: null, tanggal_tersedia: [], regu: [] });
  });
  afterEach(() => {
    focusManager.setFocused(undefined);
    vi.useRealTimers();
  });

  it('mengambil ulang tiap 10 detik dan berhenti saat tab tidak terlihat', async () => {
    const qc = new QueryClient({ defaultOptions: { queries: { retry: false } } });
    render(createElement(QueryClientProvider, { client: qc }, createElement(Penguji)));
    await act(() => vi.advanceTimersByTimeAsync(0));
    expect(ambil).toHaveBeenCalledTimes(1);
    expect(ambil).toHaveBeenCalledWith('/pantau', { tanggal: '2026-11-21' });

    await act(() => vi.advanceTimersByTimeAsync(SELANG_PANTAU_MS));
    expect(ambil).toHaveBeenCalledTimes(2);
    await act(() => vi.advanceTimersByTimeAsync(SELANG_PANTAU_MS));
    expect(ambil).toHaveBeenCalledTimes(3);

    // Tab disembunyikan → tidak ada pengambilan berkala.
    act(() => focusManager.setFocused(false));
    await act(() => vi.advanceTimersByTimeAsync(SELANG_PANTAU_MS * 3));
    expect(ambil).toHaveBeenCalledTimes(3);
  });
});
