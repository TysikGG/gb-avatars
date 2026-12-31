import assert from 'node:assert/strict';
import { makeSnippet } from '../src/demo/snippet.ts';
import { build } from 'esbuild';
import { gzipSync } from 'node:zlib';
import { createRequire } from 'node:module';
import { createElement } from 'react';
import { renderToString } from 'react-dom/server';
import { generateSVG, ALL_BUILTIN_SHAPES, RECIPES_STATES, RECIPES_CLIPS } from 'gb-avatars/core';
import { Avatar } from 'gb-avatars';
import { StaticAvatar } from 'gb-avatars/static';

// Run each minified consumer in isolation. An import of the full library in this
// test process must not pre-register missing shapes in a selective build.
async function consumer(contents, maxGzip) {
  const { outputFiles: [file] } = await build({
    stdin: { contents, resolveDir: process.cwd(), loader: 'tsx' }, jsx: 'automatic',
    bundle: true, minify: true, write: false, platform: 'browser', target: 'es2020',
    format: 'cjs', external: ['react', 'react-dom']
  });
  assert.ok(gzipSync(file.contents).length < maxGzip, 'Bundle size regression in ' + contents);
  const module = { exports: {} };
  Function('module', 'require', file.text)(module, createRequire(import.meta.url));
  return { api: module.exports, text: file.text };
}

const seed = await consumer("export {generateAvatar} from 'gb-avatars/core'", 1000);
assert.deepEqual(seed.api.generateAvatar('alex'), { seed: 'alex', shape: 'egg', color: '#9159FE', eyeColor: '#092223' });
const lite = await consumer(`
  import { bunny } from 'gb-avatars/shapes';
  export { generateSVG } from 'gb-avatars/lite';
  export { StaticAvatar } from 'gb-avatars/lite/static';
  export const selected = bunny();
`, 31500);
assert.doesNotMatch(lite.text, /Spooky Ghost|Blocked_A|Working_A/);
assert.equal(lite.api.selected, 'bunny');
const options = { shape: 'bunny', seed: 0, expression: 'happy', lookAt: [0.2, -0.5], idPrefix: 'test' };
assert.equal(lite.api.generateSVG(options), generateSVG(options));
assert.equal(lite.api.generateSVG({ shape: 'ghost' }), generateSVG());
assert.equal(renderToString(createElement(lite.api.StaticAvatar, options)), renderToString(createElement(StaticAvatar, options)));

const interactive = await consumer(`
  import { heart } from 'gb-avatars/shapes';
  export { Avatar } from 'gb-avatars/lite/react';
  export const selected = heart();
`, 55000);
assert.doesNotMatch(interactive.text, /Spooky Ghost/);
const heart = { ...options, shape: interactive.api.selected, state: 'thinking' };
assert.ok(renderToString(createElement(interactive.api.Avatar, heart)).includes(generateSVG(heart)));
const full = await consumer("export {Avatar} from 'gb-avatars'", 65000);
assert.ok(renderToString(createElement(full.api.Avatar, options)).includes(generateSVG(options)));
const presets = await consumer("export {hasAnimation} from 'gb-avatars/core'", 3000);
assert.ok(presets.api.hasAnimation('spin'));

const shapes = await consumer(`
  export * as catalog from 'gb-avatars/shapes';
  export { generateSVG } from 'gb-avatars/lite';
`, 50000);
assert.deepEqual(Object.keys(shapes.api.catalog).sort(), [...ALL_BUILTIN_SHAPES].sort());
for (const name of ALL_BUILTIN_SHAPES) {
  const install = shapes.api.catalog[name];
  assert.equal(install(), name);
  assert.equal(install(), name);
  const props = { ...options, shape: name };
  assert.equal(shapes.api.generateSVG(props), generateSVG(props), name);
}

// The still sampler must match the initial React frame, including randomized
// idle phases, expression changes, gaze smoothing and custom timing.
let count = 0;
function compare(props) {
  const html = renderToString(createElement(Avatar, { ...props, isStatic: true }));
  assert.ok(html.includes(generateSVG(props)), JSON.stringify(props));
  count++;
}
for (const state of Object.keys(RECIPES_STATES)) {
  compare({ state, idPrefix: 'state' });
  compare({ ...options, state, config: { motion: { maxStepDt: 0.01 } } });
}
for (let seed = 0; seed < 100; seed++) compare({ seed, state: 'idle', idPrefix: 'seed' });
for (const [name, clip] of Object.entries(RECIPES_CLIPS)) {
  assert.equal(name, clip.name);
  for (const track of Object.values(clip.tracks)) {
    for (const key of track) {
      assert.equal(key.ease.length, 4);
      assert.ok(key.ease.every(Number.isFinite));
    }
  }
}
console.log('Verified isolated consumer bundles, all shape installers and', count, 'initial frames');

// Compile and run the actual Studio output without the full shape registry.
for (const props of [
  { options: { seed: 'alex', state: 'idle' } },
  { options: { shape: 'wedge', state: 'idle', expression: 'sleepy', config: { eyes: { baseEyeGap: 0.44 }, mesh: { defaultScale: 1.3 } } } },
  { options: { seed: 'x"&<>', shape: 'heart' } },
  { options: { shape: 'bunny', seed: 0, state: 'thinking' } },
  { options: { shape: 'ghost', state: 'working' }, still: true },
  { options: { shape: 'heart' }, still: true },
  { options: { shape: 'M0 0 L40 0 L20 60 Z' } },
  { options: { shape: 'bunny' }, preset: { id: 'wave', speed: 1.5, intensity: 1 } },
  { options: {} }
]) {
  props.options.idPrefix = 'studio';
  const expected = generateSVG(props.options);
  for (const lite of [false, true]) {
    // Standard with a preset includes both the full shape catalog and the motion catalog.
    const budget = props.preset && !lite ? 67000 : 65000;
    const react = await consumer(makeSnippet('React', props, lite).code, budget);
    assert.ok(renderToString(createElement(react.api.MyBot)).includes(expected), JSON.stringify(props));
    const { code, data } = makeSnippet('JavaScript', props, lite);
    assert.equal(makeSnippet('JSON', props).code, data);
    if (props.preset) {
      const { api } = await consumer(code, 30000);
      let movement;
      api.play({ poke(value) { movement = value; } });
      assert.ok(movement.duration > 0);
    } else {
      const js = await consumer(code + '\nexport { svg };', 65000);
      assert.equal(js.api.svg, expected);
    }
  }
}
console.log('Verified React and JavaScript Studio exports in isolation');
