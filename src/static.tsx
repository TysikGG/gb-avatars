import { svgContainer } from './svg-container.js';
import type { CSSProperties } from 'react';
import { generateSVG } from './svg.js';
import type { StaticOptions } from './core/svg-cache.js';

export interface StaticAvatarProps extends StaticOptions {
  className?: string;
  style?: CSSProperties;
  'aria-label'?: string;
}

/** Hook-free entry point for React Server Components. */
export function StaticAvatar({ className, style, 'aria-label': label, ...options }: StaticAvatarProps) {
  return svgContainer(generateSVG(options), { className, style, 'aria-label': label });
}
