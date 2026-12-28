// nacre run on a macOS project: check Apple Silicon Mac, generate macos/, xcodebuild with
// platform=macOS,arch=arm64, and launch the compiled executable.
//
//   node --test packages/cli/test/
'use strict';

const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { test } = require('node:test');
const { makeProject, stubs, nacre } = require('./support');

const MAC = { platform: 'darwin', arch: 'arm64' };

function run(state = {}, { args = [], host = MAC, config } = {}) {
  const dir = makeProject({ platform: 'macos', config });
  const stub = stubs(state);
  const out = nacre(['run', dir, ...args], { env: stub.env, host });
  return { ...out, dir, stub };
}

test('not a Mac or Intel Mac: error before touching macos/', () => {
  const nonMac = run({}, { host: { platform: 'linux', arch: 'x64' } });
  assert.equal(nonMac.status, 1);
  assert.match(nonMac.stderr, /require macOS/);
  assert.equal(fs.existsSync(path.join(nonMac.dir, 'macos')), false);

  const intel = run({ arm64: false }, { host: { platform: 'darwin', arch: 'x64' } });
  assert.equal(intel.status, 1);
  assert.match(intel.stderr, /Apple Silicon Mac \(arm64\)/);
  assert.equal(fs.existsSync(path.join(intel.dir, 'macos')), false);
});

test('xcodebuild uses platform=macOS,arch=arm64 and launches the built app executable', () => {
  const out = run({ launchOutput: 'hello from macos app' });
  assert.equal(out.status, 0, out.stderr);
  const build = out.stub.log().find((c) => c.tool === 'xcodebuild' && c.args[0] !== '-version');
  assert.ok(build, 'xcodebuild should run');
  assert.equal(build.args[build.args.indexOf('-destination') + 1], 'platform=macOS,arch=arm64');
  assert.match(out.stdout, /hello from macos app/);
});

test('--target on macOS is rejected cleanly', () => {
  const out = run({}, { args: ['--target', 'A26'] });
  assert.equal(out.status, 1);
  assert.match(out.stderr, /--target/);
});
