import { useQuery } from '@tanstack/react-query';
import { ambil, kirim } from '@/lib/http';
import type { ItemPengaturan, KunciPengaturan } from './types';

export const kunciPengaturan = { semua: ['pengaturan'] as const };

export const ambilPengaturan = () => ambil<ItemPengaturan[]>('/pengaturan');

export const simpanPengaturan = (pengaturan: Array<{ kunci: KunciPengaturan; nilai: string | number | null }>) =>
  kirim<ItemPengaturan[]>('put', '/pengaturan', { pengaturan });

export function usePengaturan() {
  return useQuery({ queryKey: kunciPengaturan.semua, queryFn: ambilPengaturan, staleTime: 5 * 60 * 1000 });
}

/** Nilai satu pengaturan dari cache (undefined bila belum dimuat). */
export function usePengaturanNilai(kunci: KunciPengaturan) {
  const { data } = usePengaturan();
  return data?.find((p) => p.kunci === kunci)?.nilai;
}
