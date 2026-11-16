import { createContext, useContext } from 'react';

export type NadaToast = 'sukses' | 'galat' | 'info';
export type FungsiToast = (pesan: string, nada?: NadaToast) => void;

export const KonteksToast = createContext<FungsiToast>(() => {});

/** Menampilkan notifikasi singkat: `const toast = useToast(); toast('Tersimpan')`. */
export function useToast(): FungsiToast {
  return useContext(KonteksToast);
}
