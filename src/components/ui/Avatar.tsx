import { type ReactNode } from 'react';
import { avatarColor, initials } from '../../lib/constants';

interface AvatarProps {
  name: string | null | undefined;
  url?: string | null;
  size?: 'xs' | 'sm' | 'md' | 'lg' | 'xl';
  className?: string;
}

const sizeMap = {
  xs: 'h-7 w-7 text-[10px]',
  sm: 'h-9 w-9 text-xs',
  md: 'h-11 w-11 text-sm',
  lg: 'h-14 w-14 text-base',
  xl: 'h-20 w-20 text-xl',
};

export function Avatar({ name, url, size = 'md', className = '' }: AvatarProps) {
  const seed = name ?? 'user';
  return (
    <div
      className={`relative shrink-0 rounded-full overflow-hidden flex items-center justify-center text-white font-bold
        ${sizeMap[size]} ${url ? '' : avatarColor(seed)} ${className}`}
    >
      {url ? (
        <img src={url} alt={name ?? 'avatar'} className="h-full w-full object-cover" />
      ) : (
        <span>{initials(name)}</span>
      )}
    </div>
  );
}

export function Badge({
  children,
  color = 'gray',
  className = '',
}: {
  children: ReactNode;
  color?: 'gray' | 'green' | 'amber' | 'red' | 'blue' | 'gold';
  className?: string;
}) {
  const colors = {
    gray: 'bg-ink-100 text-ink-700',
    green: 'bg-brand-100 text-brand-800',
    amber: 'bg-amber-100 text-amber-800',
    red: 'bg-red-100 text-red-700',
    blue: 'bg-sky-100 text-sky-800',
    gold: 'bg-gradient-to-r from-gold-500 to-gold-600 text-white',
  };
  return (
    <span className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-semibold ${colors[color]} ${className}`}>
      {children}
    </span>
  );
}
