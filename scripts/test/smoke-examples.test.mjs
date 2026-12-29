// Tests for the pre-release run of the examples (scripts/smoke-examples.mjs): which examples and
// packages it takes, how it points an example at the packed tarballs, and how it decides that an
// example came up. Building and launching need Xcode, a simulator or a phone, so they are not run
// here.
//
//   node --test scripts/test/*.test.mjs

import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { test } from 'node:test';
import {
  classifyLine, packagesFor, parseArgs, pointAtTarballs, runUntilReady, selectExamples,
} from '../smoke-examples.mjs';

// ---- Arguments ----

test('args: by default every example on all platforms, ten minutes each, temporary files removed', () => {
  assert.deepEqual(parseArgs([]), { platforms: ['ios', 'android', 'macos'], only: [], target: null, timeout: 600, keep: false });
});

test('args: one platform, some topics, a target, a timeout, keep', () => {
  assert.deepEqual(
    parseArgs(['--platform=ios', '--only=text,list', '--target=iPhone 17 Pro', '--timeout=120', '--keep']),
    { platforms: ['ios'], only: ['text', 'list'], target: 'iPhone 17 Pro', timeout: 120, keep: true },
  );
});

for (const [args, message] of [
  [['--platform=web'], /--platform must be ios, android, or macos/],
  [['--timeout=abc'], /--timeout must be a number of seconds/],
  [['--timeout=0'], /--timeout must be a number of seconds/],
  [['--only='], /--only needs at least one topic/],
  [['--target=A26'], /--target names a simulator or a device of one platform, so it needs --platform/],
  [['--fast'], /unknown option --fast/],
]) {
  test('args: ' + args.join(' ') + ' is refused', () => {
    assert.throws(() => parseArgs(args), message);
  });
}

// ---- Which examples ----

const EXAMPLES = [
  { topic: 'image', platform: 'android', dir: 'examples/image/android' },
  { topic: 'image', platform: 'ios', dir: 'examples/image/ios' },
  { topic: 'ios-capabilities', platform: 'ios', dir: 'examples/ios-capabilities/ios' },
  { topic: 'text', platform: 'android', dir: 'examples/text/android' },
  { topic: 'text', platform: 'ios', dir: 'examples/text/ios' },
];

test('select: all of them, the platforms one after the other in the order asked', () => {
  const picked = selectExamples(EXAMPLES, { platforms: ['ios', 'android'], only: [] }).map((e) => e.dir);
  assert.deepEqual(picked, [
    'examples/image/ios', 'examples/ios-capabilities/ios', 'examples/text/ios',
    'examples/image/android', 'examples/text/android',
  ]);
});

test('select: one platform, some topics', () => {
  const picked = selectExamples(EXAMPLES, { platforms: ['android'], only: ['text'] }).map((e) => e.dir);
  assert.deepEqual(picked, ['examples/text/android']);
});

test('select: a topic that is not there is refused, with the topics that are', () => {
  assert.throws(
    () => selectExamples(EXAMPLES, { platforms: ['ios'], only: ['txt'] }),
    /no example named txt; the examples are image, ios-capabilities, text/,
  );
});

test('select: a topic that has no example on the platform asked is refused', () => {
  assert.throws(
    () => selectExamples(EXAMPLES, { platforms: ['android'], only: ['ios-capabilities'] }),
    /ios-capabilities has no android example/,
  );
});

// ---- Which packages ----

test('packages: every @nacrejs package the examples depend on, once, sorted', () => {
  const pkg = (devDependencies, dependencies = {}) => ({ pkg: { dependencies, devDependencies } });
  const names = packagesFor([
    pkg({ '@nacrejs/types': '0.0.4', '@nacrejs/ios': '0.0.4', typescript: '5.9.3' }),
    pkg({ '@nacrejs/ios': '0.0.4', '@nacrejs/keychain': '0.0.4' }, { react: '19.3.1', greeter: 'file:./greeter' }),
  ]);
  assert.deepEqual(names, ['@nacrejs/ios', '@nacrejs/keychain', '@nacrejs/types']);
});

// ---- Pointing an example at the tarballs ----

test('tarballs: the @nacrejs dependencies point at the packed files, the others are left as they are', () => {
  const pkg = {
    name: 'nacre-example-text-ios',
    scripts: { start: 'nacre run' },
    dependencies: { greeter: 'file:./greeter', react: '19.3.1' },
    devDependencies: { '@nacrejs/ios': '0.0.4', '@nacrejs/types': '0.0.4', typescript: '5.9.3' },
  };
  const before = structuredClone(pkg);
  const out = pointAtTarballs(pkg, { '@nacrejs/ios': '/w/npm/nacrejs-ios-0.0.4.tgz', '@nacrejs/types': '/w/npm/nacrejs-types-0.0.4.tgz' });
  assert.deepEqual(out, {
    ...before,
    devDependencies: {
      '@nacrejs/ios': 'file:/w/npm/nacrejs-ios-0.0.4.tgz',
      '@nacrejs/types': 'file:/w/npm/nacrejs-types-0.0.4.tgz',
      typescript: '5.9.3',
    },
  });
  assert.deepEqual(pkg, before, 'the package.json passed in was changed');
});

test('tarballs: a @nacrejs dependency with no tarball is refused', () => {
  const pkg = { devDependencies: { '@nacrejs/ios': '0.0.4', '@nacrejs/photos': '0.0.4' } };
  assert.throws(() => pointAtTarballs(pkg, { '@nacrejs/ios': '/w/a.tgz' }), /@nacrejs\/photos was not packed/);
});

// ---- Reading the output of nacre run ----

test('lines: the start-up line of the example is ready, with or without what comes before it', () => {
  assert.equal(classifyLine('[JS][log] text example ready', 'text'), 'ready');
  assert.equal(classifyLine('[JS][log] text example ready\r', 'text'), 'ready');
  assert.equal(classifyLine('12-08 10:00:00.000 I Nacre: [JS][log] text example ready', 'text'), 'ready');
  assert.equal(classifyLine('text example ready', 'text'), 'ready');
  assert.equal(classifyLine('text example ready\r', 'text'), 'ready');
});

test('lines: another example\'s start-up line, or more after it, is not', () => {
  assert.equal(classifyLine('[JS][log] image example ready', 'text'), null);
  assert.equal(classifyLine('[JS][log] text example ready soon', 'text'), null);
  assert.equal(classifyLine('[JS][log] the text example ready line', 'text'), null);
  assert.equal(classifyLine('image example ready', 'text'), null);
  assert.equal(classifyLine('text example ready soon', 'text'), null);
  assert.equal(classifyLine('the text example ready', 'text'), null);
});

test('lines: an uncaught exception, a rejection nobody handled, a script that did not load are errors', () => {
  assert.equal(classifyLine('[JS][error] Uncaught TypeError: x is not a function', 'text'), 'error');
  assert.equal(classifyLine('[JS][error] Uncaught (in promise) AbortError', 'text'), 'error');
  assert.equal(classifyLine('[JS][error] Failed to load main.js', 'text'), 'error');
  assert.equal(classifyLine('Uncaught TypeError: x is not a function', 'text'), 'error');
  assert.equal(classifyLine('Uncaught (in promise) AbortError', 'text'), 'error');
  assert.equal(classifyLine('Failed to load main.js', 'text'), 'error');
});

test('lines: what an example logs itself, errors it shows on purpose included, is neither', () => {
  assert.equal(classifyLine('[JS][log] tapped 3 times', 'text'), null);
  assert.equal(classifyLine('[JS][error] greet("") threw TypeError: name must not be empty', 'text'), null);
  assert.equal(classifyLine('greet("") threw TypeError: name must not be empty', 'text'), null);
  assert.equal(classifyLine('[JS][warn] has no value "x"', 'text'), null);
  assert.equal(classifyLine('[nacre] runtime started', 'text'), null);
});

// ---- Waiting for the example to come up ----

function tmpdir() {
  return fs.mkdtempSync(path.join(os.tmpdir(), 'nacre-smoke-examples-test-'));
}

/** A stand-in for nacre run: a Node script that prints the given lines, then does `then` */
function fake(lines, then) {
  const dir = tmpdir();
  const pidFile = path.join(dir, 'grandchild.pid');
  const script = path.join(dir, 'fake.mjs');
  fs.writeFileSync(script, `
    import { spawn } from 'node:child_process';
    import fs from 'node:fs';
    // A grandchild, as nacre run has (xcrun, adb): it must be stopped too
    const grandchild = spawn(process.execPath, ['-e', 'setInterval(() => {}, 1000)'], { stdio: 'ignore' });
    fs.writeFileSync(${JSON.stringify(pidFile)}, String(grandchild.pid));
    for (const line of ${JSON.stringify(lines)}) console.log(line);
    ${then}
  `);
  return { command: process.execPath, args: [script], cwd: dir, pidFile, log: path.join(dir, 'run.log') };
}

function alive(pid) {
  try { process.kill(pid, 0); return true; } catch { return false; }
}

async function gone(pid) {
  for (let i = 0; i < 50 && alive(pid); i++) await new Promise((r) => setTimeout(r, 100));
  return !alive(pid);
}

test('run: the start-up line comes: passes, and nacre run and what it started are stopped', async () => {
  const run = fake(['[nacre] runtime started', '[JS][log] text example ready'], 'setInterval(() => {}, 1000);');
  const result = await runUntilReady({ ...run, topic: 'text', timeout: 30 });
  assert.equal(result.ok, true, result.reason);
  assert.ok(await gone(Number(fs.readFileSync(run.pidFile, 'utf8'))), 'the grandchild is still running');
  assert.match(fs.readFileSync(run.log, 'utf8'), /\[JS\]\[log\] text example ready/);
});

test('run: an uncaught exception before the start-up line fails, naming the line', async () => {
  const run = fake(['[JS][error] Uncaught ReferenceError: UIWindw is not defined'], 'setInterval(() => {}, 1000);');
  const result = await runUntilReady({ ...run, topic: 'text', timeout: 30 });
  assert.equal(result.ok, false);
  assert.match(result.reason, /Uncaught ReferenceError: UIWindw is not defined/);
  assert.ok(await gone(Number(fs.readFileSync(run.pidFile, 'utf8'))), 'the grandchild is still running');
});

test('run: nacre run ends before the start-up line fails, with its exit code and last lines', async () => {
  const run = fake(['nacre: the build failed'], 'process.exit(1);');
  const result = await runUntilReady({ ...run, topic: 'text', timeout: 30 });
  assert.equal(result.ok, false);
  assert.match(result.reason, /nacre run exited with code 1 before "text example ready"/);
  assert.match(result.reason, /nacre: the build failed/);
});

test('run: no start-up line within the time fails, and everything is stopped', async () => {
  const run = fake(['[nacre] runtime started'], 'setInterval(() => {}, 1000);');
  const started = Date.now();
  const result = await runUntilReady({ ...run, topic: 'text', timeout: 1 });
  assert.equal(result.ok, false);
  assert.match(result.reason, /no "text example ready" within 1 s/);
  assert.ok(Date.now() - started < 10000, 'it did not stop at the timeout');
  assert.ok(await gone(Number(fs.readFileSync(run.pidFile, 'utf8'))), 'the grandchild is still running');
});

test('run: a line split across two writes is still read as one line', async () => {
  const run = fake([], `
    process.stdout.write('[JS][log] text exa');
    setTimeout(() => process.stdout.write('mple ready\\n'), 200);
    setInterval(() => {}, 1000);
  `);
  const result = await runUntilReady({ ...run, topic: 'text', timeout: 30 });
  assert.equal(result.ok, true, result.reason);
});

test('run: output on standard error counts as well', async () => {
  const run = fake([], 'console.error("[JS][log] text example ready"); setInterval(() => {}, 1000);');
  const result = await runUntilReady({ ...run, topic: 'text', timeout: 30 });
  assert.equal(result.ok, true, result.reason);
});
