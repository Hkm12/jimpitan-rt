import { cloneElement, isValidElement, useId, type ReactElement, type ReactNode } from 'react';
import { cn } from '@/lib/cn';

type Props = {
  label: string;
  galat?: string;
  bantuan?: ReactNode;
  wajib?: boolean;
  className?: string;
  children: ReactElement<{ id?: string; 'aria-invalid'?: boolean; 'aria-describedby'?: string }>;
};

/** Pembungkus label + input + pesan galat/bantuan. Menyambungkan id & aria otomatis. */
export function Field({ label, galat, bantuan, wajib, className, children }: Props) {
  const id = useId();
  const idInput = children.props.id ?? id;
  const idKet = `${idInput}-ket`;
  const anak = isValidElement(children)
    ? cloneElement(children, {
        id: idInput,
        'aria-invalid': galat ? true : undefined,
        'aria-describedby': galat || bantuan ? idKet : undefined,
      })
    : children;

  return (
    <div className={cn('space-y-1', className)}>
      <label htmlFor={idInput} className="block text-sm font-medium text-slate-700">
        {label}
        {wajib && (
          <span className="ml-0.5 text-red-600" aria-hidden="true">
            *
          </span>
        )}
      </label>
      {anak}
      {galat ? (
        <p id={idKet} className="text-xs text-red-600" role="alert">
          {galat}
        </p>
      ) : bantuan ? (
        <p id={idKet} className="text-xs text-slate-500">
          {bantuan}
        </p>
      ) : null}
    </div>
  );
}
