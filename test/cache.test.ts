import assert from 'node:assert/strict';
import {
  clearSVGCache, generateSVG, registerCustomShape, resetEngineConfig, updateEngineConfig
} from '../src/core/index';
import { cachedSVG } from '../src/core/svg-cache';
import { stillContext, renderPortrait } from '../src/core/still';

const options = { shape: 'bunny', seed: 1, state: 'thinking', idPrefix: 'entry' } as const;
const first = generateSVG(options);
assert.equal(first, generateSVG({ ...options, cache: false }));
assert.notEqual(first, renderPortrait(options));
for (const change of [
  { state: 'idle' }, { seed: 2 }, { idPrefix: 'entry2' }, { color: '#104080' },
  { expression: 'angry' }, { lookAt: [0.55, -0.75] as [number, number] }, { size: 96 },
  { eyeGap: 0.6 }
] as const) {
  const changed = generateSVG({ ...options, ...change });
  assert.notEqual(first, changed, JSON.stringify(change));
  assert.equal(changed, generateSVG({ ...options, ...change, cache: false }));
}
// A clip may have its own zoom track. A portrait always uses defaultZoom.
const portrait = renderPortrait(options);
const config = { motion: { defaultZoom: 0.45 } };
const zoomed = renderPortrait({ ...options, config });
assert.notEqual(portrait, zoomed);
updateEngineConfig(config);
assert.equal(zoomed, renderPortrait(options));
resetEngineConfig();
assert.equal(portrait, renderPortrait(options));
const badge = { shape: 'badge', idPrefix: 'custom' };
registerCustomShape('badge', { path: 'M0 0 L50 0 L30 80 Z' });
const triangle = generateSVG(badge);
registerCustomShape('badge', { path: 'M0 0 L50 0 L50 80 L0 80 Z' });
assert.notEqual(triangle, generateSVG(badge));

clearSVGCache();
let calls = 0;
const read = (i: number, cache?: boolean) =>
  cachedSVG(stillContext({ idPrefix: String(i), cache }), () => String(++calls));
for (let i = 0; i < 256; i++) read(i);
assert.equal(read(0), '1');
read(256);
assert.equal(read(0), '1');
assert.notEqual(read(1), '2');
assert.notEqual(read(0, false), '1');
clearSVGCache();
assert.notEqual(read(0), '1');
const large = stillContext({ idPrefix: 'large' });
cachedSVG(large, () => 'x'.repeat(65537));
assert.equal(cachedSVG(large, () => 'new'), 'new');
const inline = stillContext({ svg: 'M0 0 L50 0 L30 80 Z' });
cachedSVG(inline, () => 'first');
assert.equal(cachedSVG(inline, () => 'second'), 'second');
console.log('Verified SVG cache keys, shape changes, bypass, bounds and eviction');
