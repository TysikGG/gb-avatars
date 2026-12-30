import type { AvatarOptions } from './types.js';
import type { prepareAppearance } from './prepare.js';

export interface StaticOptions extends AvatarOptions {
  /** Reuse identical SVG strings on the server. Defaults to true outside the browser. */
  cache?: boolean;
}

// One LRU per module instance. Bound both the number of items and the total
// key + value length so a large custom contour cannot displace the whole cache.
const entries = new Map<string, string>();
const maxChars = 1_048_576;
let chars = 0;

export function clearSVGCache() {
  entries.clear();
  chars = 0;
}

type Context = ReturnType<typeof prepareAppearance> & { options: StaticOptions };

export function cachedSVG<T extends Context>(context: T, render: (context: T) => string): string {
  const { options, body, size, layout, appearance, config, seed, id } = context;
  if (!(options.cache ?? typeof window === 'undefined') || options.svg || body.startsWith('svg_')) {
    return render(context);
  }
  // Use resolved settings and model names, including the seed fallback in Lite.
  const key = JSON.stringify([body, size, layout, appearance, config, seed, id,
    options.state, options.expression, options.lookAt]);
  const hit = entries.get(key);
  if (hit !== undefined) {
    entries.delete(key);
    entries.set(key, hit);
    return hit;
  }
  const svg = render(context);
  const length = key.length + svg.length;
  if (length > 65_536) return svg;
  while (entries.size >= 256 || chars + length > maxChars) {
    const oldest = entries.keys().next().value!;
    chars -= oldest.length + entries.get(oldest)!.length;
    entries.delete(oldest);
  }
  chars += length;
  entries.set(key, svg);
  return svg;
}
