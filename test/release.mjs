import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { delimiter, join } from 'node:path';
import { createRequire } from 'node:module';

const { version } = createRequire(import.meta.url)('../package.json');
const dir = mkdtempSync(join(tmpdir(), 'gb-release-'));
try {
  // Exercise the same CLI as Actions with no registry access or credentials.
  writeFileSync(join(dir, 'npm'), `#!/usr/bin/env node
    if (process.argv.slice(2).join(' ') !== 'view gb-avatars versions --json --registry=https://registry.npmjs.org/') process.exit(2);
    console.log(process.env.RESPONSE);
    process.exitCode = Number(process.env.STATUS);
  `, { mode: 0o755 });
  function check(response, status = 0) {
    return spawnSync(process.execPath, ['scripts/check-release.mjs'], {
      encoding: 'utf8',
      env: { PATH: dir + delimiter + process.env.PATH, RESPONSE: response, STATUS: String(status) }
    });
  }
  for (const [history, expected] of [
    [['0.0.0-stage', '1.1.0'], true],
    [[version, '1.1.0'], false],
    [['99.0.0', '1.1.0'], false]
  ]) {
    const result = check(JSON.stringify(history));
    assert.equal(result.status, 0, result.stderr);
    assert.equal(result.stdout.trim(), 'publish=' + expected);
  }
  for (const result of [check('["1.1.0"]', 1), check(''), check('[]'), check('{}'), check('["invalid"]'), check('["1.0.0-beta"]')]) {
    assert.notEqual(result.status, 0);
    assert.equal(result.stdout, '');
  }
  console.log('Release guard checks passed');
} finally {
  rmSync(dir, { recursive: true, force: true });
}
