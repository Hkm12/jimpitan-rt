import { QueryClient } from '@tanstack/react-query';
import type { ApiError } from '@/lib/http';

export function buatQueryClient(): QueryClient {
  return new QueryClient({
    defaultOptions: {
      queries: {
        staleTime: 30_000,
        refetchOnWindowFocus: false,
        // Jangan ulangi galat 4xx (validasi, akses, tidak ditemukan).
        retry: (jumlah, galat) => {
          const status = (galat as ApiError | undefined)?.status ?? 0;
          return status >= 500 || status === 0 ? jumlah < 1 : false;
        },
      },
      mutations: { retry: false },
    },
  });
}
