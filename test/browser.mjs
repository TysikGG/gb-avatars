import { chromium, expect } from '@playwright/test';
import { build } from 'vite';
import { mkdtempSync, writeFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { resolve, join } from 'node:path';
import { pathToFileURL } from 'node:url';
import { createElement as h } from 'react';
import { renderToString } from 'react-dom/server';
import { Avatar, AvatarProvider } from 'gb-avatars';

const dir = mkdtempSync(join(tmpdir(), 'gb-browser-'));
const browser = await chromium.launch({ channel: 'chrome', args: ['--enable-precise-memory-info'] });
try {
  const page = await browser.newPage();
  const errors = [];
  page.on('pageerror', e => errors.push(e.message));
  page.on('console', e => { if (e.type() === 'error') errors.push(e.text()); });
  const html = renderToString(h(AvatarProvider, { config: { motion: { defaultZoom: 0.75 } } },
    h(Avatar, { state: 'waking', idPrefix: 'test', size: 120, seed: 'alice', color: 'red',
      autoBlink: false, 'aria-label': 'Test avatar' }), h('output', null, 'waking')));
  await build({ configFile: false, logLevel: 'error', define: { 'process.env.NODE_ENV': '"production"' },
    build: { outDir: dir, lib: { entry: resolve('test/browser.tsx'), formats: ['iife'], name: 'fixture', fileName: () => 'test.js' } } });
  const file = join(dir, 'fixture.html');
  writeFileSync(file, '<!doctype html><main>' + html + '</main><script src="test.js"></script>');
  await page.goto(pathToFileURL(file).href);
  await page.waitForFunction(() => window.firstMotion, undefined, { timeout: 5000 });
  await page.evaluate(() => window.resize());
  await expect(page.locator('svg')).toHaveAttribute('width', '150');
  await expect(page.locator('output')).toHaveText('idle');
  expect(await page.evaluate(() => window.firstMotion === window.avatar.current.getMotion()
    && window.firstSVG === document.querySelector('svg') && window.avatar.current.getState() === 'idle')).toBe(true);
  const elapsed = await page.evaluate(async () => {
    const start = window.firstMotion.time;
    for (let i = 0; i < 15; i++) {
      await new Promise(requestAnimationFrame);
      window.setLookAt([i / 15, 0.5]);
    }
    window.setLookAt(null);
    return Math.abs(window.firstMotion.time - start);
  });
  expect(elapsed).toBeGreaterThan(0.05);
  await page.getByRole('button').press('Enter');
  await page.waitForFunction(() => window.events.includes('end spin'), undefined, { timeout: 5000 });
  expect(await page.evaluate(() => window.events)).toEqual(['start spin', 'end spin']);
  expect(await page.evaluate(() => {
    const doc = new DOMParser().parseFromString(window.avatar.current.toSVG(), 'image/svg+xml');
    const svg = document.querySelector('svg');
    return svg.querySelector('path').getAttribute('d') === doc.querySelector('path').getAttribute('d');
  })).toBe(true);
  await page.evaluate(() => {
    window.avatar.current.poke(window.hop);
    window.setLookAt([0, 0]);
  });
  await page.waitForFunction(() => window.events.includes('end tiny-hop'));
  await page.getByRole('button').click();
  await page.waitForFunction(() => window.events.length >= 6);
  expect(await page.evaluate(() => window.events.slice(2))).toEqual([
    'start tiny-hop', 'end tiny-hop', 'start tiny-hop', 'end tiny-hop'
  ]);
  await page.evaluate(() => window.setLookAt(null));
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.waitForTimeout(120);
  const paused = await page.evaluate(() => window.firstMotion.time);
  await page.waitForTimeout(150);
  expect(await page.evaluate(() => window.firstMotion.time)).toBe(paused);
  await page.emulateMedia({ reducedMotion: 'no-preference' });
  await page.evaluate(() => { document.querySelector('main').style.marginTop = '3000px'; });
  await page.waitForTimeout(200);
  const outside = await page.evaluate(() => window.firstMotion.time);
  await page.waitForTimeout(150);
  expect(await page.evaluate(() => window.firstMotion.time)).toBe(outside);
  await page.evaluate(() => { document.querySelector('main').style.marginTop = '0'; });
  await page.waitForFunction(t => window.firstMotion.time !== t, outside, { timeout: 3000 });

  await page.evaluate(() => window.requestState('working'));
  await page.waitForFunction(() => window.firstMotion.state === 'working' && window.firstMotion.time > .35);
  await page.evaluate(() => window.requestState('working'));
  await page.waitForFunction(() => window.firstMotion.time < .2, undefined, { timeout: 1000 });

  if (process.argv.includes('--bench') || process.env.GB_BENCH === '1') {
    const samples = [];
    for (const count of [1, 10, 50, 100]) {
      await page.evaluate(n => window.setCount(n), count);
      await expect(page.locator('svg')).toHaveCount(count);
      await page.waitForTimeout(350);
      const data = await page.evaluate(async () => {
        const times = [];
        let updates = 0;
        const observer = new MutationObserver(() => updates++);
        observer.observe(document.querySelector('svg'), { attributes: true, subtree: true });
        const start = performance.now();
        let last = start;
        while (last - start < 2000) {
          await new Promise(requestAnimationFrame);
          window.dispatchEvent(new PointerEvent('pointermove', { clientX: 400 + 380 * Math.sin(last / 370), clientY: 200 + 160 * Math.cos(last / 240) }));
          const now = performance.now();
          times.push(now - last);
          last = now;
        }
        observer.disconnect();
        times.sort((a, b) => a - b);
        return { svgUpdatesPerSec: (updates * 1000 / (last - start)).toFixed(1), fps: (times.length * 1000 / (last - start)).toFixed(1), p95ms: times[Math.floor(times.length * 0.95)].toFixed(1),
          heapMiB: (performance.memory.usedJSHeapSize / 1048576).toFixed(1) };
      });
      console.log(count, data);
      samples.push({ count, ...Object.fromEntries(Object.entries(data).map(([k, v]) => [k, Number(v)])) });
    }
    writeFileSync(resolve('dist/benchmark.json'), JSON.stringify({ chrome: browser.version(), samples }, null, 2));
  }

  await page.goto(pathToFileURL(resolve('dist/index.html')).href);
  const hero = page.getByRole('button', { name: 'Spin avatar', exact: true });
  await expect(hero.locator('svg')).toBeVisible();
  const performanceMode = page.getByLabel('Performance', { exact: true });
  for (const mode of ['quality', 'balanced', 'eco', 'static']) {
    await performanceMode.selectOption(mode);
    await expect(performanceMode).toHaveValue(mode);
  }
  const staticSvg = page.locator('.avatar-stage svg');
  await expect(page.locator('.snippet')).toContainText("from 'gb-avatars/static'");
  const stopped = await staticSvg.innerHTML();
  await page.mouse.move(17, 91);
  await page.waitForTimeout(140);
  expect(await staticSvg.innerHTML()).toEqual(stopped);
  await performanceMode.selectOption('auto');
  await page.getByLabel('Seed', { exact: true }).fill('alex');
  await expect(hero.locator('svg use').last()).toHaveAttribute('fill', '#9159FE');
  await expect(page.locator('pre')).toContainText('alex');
  const snippet = page.locator('.snippet');
  await expect(snippet).toContainText("from 'gb-avatars'");
  await expect(snippet).toContainText('seed="alex"');
  await page.getByRole('button', { name: 'Lite', exact: true }).click();
  await expect(snippet).toContainText("from 'gb-avatars/lite/react'");
  await expect(snippet).toContainText('egg();');
  const button = name => page.getByRole('button', { name, exact: true });
  await expect(page.locator('.tab-buttons button')).toHaveText(['Avatar', 'Behavior', 'Motion', 'Settings']);
  await expect(button('InDev')).toHaveCount(0);
  await expect(page.locator('.shape-grid button')).toHaveCount(40);
  await button('Characters').click();
  await button('bunny').click();
  await expect(snippet).toContainText('const shape = bunny();');
  await expect(snippet).toContainText('shape={shape}');
  await button('Standard').click();
  await expect(snippet).not.toContainText('gb-avatars/shapes');
  await expect(snippet).not.toContainText('egg();');
  const format = page.getByLabel('Export format');
  await format.selectOption('JavaScript');
  await expect(snippet).toContainText("from 'gb-avatars/svg'");
  await format.selectOption('JSON');
  await expect(snippet).not.toContainText('import');
  await format.selectOption('React');
  await expect(page.locator('.snippet')).toContainText('shape="bunny"');
  await button('Behavior').click();
  await button('Sequence').click();
  await page.getByRole('button', { name: 'Play sequence' }).click();
  await expect(page.locator('.live-state')).toHaveText('listening');
  await page.getByRole('button', { name: 'Stop', exact: true }).click();
  await button('States & reactions').click();
  for (const name of ['Agent Activity', 'Expression', 'Reactions', 'Presentation']) {
    await expect(page.getByRole('heading', { name, exact: true })).toBeVisible();
  }
  await button('Coding').click();
  await button('Shy').click();
  await button('Laugh').click();
  await expect(page.locator('.live-state')).toHaveText('laugh');
  await expect(page.locator('.live-state')).toHaveText('coding');
  await expect(button('Shy')).toHaveAttribute('aria-pressed', 'true');
  await button('360° Rotation').click();
  await expect(page.locator('.live-state')).toHaveText('turntable');
  await button('Exit presentation').click();
  await expect(page.getByRole('heading', { name: 'Effects' })).toHaveCount(0);
  await button('Searching').click();
  await expect(hero.locator('svg')).not.toHaveAttribute('data-effect');
  await expect(button('Drag')).toHaveCount(0);
  await hero.scrollIntoViewIfNeeded();
  const box = await hero.boundingBox();
  await page.mouse.move(box.x + 60, box.y + 60);
  await page.mouse.down();
  await page.mouse.move(box.x + 130, box.y + 85, { steps: 6 });
  await expect(hero).toHaveCSS('translate', 'none');
  await expect(hero).toHaveCSS('touch-action', 'auto');
  await page.mouse.up();
  await expect.poll(async () => Math.abs((await hero.boundingBox()).x - box.x)).toBeLessThan(1);
  for (const format of ['SVG', 'PNG']) {
    const download = page.waitForEvent('download', { timeout: 5000 });
    await page.getByRole('button', { name: 'Save ' + format }).click();
    const item = await download;
    expect(await item.failure()).toBeNull();
    expect(item.suggestedFilename()).toBe('avatar.' + format.toLowerCase());
  }
  await page.getByRole('button', { name: 'Share', exact: true }).click();
  await page.reload();
  await expect(page.getByLabel('Seed', { exact: true })).toHaveValue('alex');
  await expect(button('bunny')).toHaveAttribute('aria-pressed', 'true');
  await button('Behavior').click();
  await expect(button('Searching')).toHaveAttribute('aria-pressed', 'true');
  await expect(page.locator('pre')).not.toContainText('"effect"');
  await button('Settings').click();
  await page.getByRole('button', { name: /Motion & Timing/ }).click();
  const zoom = page.getByLabel('Default Camera Zoom');
  await zoom.fill('0.4');
  const small = await hero.locator('svg').innerHTML();
  await zoom.fill('0.9');
  await expect.poll(() => hero.locator('svg').innerHTML()).not.toEqual(small);
  await page.getByLabel('Blink Duration', { exact: true }).fill('0.8');
  await expect(page.locator('.live-state')).toHaveText('Blink');
  const beforeBlink = await hero.locator('svg').innerHTML();
  await expect.poll(() => hero.locator('svg').innerHTML(), { timeout: 900 }).not.toEqual(beforeBlink);
  for (const [label, value] of [
    ['Blink Reopen Bounce', '1.2'], ['Expression Morph Duration', '0.7'],
    ['Blink Expression Morph (Lid Morph)', '0.9'], ['Look Transition Duration', '1.1']
  ]) {
    await page.getByLabel(label, { exact: true }).fill(value);
    const start = await hero.locator('svg').innerHTML();
    await expect.poll(() => hero.locator('svg').innerHTML(), { timeout: 900 }).not.toEqual(start);
  }
  await button('Exit preview').click();
  await expect(page.locator('.preview-column .snippet .syntax-key').first()).toBeVisible();
  await button('Motion').click();
  await button('Keyframe editor').click();
  const pose = page.getByRole('img', { name: 'Animation preview' }).locator('svg');
  const range = async (label, value) => page.getByRole('slider', { name: label, exact: true }).fill(String(value));
  await expect(pose).toBeVisible();
  await button('New').click();
  await page.getByLabel('Animation name').fill('Test pose');
  const rest = await pose.innerHTML();
  const originalWidth = (await pose.boundingBox()).width;
  const codeBeforeZoom = await page.locator('.snippet').innerText();
  await button('Zoom out').click();
  await expect(button('Reset preview zoom')).toHaveText('90%');
  expect((await pose.boundingBox()).width).toBeCloseTo(originalWidth * .9, 2);
  await button('Zoom in').click();
  await button('Zoom in').click();
  expect((await pose.boundingBox()).width).toBeCloseTo(originalWidth * 1.1, 2);
  await button('Reset preview zoom').click();
  expect((await pose.boundingBox()).width).toBe(originalWidth);
  expect(await page.locator('.snippet').innerText()).toBe(codeBeforeZoom);
  await range('Roll', 45);
  await expect.poll(() => pose.innerHTML()).not.toEqual(rest);
  await range('Playhead', 25);
  await button('+ Keyframe').click();
  await range('Lift', .4);
  const marker = button('Keyframe 25%');
  const track = await page.locator('.keyline').boundingBox();
  const handle = await marker.boundingBox();
  await page.mouse.move(handle.x + handle.width / 2, handle.y + handle.height / 2);
  await page.mouse.down();
  await page.mouse.move(track.x + track.width * .37, handle.y, { steps: 6 });
  await expect(button('Keyframe 37%')).toBeVisible();
  await page.mouse.up();
  await button('Undo / redo').click();
  await marker.click();
  await marker.press('ArrowRight');
  await expect(button('Keyframe 26%')).toBeVisible();
  await expect(page.locator('.preview-column .snippet .syntax-number').first()).toBeVisible();
  await range('Frame time', 30);
  await page.getByLabel('Easing').selectOption('linear');
  await expect(page.locator('.snippet')).toContainText('"at": 0.3');
  await expect(page.locator('.snippet')).toContainText('"easing": "linear"');
  await button('Remove').click();
  await expect(button('Keyframe 30%')).toHaveCount(0);
  await button('Undo / redo').click();
  await button('Keyframe 30%').click();
  await button('Rewind').click();
  await expect.poll(() => pose.innerHTML()).toEqual(rest);
  await button('Play').click();
  await expect.poll(() => pose.innerHTML()).not.toEqual(rest);
  await button('Pause').click();
  await page.waitForTimeout(80);
  const still = await pose.innerHTML();
  await page.waitForTimeout(100);
  expect(await pose.innerHTML()).toEqual(still);
  await page.reload();
  await button('Motion').click();
  await button('Keyframe editor').click();
  await expect(page.getByLabel('Animation name')).toHaveValue('Test pose');
  await expect(button('Keyframe 30%')).toBeVisible();
  const project = page.locator('.animator input[type=file]');
  const load = json => project.setInputFiles({ name: 'project.json', mimeType: 'application/json', buffer: Buffer.from(JSON.stringify(json)) });
  await load({ name: 'No', duration: 1, keyframes: [{ at: .001, lift: .5 }] });
  await expect(page.getByRole('alert')).toContainText('Cannot import');
  await expect(page.getByLabel('Animation name')).toHaveValue('Test pose');
  await load({ name: 'Glance', duration: 1, keyframes: [{ at: .4, expression: 'happy', gaze: [.3, 0], lids: .2 }] });
  await expect(page.getByLabel('Animation name')).toHaveValue('Glance');
  await expect(page.getByLabel('Frame expression')).toHaveValue('happy');
  await button('Undo / redo').click();
  await expect(page.getByLabel('Animation name')).toHaveValue('Test pose');
  await button('Undo / redo').click();
  for (const title of ['Gaze X', 'Gaze Y', 'Lids']) {
    const original = await pose.innerHTML();
    await page.getByRole('slider', { name: title, exact: true }).fill('0.76');
    await expect.poll(() => pose.innerHTML()).not.toEqual(original);
  }
  await button('Clear face key').click();
  await expect(page.getByLabel('Frame expression')).toHaveValue('');
  await page.setViewportSize({ width: 375, height: 812 });
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(375);
  await button('Show code').click();
  const snippetBox = await page.locator('.snippet').boundingBox();
  expect(snippetBox.height).toBeGreaterThanOrEqual(360);
  expect(snippetBox.y).toBeGreaterThan((await pose.boundingBox()).y);
  await page.setViewportSize({ width: 1280, height: 800 });
  await button('Library').click();
  await expect(page.locator('.lab-grid button')).toHaveCount(7);
  await button('Gestures').click();
  await button('Wave').click();
  await expect(page.locator('.snippet')).toContainText("createMotionPreset('wave'");
  await page.getByRole('slider', { name: 'Speed', exact: true }).fill('1.5');
  await expect(page.locator('.snippet')).toContainText('speed: 1.5');
  await page.getByLabel('Playback').selectOption('Loop');
  for (const family of ['Flight', 'Elastic', 'Rhythm', 'Illusions']) {
    await button(family).click();
    await expect(page.locator('.lab-grid button')).toHaveCount(6);
    await page.locator('.lab-grid button').last().click();
  }
  await expect(page.locator('.live-state')).toHaveText('Hologram');
  await button('Pause').click();
  const labSvg = page.locator('.avatar-stage svg');
  const held = await labSvg.innerHTML();
  await page.waitForTimeout(140);
  expect(await labSvg.innerHTML()).toEqual(held);
  await button('Resume').click();
  await expect.poll(() => labSvg.innerHTML()).not.toEqual(held);
  await button('Random').click();
  await expect(page.locator('.live-state')).not.toHaveText('Hologram');
  await button('Avatar').click();
  await button('Custom SVG').click();
  await expect(page.locator('.snippet')).toContainText('shape="bunny"');
  const svgInput = page.getByLabel('SVG markup or path');
  for (const draft of ['M', 'm', 'M0 0 L70']) {
    await svgInput.fill(draft);
    await expect(svgInput).toBeVisible();
    await expect(page.locator('.snippet')).toContainText('shape="bunny"');
  }
  await svgInput.fill('M0 0 L70 0 L30 80 Z');
  await expect(snippet).not.toContainText('gb-avatars/shapes');
  await expect(hero.locator('svg path').first()).toBeAttached();
  await button('Shapes & color').click();
  await page.setViewportSize({ width: 375, height: 812 });
  await expect(hero).toBeVisible();
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(375);
  expect(errors).toEqual([]);
  console.log('Hydration, state, keyboard, pause, playground and export checks passed');
} finally {
  await browser.close();
  rmSync(dir, { recursive: true, force: true });
}
