import assert from 'node:assert/strict';
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { chromium } from '@playwright/test';
import { ALL_BUILTIN_SHAPES, EXPRESSIONS, RECIPES_STATES, generateSVG } from 'gb-avatars/core';

const update = process.argv.includes('--update');
assert.ok(!update || !process.env.CI, 'Review and update the reference image locally');
const reference = 'test/fixtures/avatars.png';
const samples = [
  ...ALL_BUILTIN_SHAPES.map(shape => [shape, { shape }]),
  ...Object.keys(RECIPES_STATES).map(state => ['state/' + state, { state, seed: 42, shape: 'bunny' }]),
  ...EXPRESSIONS.map(expression => ['face/' + expression, { expression, shape: 'blob' }]),
  ['seed', { seed: 'alex' }],
  ['gaze', { shape: 'star', lookAt: [-0.75, 0.6], eyeGap: 0.45 }],
  ['inline', { svg: 'M 50 0 L 95 70 L 50 100 L 5 70 Z', color: '#1084fe' }]
];
const size = 128;
const frames = samples.map(([, options]) => generateSVG({ ...options, size, cache: false }));
const baseline = update ? null : readFileSync(reference).toString('base64');
const browser = await chromium.launch({ channel: 'chrome', args: ['--disable-gpu'] });
try {
  const page = await browser.newPage();
  const result = await page.evaluate(async ({ size, frames, baseline }) => {
    const canvas = document.createElement('canvas');
    const width = canvas.width = size * 10;
    const height = canvas.height = size * Math.ceil(frames.length / 10);
    const ctx = canvas.getContext('2d', { willReadFrequently: true });
    const loadImage = async src => {
      const img = new Image();
      img.src = src;
      await img.decode();
      return img;
    };
    ctx.fillStyle = '#292c38';
    ctx.fillRect(0, 0, width, height);
    for (const [i, svg] of frames.entries()) {
      const img = await loadImage('data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg));
      ctx.drawImage(img, (i % 10) * size, Math.floor(i / 10) * size);
    }
    const actual = canvas.toDataURL();
    if (!baseline) return { actual };
    const pixels = ctx.getImageData(0, 0, width, height);
    const expected = await loadImage('data:image/png;base64,' + baseline);
    if (expected.width !== width || expected.height !== height) throw Error('Reference dimensions changed');
    ctx.drawImage(expected, 0, 0);
    const ref = ctx.getImageData(0, 0, width, height).data;
    const changes = Array(frames.length).fill(0);
    for (let i = 0; i < ref.length; i += 4) {
      let delta = 0;
      for (let c = i; c < i + 3; c++) delta = Math.max(delta, Math.abs(pixels.data[c] - ref[c]));
      if (delta > 24) {
        const cell = Math.floor(i / 4 / width / size) * 10 + Math.floor((i / 4 % width) / size);
        changes[cell]++;
        pixels.data.set([255, 64, 96], i);
      } else {
        pixels.data.set([24, 24, 24], i);
      }
    }
    ctx.putImageData(pixels, 0, 0);
    return { actual, changes, diff: canvas.toDataURL() };
  }, { size, frames, baseline });
  const save = (path, url) => writeFileSync(path, Buffer.from(url.split(',')[1], 'base64'));
  if (update) {
    mkdirSync('test/fixtures', { recursive: true });
    save(reference, result.actual);
    console.log('Updated', reference);
  } else {
    // Ignore minor edge antialiasing differences, independently for each avatar.
    const failures = result.changes.flatMap((pixels, i) =>
      pixels > size * size * 0.0025 ? [samples[i][0] + ' (' + pixels + ' pixels)'] : []);
    if (failures.length) {
      mkdirSync('test-results/visual', { recursive: true });
      save('test-results/visual/actual.png', result.actual);
      save('test-results/visual/diff.png', result.diff);
      assert.fail('Changed avatars: ' + failures.join(', '));
    }
    console.log('Verified', frames.length, 'visual samples. Maximum changed pixels per avatar:', Math.max(...result.changes));
  }
} finally {
  await browser.close();
}
