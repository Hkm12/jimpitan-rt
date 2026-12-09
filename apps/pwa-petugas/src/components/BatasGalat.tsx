import { Component, type ReactNode } from 'react';

/**
 * Error boundary: penangkap galat render/runtime di subtree layar.
 *
 * Tanpa boundary, satu galat render (atau lemparan di cleanup effect)
 * membuat React mencopot SELURUH root — petugas melihat layar putih total
 * tanpa jalan keluar (insiden 2026-12-09). Dengan boundary ini galat selalu
 * berhenti di tampilan cadangan yang masih bisa dipakai petugas.
 */
export class BatasGalat extends Component<
  {
    children: ReactNode;
    /** Tampilan pengganti saat galat tertangkap; `cobaLagi` menggambar ulang anak. */
    cadangan: (galat: Error, cobaLagi: () => void) => ReactNode;
  },
  { galat: Error | null }
> {
  state: { galat: Error | null } = { galat: null };

  static getDerivedStateFromError(galat: Error): { galat: Error } {
    return { galat };
  }

  componentDidCatch(galat: Error): void {
    // Tetap tercatat di konsol perangkat untuk diagnosis; aplikasi tidak mati.
    console.error('BatasGalat menangkap galat:', galat);
  }

  private readonly cobaLagi = (): void => {
    this.setState({ galat: null });
  };

  render(): ReactNode {
    if (this.state.galat) return this.props.cadangan(this.state.galat, this.cobaLagi);
    return this.props.children;
  }
}
