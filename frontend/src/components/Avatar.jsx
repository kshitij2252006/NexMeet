import { useState } from 'react';
import { resolveAssetUrl } from '../services/api';
import { getInitials } from '../utils/formatters';

const GRADIENTS = [
  'from-emerald-600 to-teal-600',
  'from-sky-600 to-cyan-600',
  'from-slate-700 to-slate-900',
  'from-amber-600 to-orange-600',
  'from-teal-600 to-emerald-700',
];

function pickGradient(name = '') {
  let hash = 0;
  for (let i = 0; i < name.length; i += 1) {
    hash = name.charCodeAt(i) + ((hash << 5) - hash);
  }
  return GRADIENTS[Math.abs(hash) % GRADIENTS.length];
}

export default function Avatar({ src, name = 'User', size = 'md', className = '' }) {
  const [imgError, setImgError] = useState(false);

  const sizes = {
    xs: 'w-6 h-6 text-[10px]',
    sm: 'w-8 h-8 text-xs',
    md: 'w-10 h-10 text-sm',
    lg: 'w-14 h-14 text-lg',
    xl: 'w-20 h-20 text-2xl',
  };

  const resolved = src ? resolveAssetUrl(src) : '';

  if (resolved && !imgError) {
    return (
      <img
        src={resolved}
        alt={name}
        onError={() => setImgError(true)}
        className={`${sizes[size] || sizes.md} rounded-full object-cover ring-2 ring-stone-200 dark:ring-white/15 shrink-0 ${className}`}
      />
    );
  }

  return (
    <div
      className={`${sizes[size] || sizes.md} rounded-full bg-gradient-to-br ${pickGradient(
        name
      )} text-white font-bold flex items-center justify-center shrink-0 select-none shadow-inner ${className}`}
    >
      {getInitials(name)}
    </div>
  );
}
