import { execFileSync } from 'node:child_process';
import { gzipSync } from 'node:zlib';
import { build } from 'esbuild';

const [pack] = JSON.parse(execFileSync('npm', ['pack', '--dry-run', '--json'], { encoding: 'utf8' }));
const groups = { esm: 0, cjs: 0, types: 0, other: 0 };
for (const { path, size } of pack.files) {
  const group = path.endsWith('.js') ? 'esm' : path.endsWith('.cjs') ? 'cjs' : path.endsWith('.d.ts') ? 'types' : 'other';
  groups[group] += size;
}

// Bundle each public import separately, as a consumer would. Do not add these sizes together.
const imports = {};
for (const [name, entry, label = name] of [
  ['Avatar', 'gb-avatars'],
  ['StaticAvatar', 'gb-avatars/static'],
  ['generateSVG', 'gb-avatars/core'],
  ['generateAvatar', 'gb-avatars/seed'],
  ['generateAvatar', 'gb-avatars/core', 'generateAvatarCore'],
  ['generateSVG', 'gb-avatars/svg', 'svg'],
  ['generateSVG', 'gb-avatars/lite', 'liteSVG'],
  ['StaticAvatar', 'gb-avatars/lite/static', 'liteStaticAvatar'],
  ['Avatar', 'gb-avatars/lite/react', 'liteAvatar'],
  ['createMotionPreset', 'gb-avatars/motions']
]) {
  const result = await build({
    stdin: { contents: `export { ${name} } from '${entry}'`, resolveDir: process.cwd() },
    bundle: true, minify: true, write: false, platform: 'browser', target: 'es2020',
    format: 'esm', external: ['react', 'react-dom']
  });
  const { contents } = result.outputFiles[0];
  imports[label] = { minified: contents.length, gzip: gzipSync(contents).length };
}
console.log(JSON.stringify({
  version: pack.version, unit: 'bytes', packed: pack.size, unpacked: pack.unpackedSize, groups, imports
}, null, 2));
