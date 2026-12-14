import React, { useState } from 'react';

interface UserAvatarProps {
  src?: string;
  name: string;
  size?: 'xs' | 'sm' | 'lg';
  className?: string;
}

const SIZE_CLASSES = {
  xs: 'w-4 h-4 text-[9px]',
  sm: 'w-8 h-8 text-xs',
  lg: 'w-14 h-14 text-lg',
};

export const UserAvatar: React.FC<UserAvatarProps> = ({
  src,
  name,
  size = 'sm',
  className = '',
}) => {
  const [failed, setFailed] = useState(false);
  const initial = (name || 'T').trim().slice(0, 1).toUpperCase();
  const sizeCls = SIZE_CLASSES[size];

  if (!src || failed) {
    return (
      <span
        aria-label={name}
        className={`${sizeCls} rounded-full bg-teal-500/20 border border-teal-500/35 text-teal-400 font-display font-bold inline-flex items-center justify-center shrink-0 ${className}`}
      >
        {initial}
      </span>
    );
  }

  return (
    <img
      src={src}
      alt={name}
      referrerPolicy="no-referrer"
      onError={() => setFailed(true)}
      className={`${sizeCls} rounded-full object-cover ring-2 ring-teal-500/30 shrink-0 ${className}`}
    />
  );
};
