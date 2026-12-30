import { getEngineConfig, mergeConfig } from './config.js';
import { getAvatarAppearance } from './colors.js';
import { normalizeExpression } from './expressions.js';
import { createMotion, type MotionOptions } from './motion/motion.js';
import { resolveShape, normalizeAvatarContour } from './shapes.js';
import { registerCustomShape, forgetInlineShape, renderSvgString } from './rasterizer/svg-renderer.js';
import { configuredEyeLayout, SHAPE_EYE_LAYOUTS } from './geometry/shapes-table.js';
import type { AvatarOptions, BuiltinShape } from './types.js';

// Keep the v1 lookup order independent of additions to the public palettes.
const shapes: BuiltinShape[] = [
  'blob', 'cloud', 'square', 'sparkle', 'clover', 'heart', 'flower', 'teardrop',
  'tablet', 'wedge', 'house', 'star', 'hex', 'pebble', 'bean', 'egg', 'squircle',
  'capsule', 'cylinder', 'gem', 'crystal', 'shield', 'dome', 'arch', 'leaf', 'pumpkin'
];
const colors = ['#ffffff', '#936439', '#FF263C', '#FF6700', '#FF9800', '#00C972',
  '#00BCA6', '#1084FE', '#9159FE', '#FF309B', '#777777'];

function hash(text: string) {
  let h = 2166136261;
  for (let i = 0; i < text.length; i++) h = Math.imul(h ^ text.charCodeAt(i), 16777619);
  return h >>> 0;
}

export interface GeneratedAvatar {
  shape: BuiltinShape;
  color: string;
  eyeColor: string;
  seed?: string | number;
}

export function generateAvatar(seed?: string | number): GeneratedAvatar {
  if (seed === undefined) return { shape: 'sparkle', color: '#00C972', eyeColor: '#000000' };
  const n = hash(String(seed));
  return {
    seed, shape: shapes[n % shapes.length], color: colors[(n >>> 8) % colors.length],
    eyeColor: ['#000000', '#10162D', '#24162C', '#092223'][n >>> 30]
  };
}

const inline = new Map<string, string>();
function resolveBody(options: AvatarOptions, shape: string, cfg: ReturnType<typeof getEngineConfig>) {
  const svg = typeof options.svg === 'string' ? options.svg : options.svg?.outerHTML;
  const source = svg || (/^\s*(<|[Mm]\s*[\d.-])/.test(shape) ? shape : '');
  if (!source) {
    const body = resolveShape(shape);
    // A name can be empty or arrive before a custom contour has been registered.
    return { body: Object.prototype.hasOwnProperty.call(SHAPE_EYE_LAYOUTS, body)
      ? body : resolveShape(generateAvatar(options.seed).shape), ensure: () => {} };
  }

  const scale = options.scale ?? cfg.mesh.defaultScale;
  const eyeLayout = {
    width: cfg.eyes.baseEyeWidth, height: cfg.eyes.baseEyeHeight,
    gap: options.eyeGap ?? cfg.eyes.baseEyeGap, shiftY: options.eyeShiftY ?? cfg.eyes.eyeShiftY
  };
  const key = JSON.stringify([source, scale, eyeLayout]);
  const body = 'svg_' + hash(key).toString(36) + '_' + hash('inline:' + key).toString(36);
  // A mounted avatar can outlive a cache entry. Rebuild it on demand after eviction.
  function ensure() {
    if (inline.get(body) !== key) {
      const path = normalizeAvatarContour(source);
      if (!/^M/i.test(path)) throw new Error('Invalid SVG contour');
      registerCustomShape(body, { path, scale, eyeLayout });
    }
    inline.delete(body);
    inline.set(body, key);
    if (inline.size > 64) {
      const oldest = inline.keys().next().value!;
      inline.delete(oldest);
      forgetInlineShape(oldest);
    }
  }
  try {
    ensure();
    return { body, ensure };
  } catch {
    return { body: 'sphere', ensure: () => {} };
  }
}

export function prepareAvatar(options: AvatarOptions = {}) {
  const defaults = generateAvatar(options.seed);
  const config = mergeConfig(getEngineConfig(), options.config);
  const { body, ensure } = resolveBody(options, options.shape ?? defaults.shape, config);
  const appearance = getAvatarAppearance(options.color ?? defaults.color, options.eyeColor ?? defaults.eyeColor);
  const size = options.size ?? 120;
  const id = options.idPrefix ?? 'gb-avatar-' + hash(JSON.stringify([body, size, options.seed, appearance, options.expression, options.state, options.lookAt, options.eyeGap, options.eyeShiftY, options.config])).toString(36);
  const seed = options.seed === undefined ? undefined : hash(String(options.seed));
  const metrics = configuredEyeLayout(body, config.eyes);
  const layout = metrics && (seed !== undefined || options.eyeGap !== undefined || options.eyeShiftY !== undefined)
    ? {
      ...metrics,
      gap: options.eyeGap ?? metrics.gap * (seed === undefined ? 1 : 0.94 + ((seed >>> 16) % 13) / 100),
      shiftY: options.eyeShiftY ?? metrics.shiftY + (seed === undefined ? 0 : (((seed >>> 22) % 7) - 3) / 100)
    } : undefined;
  function create(callbacks: Pick<MotionOptions, 'onStateChange' | 'onReactionEnd' | 'onAnimationEnd' | 'isGazeAlways'> = {}) {
    const motion = createMotion({
      config: options.config ? config : undefined, body, seed, state: options.state,
      isGazeAlways: !!options.lookAt, ...callbacks
    });
    if (options.expression && options.expression !== 'auto') motion.setExpression(normalizeExpression(options.expression));
    if (options.lookAt) motion.setGaze(options.lookAt);
    for (let i = 0; i < 15; i++) motion.advance(0.016);
    return motion;
  }
  function frame(motion: ReturnType<typeof create>) {
    ensure();
    const snapshot = motion.frame();
    if (layout) snapshot.eyeLayout = layout;
    return snapshot;
  }
  function svg(motion = create()) {
    return renderSvgString(frame(motion), appearance, size, id);
  }
  return { create, svg, frame, body, appearance, config };
}

export function generateSVG(options: AvatarOptions = {}): string {
  return prepareAvatar(options).svg();
}
