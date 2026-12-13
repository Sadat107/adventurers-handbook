import React from 'react';
import { cn, getInitials } from '@/lib/utils';

export interface UserAvatarProps {
  src?: string | null;
  name?: string | null;
  username?: string | null;
  size?: 'xs' | 'sm' | 'md' | 'lg' | 'xl';
  className?: string;
}

const sizeClasses: Record<NonNullable<UserAvatarProps['size']>, string> = {
  xs: 'h-6 w-6 text-[10px] rounded-full',
  sm: 'h-8 w-8 text-xs rounded-full',
  md: 'h-10 w-10 text-sm rounded-xl',
  lg: 'h-16 w-16 text-xl rounded-2xl',
  xl: 'h-20 w-20 text-2xl rounded-2xl',
};

/**
 * Renders the user's image ONLY when an authorized avatar URL is provided;
 * otherwise renders letter initials from display name or username.
 */
export function UserAvatar({ src, name, username, size = 'sm', className }: UserAvatarProps) {
  const label = (name || username || 'A').trim();

  if (src) {
    return (
      // eslint-disable-next-line @next/next/no-img-element
      <img
        src={src}
        alt={name || (username ? `@${username}` : 'User avatar')}
        className={cn(
          'shrink-0 border border-border object-cover bg-surface',
          sizeClasses[size],
          className,
        )}
      />
    );
  }

  return (
    <span
      className={cn(
        'flex shrink-0 items-center justify-center border border-primary/25 bg-primary/15 font-bold text-primary select-none',
        sizeClasses[size],
        className,
      )}
    >
      {getInitials(label)}
    </span>
  );
}
