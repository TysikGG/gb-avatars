// Run after build:lib to regenerate the README gallery from the public renderer.
import { writeFileSync } from 'node:fs';
import { chromium } from '@playwright/test';
import { ALL_BUILTIN_SHAPES, generateSVG } from 'gb-avatars/core';

const colors = ['#45e2a8', '#7ec9ff', '#be9cff', '#ffbd5b', '#64dede', '#ff8399', '#ffdd6b', '#90aaff'];
const tiles = ALL_BUILTIN_SHAPES.map((shape, i) => ({
  shape,
  svg: generateSVG({ shape, color: colors[(i + 3 * Math.floor(i / 8)) % colors.length], size: 216 })
}));
const browser = await chromium.launch({ channel: 'chrome' });
try {
  const page = await browser.newPage();
  const png = await page.evaluate(async tiles => {
    const canvas = document.createElement('canvas');
    canvas.width = 8 * 240 + 48;
    canvas.height = Math.ceil(tiles.length / 8) * 256 + 48;
    const ctx = canvas.getContext('2d');
    ctx.fillStyle = '#141720';
    ctx.beginPath();
    ctx.roundRect(0, 0, canvas.width, canvas.height, 40);
    ctx.fill();
    ctx.font = '32px monospace';
    ctx.textAlign = 'center';
    ctx.fillStyle = '#e0e5f2';
    for (const [i, { shape, svg }] of tiles.entries()) {
      const x = 24 + i % 8 * 240;
      const y = 24 + Math.floor(i / 8) * 256;
      const img = new Image();
      img.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg);
      await img.decode();
      ctx.drawImage(img, x + 12, y - 10);
      ctx.fillText(shape, x + 120, y + 216);
    }
    return canvas.toDataURL('image/png').split(',')[1];
  }, tiles);
  writeFileSync('assets/shapes.png', Buffer.from(png, 'base64'));
} finally {
  await browser.close();
}
