import { generateSVG } from './index.js';
import type { StaticAvatarProps as FullProps } from '../static.js';
import { svgContainer } from '../svg-container.js';

export type StaticAvatarProps = Omit<FullProps, 'state'>;
export function StaticAvatar({ className, style, 'aria-label': label, ...options }: StaticAvatarProps) {
  return svgContainer(generateSVG(options), { className, style, 'aria-label': label });
}
