import assert from 'node:assert/strict';
import { mkdtempSync, writeFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { resolve, join } from 'node:path';
import { pathToFileURL } from 'node:url';
import { build } from 'vite';
import { chromium, firefox, webkit } from '@playwright/test';
import { createElement, version } from 'react';
import { renderToString } from 'react-dom/server';
import { Avatar, ALL_BUILTIN_SHAPES, generateSVG } from 'gb-avatars';

const dir = mkdtempSync(join(tmpdir(), 'gb-hydrate-'));
try {
  const html = renderToString(ALL_BUILTIN_SHAPES.map(shape =>
    createElement(Avatar, { key: shape, shape, isStatic: true, idPrefix: shape })));
  await build({ configFile: false, logLevel: 'error', define: { 'process.env.NODE_ENV': '"development"' },
    build: { outDir: dir, lib: { entry: resolve('test/matrix.jsx'), name: 'fixture', formats: ['iife'], fileName: () => 'client.js' } } });
  const file = join(dir, 'index.html');
  writeFileSync(file, '<!doctype html><main>' + html + '</main><aside></aside><script src="client.js"></script>');
  for (const engine of [chromium, firefox, webkit]) {
    if (process.argv.length > 2 && !process.argv.includes(engine.name())) continue;
    const browser = await engine.launch(engine === chromium && !process.env.CI ? { channel: 'chrome' } : {});
    try {
      const page = await browser.newPage();
      const errors = [];
      page.on('pageerror', e => errors.push(e.message));
      page.on('console', m => { if (m.type() === 'error' || m.type() === 'warning') errors.push(m.text().slice(0, 180)); });
      await page.goto(pathToFileURL(file).href);
      await page.waitForFunction(() => window.hydrated);
      const results = await page.evaluate(() => window.results);
      const mismatch = ALL_BUILTIN_SHAPES.filter(shape => generateSVG({ shape, idPrefix: shape }) !== results[shape]);
      assert.deepEqual(mismatch, [], engine.name() + ' SSR differences in ' + mismatch.join(', '));
      for (const state of ['sleeping', 'coding', undefined]) {
        await page.evaluate(value => window.renderAvatar(value), state);
        await page.waitForFunction(value => window.avatarState() === value, state ?? 'idle', { timeout: 3000 });
      }
      assert.deepEqual(errors, []);
      console.log('React', version, engine.name(), browser.version(), ALL_BUILTIN_SHAPES.length, 'shapes match Node and hydrate');
    } finally { await browser.close(); }
  }
} finally { rmSync(dir, { recursive: true, force: true }); }
