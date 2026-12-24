import { useState } from 'react';

interface DoctorAvatarProps {
  src: string;
  name: string;
  size?: 'sm' | 'md' | 'lg' | 'xl';
  className?: string;
}

const SIZE_CLASSES: Record<NonNullable<DoctorAvatarProps['size']>, string> = {
  sm: 'w-11 h-11 rounded-xl text-sm',
  md: 'w-14 h-14 rounded-xl text-base',
  lg: 'w-16 h-16 rounded-2xl text-lg',
  xl: 'w-20 h-20 rounded-2xl text-xl',
};

function getInitials(name: string) {
  return name
    .replace(/^Dr\.\s*/i, '')
    .split(' ')
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() ?? '')
    .join('');
}

export function DoctorAvatar({ src, name, size = 'md', className = '' }: DoctorAvatarProps) {
  const [failed, setFailed] = useState(false);

  if (failed || !src) {
    return (
      <div
        className={`${SIZE_CLASSES[size]} bg-[#e8f0fe] text-[#1b52a4] dark:bg-[#1e3a5f] dark:text-blue-200 font-display font-bold flex items-center justify-center shrink-0 border border-[#d6e4f7] dark:border-slate-700 ${className}`}
        aria-label={name}
      >
        {getInitials(name)}
      </div>
    );
  }

  return (
    <img
      src={src}
      alt={name}
      referrerPolicy="no-referrer"
      onError={() => setFailed(true)}
      className={`${SIZE_CLASSES[size]} object-cover object-top shrink-0 border border-[#e2ebf7] dark:border-slate-700 bg-[#edf3fb] dark:bg-slate-800 ${className}`}
    />
  );
}
