import type { ReactElement, ReactNode } from 'react';
import { render } from '@testing-library/react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { MemoryRouter, Route, Routes } from 'react-router';
import { PenyediaToast } from '@/components/ui/Toast';

/** Render komponen dengan QueryClient, router memori, dan toast. */
export function renderDenganPenyedia(ui: ReactElement, { rute = '/uji', jalur = '/uji', ekstra }: { rute?: string; jalur?: string; ekstra?: ReactNode } = {}) {
  const qc = new QueryClient({ defaultOptions: { queries: { retry: false }, mutations: { retry: false } } });
  const hasil = render(
    <QueryClientProvider client={qc}>
      <PenyediaToast>
        <MemoryRouter initialEntries={[rute]}>
          <Routes>
            <Route path={jalur} element={ui} />
            <Route path="/ganti-password" element={<p>Halaman ganti password</p>} />
            <Route path="/" element={<p>Halaman dashboard</p>} />
          </Routes>
          {ekstra}
        </MemoryRouter>
      </PenyediaToast>
    </QueryClientProvider>,
  );
  return { ...hasil, qc };
}
