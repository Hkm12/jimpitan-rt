import { useQuery } from '@tanstack/react-query';
import { ambil } from '@/lib/http';
import type { DataDashboard } from './types';

export const kunciDashboard = ['dashboard'] as const;

export function useDashboard() {
  return useQuery({
    queryKey: kunciDashboard,
    queryFn: () => ambil<DataDashboard>('/dashboard'),
    refetchInterval: 60_000,
  });
}
