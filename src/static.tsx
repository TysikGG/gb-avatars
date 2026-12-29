import type { CSSProperties } from 'react';
import { generateSVG } from './core/avatar.js';
import type { AvatarOptions } from './core/types.js';

export interface StaticAvatarProps extends AvatarOptions {
  className?: string;
  style?: CSSProperties;
  'aria-label'?: string;
}

/** Hook-free entry point for React Server Components. */
export function StaticAvatar({ className, style, 'aria-label': label, ...options }: StaticAvatarProps) {
  const svg = generateSVG(options);
  return <span className={className} style={{ display: 'inline-flex', ...style }}
    role={label ? 'img' : undefined} aria-label={label} aria-hidden={!label || undefined}
    dangerouslySetInnerHTML={{ __html: svg }} />;
}
