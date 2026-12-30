import { execFileSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import semver from 'semver';

const { name, version } = JSON.parse(readFileSync(new URL('../package.json', import.meta.url), 'utf8'));
if (!semver.valid(version) || semver.prerelease(version)) {
  throw new Error('Automatic releases require a stable package version');
}

// Fail the step on registry errors. A failed lookup never authorizes publishing.
const result = execFileSync('npm', ['view', name, 'versions', '--json', '--registry=https://registry.npmjs.org/'], {
  encoding: 'utf8', timeout: 60000, stdio: ['ignore', 'pipe', 'inherit']
});
const versions = JSON.parse(result);
if (!Array.isArray(versions) || !versions.length || !versions.every(v => semver.valid(v))) {
  throw new Error('Invalid npm version history');
}

const latest = semver.maxSatisfying(versions, '*');
if (!latest) throw new Error('No stable release found in npm history');
console.error(`Local version ${version}, highest stable version on npm ${latest}`);
console.log(`publish=${semver.gt(version, latest)}`);
