import { execFileSync } from 'node:child_process';
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import assert from 'node:assert/strict';

// Check the examples as a consumer of the packed declarations. The project
// supplies the matching React peer and types through its parent node_modules.
const dir = mkdtempSync(resolve('.docs-check-'));
try {
  const examples = [...readFileSync('README.md', 'utf8').matchAll(/^```(tsx?)\n([\s\S]*?)^```/gm)];
  assert.ok(examples.length, 'README needs typed examples');
  writeFileSync(join(dir, 'package.json'), '{"type":"module","private":true}');
  const tarball = execFileSync('npm', ['pack', '--silent', '--pack-destination', dir], { encoding: 'utf8' }).trim();
  const run = (binary, args) => execFileSync(binary, args, { cwd: dir, stdio: 'inherit' });
  run('npm', ['install', '--offline', '--ignore-scripts', '--no-fund', '--no-audit', './' + tarball]);
  examples.forEach(([, ext, code], i) => writeFileSync(join(dir, 'example-' + i + '.' + ext), code));
  writeFileSync(join(dir, 'tsconfig.json'), JSON.stringify({ compilerOptions: {
    target: 'ES2022', module: 'NodeNext', strict: true, jsx: 'react-jsx', noEmit: true
  }}));
  run(resolve('node_modules/.bin/tsc'), ['-p', '.']);
  console.log(examples.length, 'README examples typechecked against', tarball);
} finally { rmSync(dir, { recursive: true, force: true }); }
