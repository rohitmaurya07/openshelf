import { useState } from 'react';

export function AppLogo({ name, logo, size = 'md' }) {
  const [imgError, setImgError] = useState(false);

  const dims = {
    sm: 'w-9 h-9 text-sm',
    md: 'w-12 h-12 text-base',
    lg: 'w-16 h-16 text-xl',
  }[size] || 'w-12 h-12 text-base';

  const initials = (name || '?')
    .split(/\s+/)
    .slice(0, 2)
    .map((w) => w[0])
    .join('')
    .toUpperCase();

  if (logo && !imgError) {
    return (
      <img
        src={logo}
        alt={`${name} logo`}
        onError={() => setImgError(true)}
        className={`${dims} ui-media object-contain border border-hairline bg-[var(--bg-subtle)] p-1 shrink-0`}
        loading="lazy"
      />
    );
  }

  return (
    <div
      aria-hidden="true"
      className={`${dims} ui-media border border-hairline bg-[var(--bg-subtle)] flex items-center justify-center font-editorial font-semibold text-[var(--text-primary)] shrink-0`}
    >
      {initials}
    </div>
  );
}
