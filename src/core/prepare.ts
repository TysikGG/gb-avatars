import { getEngineConfig, mergeConfig } from './config.js';
import { getAvatarAppearance } from './colors.js';
import { generateAvatar, hash } from './seed.js';
import { resolveShape, normalizeAvatarContour } from './shape-registry.js';
import { registerCustomShape, forgetInlineShape, hasShape, sparkle } from './rasterizer/svg-renderer.js';
import { configuredEyeLayout } from './geometry/shapes-table.js';
import type { AvatarOptions } from './types.js';

const inline = new Map<string, string>();
function resolveBody(options: AvatarOptions, shape: string, cfg: ReturnType<typeof getEngineConfig>) {
  const svg = typeof options.svg === 'string' ? options.svg : options.svg?.outerHTML;
  const source = svg || (/^\s*(<|[Mm]\s*[\d.-])/.test(shape) ? shape : '');
  if (!source) {
    const body = resolveShape(shape);
    // A name can be empty or arrive before a custom contour has been registered.
    const candidate = body === 'sparkle' || hasShape(body)
      ? body : resolveShape(generateAvatar(options.seed).shape);
    return { body: hasShape(candidate) ? candidate : sparkle(), ensure: () => {} };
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

export function prepareAppearance(options: AvatarOptions = {}) {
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
  return { body, seed, config, appearance, size, id, layout, ensure };
}
