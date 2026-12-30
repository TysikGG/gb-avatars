import { execFileSync } from 'node:child_process';
import { mkdtempSync, writeFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { createElement } from 'react';
import { renderToString } from 'react-dom/server';
import { Avatar, GbAvatar, Gravatar, StaticAvatar } from 'gb-avatars';
import * as core from 'gb-avatars/core';

assert.equal(Avatar, GbAvatar);
assert.equal(Avatar, Gravatar);
for (const component of [Avatar, StaticAvatar]) {
  const html = renderToString(createElement(component, { seed: 'alex', idPrefix: 'demo' }));
  assert.ok(html.includes(core.generateSVG({ seed: 'alex', idPrefix: 'demo' })));
}
assert.equal(core.generateSVG(), core.generateSVG({ shape: 'sparkle', color: '#00C972', eyeColor: '#000000' }));
for (const shape of ['', ' ', 'missing-shape']) {
  assert.equal(core.generateSVG({ shape }), core.generateSVG());
  assert.equal(core.generateSVG({ shape, seed: 0 }), core.generateSVG({ seed: 0 }));
}
assert.deepEqual(core.generateAvatar('alex'), { seed: 'alex', shape: 'egg', color: '#9159FE', eyeColor: '#092223' });
assert.notDeepEqual(core.generateAvatar(0), core.generateAvatar());
assert.match(core.generateSVG({ seed: 'alex', color: '#111111' }), /fill="#111111"/);
for (const shape of core.ALL_BUILTIN_SHAPES) {
  assert.doesNotMatch(core.generateSVG({ shape }), /NaN|Infinity|undefined/);
}
const require = createRequire(import.meta.url);
for (const subpath of Object.keys(require('../package.json').exports)) {
  const path = 'gb-avatars' + subpath.slice(1);
  assert.deepEqual(Object.keys(await import(path)).sort(), Object.keys(require(path)).sort());
}
const dir = mkdtempSync(join(tmpdir(), 'gb-package-'));
try {
  const [pack] = JSON.parse(execFileSync('npm', ['pack', '--json', '--pack-destination', dir], { encoding: 'utf8' }));
  const tarball = pack.filename;
  console.log('Pack:', pack.size, 'bytes compressed,', pack.unpackedSize, 'bytes unpacked');
  assert.ok(pack.size < 205000 && pack.unpackedSize < 570000, 'Inspect changes to package size');
  const run = (bin, args) => execFileSync(bin, args, { cwd: dir, stdio: 'inherit' });
  writeFileSync(join(dir, 'package.json'), '{"type":"module","private":true}');
  run('npm', ['install', '--offline', '--ignore-scripts', '--no-audit', '--no-fund', './' + tarball]);
  writeFileSync(join(dir, 'check.ts'), `
    import { generateAvatar } from 'gb-avatars/seed';
    import { generateSVG as snapshot, clearSVGCache } from 'gb-avatars/svg';
    import { generateSVG as portrait } from 'gb-avatars/lite';
    import { bunny } from 'gb-avatars/shapes';
    const options = { ...generateAvatar('alex'), shape: bunny() };
    clearSVGCache();
    if (portrait({ ...options, cache: false }) !== snapshot({ ...options, cache: true })) throw Error('Selective shape mismatch');
    import { createMotionPreset } from 'gb-avatars/motions';
    if (createMotionPreset('phase-shift', { speed: 2 }).duration !== 1.15) throw Error('Motion preset failed');
    import { generateSVG, hasAnimation, createSpring } from 'gb-avatars/core';
    if (!hasAnimation('spin') || createSpring(1).x !== 1 || !generateSVG().startsWith('<svg')) throw Error('Core failed');
  `);
  run(resolve('node_modules/.bin/tsc'), ['--strict', '--module', 'nodenext', '--target', 'es2022', 'check.ts']);
  run('node', ['check.js']);
  run('node', ['-e', "require('gb-avatars/core').generateSVG()"]);
} finally { rmSync(dir, { recursive: true, force: true }); }
console.log('Package, SSR and React-free TypeScript checks passed');

const inlineSvg = '<svg><path d="M0 0 L70 0 L30 80 Z"/></svg>';
const inline = core.generateSVG({ svg: inlineSvg });
for (let i = 0; i < 68; i++) core.generateSVG({ svg: inlineSvg, scale: 1 + i / 100 });
assert.equal(core.generateSVG({ svg: inlineSvg }), inline);
const scoped = core.generateSVG({ config: { motion: { defaultZoom: 0.9 } }, idPrefix: 'scoped' });
assert.notEqual(scoped, core.generateSVG({ idPrefix: 'scoped' }));
assert.equal(core.getEngineConfig().motion.defaultZoom, 0.6);
