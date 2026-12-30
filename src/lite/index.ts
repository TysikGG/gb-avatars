export { renderPortrait as generateSVG } from '../core/still.js';
export { registerCustomShape } from '../core/shape-registry.js';
export { generateAvatar } from '../seed.js';
export { clearSVGCache } from '../core/svg-cache.js';
export type StaticOptions = Omit<import('../core/svg-cache.js').StaticOptions, 'state'>;
