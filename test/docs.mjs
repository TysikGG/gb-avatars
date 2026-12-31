import { execFileSync } from 'node:child_process';
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import assert from 'node:assert/strict';
import { pathToFileURL } from 'node:url';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';

// Check the examples as a consumer of the packed declarations. The project
// supplies the matching React peer and types through its parent node_modules.
const dir = mkdtempSync(resolve('.docs-check-'));
try {
  const examples = ['README.md', 'docs/api.md'].flatMap(file => {
    const blocks = [...readFileSync(file, 'utf8').matchAll(/^```(tsx?)\n([\s\S]*?)^```/gm)];
    assert.ok(blocks.length, file + ' needs typed examples');
    return blocks;
  });
  writeFileSync(join(dir, 'package.json'), '{"type":"module","private":true}');
  const tarball = execFileSync('npm', ['pack', '--silent', '--pack-destination', dir], { encoding: 'utf8' }).trim();
  const run = (binary, args) => execFileSync(binary, args, { cwd: dir, stdio: 'inherit' });
  run('npm', ['install', '--offline', '--ignore-scripts', '--no-fund', '--no-audit', './' + tarball]);
  examples.forEach(([, ext, code], i) => writeFileSync(join(dir, 'example-' + i + '.' + ext), code));
  writeFileSync(join(dir, 'tsconfig.json'), JSON.stringify({ compilerOptions: {
    target: 'ES2022', module: 'NodeNext', strict: true, jsx: 'react-jsx'
  }}));
  run(resolve('node_modules/.bin/tsc'), ['-p', '.']);
  for (const i of examples.keys()) {
    const example = await import(pathToFileURL(join(dir, 'example-' + i + '.js')).href);
    for (const [name, value] of Object.entries(example)) {
      if (typeof value === 'function' && /^[A-Z]/.test(name)) {
        const html = renderToStaticMarkup(createElement(value, { userId: 'alex' }));
        assert.ok(html.length > 0, name + ' rendered nothing');
      }
      if (typeof value === 'string') assert.match(value, /^<svg\b/, name);
    }
  }
  console.log(examples.length, 'documentation examples compiled and executed against', tarball);
} finally { rmSync(dir, { recursive: true, force: true }); }
