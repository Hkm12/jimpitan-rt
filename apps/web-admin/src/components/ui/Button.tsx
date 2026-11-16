import type { ComponentProps, ReactNode } from 'react';
import { Link, type LinkProps } from 'react-router';
import { kelasTombol, type UkuranTombol, type VarianTombol } from './tombol';
import { Spinner } from './Spinner';

export type { UkuranTombol, VarianTombol } from './tombol';

type Props = ComponentProps<'button'> & {
  varian?: VarianTombol;
  ukuran?: UkuranTombol;
  memuat?: boolean;
  ikon?: ReactNode;
};

export function Button({ varian = 'primary', ukuran = 'md', memuat, ikon, className, children, disabled, type, ...rest }: Props) {
  return (
    <button
      type={type ?? 'button'}
      className={kelasTombol(varian, ukuran, className)}
      disabled={disabled || memuat}
      aria-busy={memuat || undefined}
      {...rest}
    >
      {memuat ? <Spinner className="h-4 w-4" /> : ikon}
      {children}
    </button>
  );
}

type PropsLink = LinkProps & { varian?: VarianTombol; ukuran?: UkuranTombol };

/** Tautan yang tampil seperti tombol. */
export function TombolLink({ varian = 'secondary', ukuran = 'md', className, ...rest }: PropsLink) {
  return <Link className={kelasTombol(varian, ukuran, className)} {...rest} />;
}
