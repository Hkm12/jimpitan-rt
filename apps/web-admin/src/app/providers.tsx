import { useEffect, useState, type ReactNode } from 'react';
import { QueryClientProvider, type QueryClient } from '@tanstack/react-query';
import { buatQueryClient } from './query-client';
import { PenyediaToast } from '@/components/ui/Toast';
import { aturPenanganSesi } from '@/lib/http';
import { kunciAuth } from '@/features/auth/api';
import type { Profil } from '@/features/auth/types';
import { tandaiSesiBerakhir } from '@/features/auth/sesi';

/** Menyambungkan penanganan sesi global http client dengan cache TanStack Query. */
function PenghubungSesi({ qc }: { qc: QueryClient }) {
  useEffect(() => {
    aturPenanganSesi({
      sesiBerakhir: () => {
        if (qc.getQueryData(kunciAuth.saya)) tandaiSesiBerakhir();
        qc.removeQueries({ predicate: (q) => q.queryKey[0] !== 'auth' });
        qc.setQueryData(kunciAuth.saya, null);
      },
      wajibGantiPassword: () => {
        qc.setQueryData<Profil | null>(kunciAuth.saya, (lama) => (lama ? { ...lama, wajib_ganti_password: true } : lama));
      },
    });
    return () => aturPenanganSesi({});
  }, [qc]);
  return null;
}

export function Providers({ children, queryClient }: { children: ReactNode; queryClient?: QueryClient }) {
  const [qc] = useState(() => queryClient ?? buatQueryClient());
  return (
    <QueryClientProvider client={qc}>
      <PenghubungSesi qc={qc} />
      <PenyediaToast>{children}</PenyediaToast>
    </QueryClientProvider>
  );
}
