import { useQuery } from '@tanstack/react-query';
import { ambilSaya, kunciAuth } from './api';

/** Profil yang sedang login (null = belum login). */
export function useSaya() {
  return useQuery({
    queryKey: kunciAuth.saya,
    queryFn: ambilSaya,
    staleTime: 5 * 60 * 1000,
    retry: false,
    refetchOnWindowFocus: true,
  });
}
