import type { StaticAvatarProps } from './static.js';

export function svgContainer(svg: string, { className, style, 'aria-label': label }: StaticAvatarProps) {
  return <span className={className} style={{ display: 'inline-flex', ...style }}
    role={label ? 'img' : undefined} aria-label={label} aria-hidden={!label || undefined}
    dangerouslySetInnerHTML={{ __html: svg }} />;
}
