import { cn } from '@/lib/cn';
import logoNextara from '@/assets/logo-nextara.png';

export function Logo({ besar }: { besar?: boolean }) {
  return (
    <img
      src={logoNextara}
      alt="Logo NEXTARA"
      className={cn('shrink-0 rounded-lg object-cover', besar ? 'h-12 w-12' : 'h-8 w-8')}
    />
  );
}
