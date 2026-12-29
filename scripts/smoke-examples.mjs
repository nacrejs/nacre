#!/usr/bin/env node
// Pre-release run of the examples: go through each one the way a reader of examples/ would.
//
// Packs the packages the examples install into tarballs, copies each example outside the
// repository, points its @nacrejs dependencies at the tarballs (never at npm: the version about to
// be published is not there yet), installs, runs its build scripts (the native module, the React
// bundle), then `nacre run`, and waits for the example's start-up line
// `[JS][log] <topic> example ready`. An uncaught exception, nacre run ending, or no start-up line
// in time fails the example.
//
//   node scripts/smoke-examples.mjs                     every example, iOS then Android
//   node scripts/smoke-examples.mjs --platform=ios      one platform
//   node scripts/smoke-examples.mjs --only=text,react   some topics
//   node scripts/smoke-examples.mjs --platform=ios --target="iPhone 17 Pro"
//                                                       passed on to nacre run
//   --timeout=<seconds>   per example, the build included (default 600)
//   --keep                keep the copies and leave the apps installed
//
// iOS runs on a simulator; Android on the phone or emulator nacre run picks. Needs the packages to
// be built first: ios/scripts/build-xcframework.sh (and the capability packages' frameworks) for
// iOS, android/scripts/build-maven.sh for Android. Not run in CI: it needs a simulator or a phone.
// scripts/release.mjs check covers what CI can: the type check of every example and the React
// bundle.

import { execFileSync, spawn } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { checkPackage, copyExample, findExamples, publishOrder } from './release.mjs';

const SCOPE = '@nacrejs/';
const PLATFORMS = ['ios', 'android', 'macos'];
const INSTALLED_SECTIONS = ['dependencies', 'devDependencies', 'optionalDependencies'];
const ALL_SECTIONS = [...INSTALLED_SECTIONS, 'peerDependencies'];
/** The example's own build steps, run in this order before nacre run when it has them */
const BUILD_SCRIPTS = ['build:module', 'build'];

/**
 * @param {string[]} argv
 * @returns {{ platforms: string[], only: string[], target: string | null, timeout: number, keep: boolean }}
 */
export function parseArgs(argv) {
  const options = { platforms: [...PLATFORMS], only: [], target: null, timeout: 600, keep: false };
  let platformGiven = false;
  for (const arg of argv) {
    const at = arg.indexOf('=');
    const name = at < 0 ? arg : arg.slice(0, at);
    const value = at < 0 ? null : arg.slice(at + 1);
    if (name === '--platform') {
      if (!PLATFORMS.includes(value)) throw new Error('--platform must be ios, android, or macos');
      options.platforms = [value];
      platformGiven = true;
    } else if (name === '--only') {
      const topics = (value || '').split(',').map((t) => t.trim()).filter(Boolean);
      if (topics.length === 0) throw new Error('--only needs at least one topic, e.g. --only=text,list');
      options.only = topics;
    } else if (name === '--target') {
      if (!value) throw new Error('--target needs a simulator or device, e.g. --target="iPhone 17 Pro"');
      options.target = value;
    } else if (name === '--timeout') {
      const seconds = Number(value);
      if (value === null || !Number.isFinite(seconds) || seconds <= 0) {
        throw new Error('--timeout must be a number of seconds greater than 0');
      }
      options.timeout = seconds;
    } else if (arg === '--keep') {
      options.keep = true;
    } else {
      throw new Error('unknown option ' + arg);
    }
  }
  if (options.target !== null && !platformGiven) {
    throw new Error('--target names a simulator or a device of one platform, so it needs --platform');
  }
  return options;
}

/**
 * The examples to run: the platforms one after the other in the order given, each sorted by path
 * @template {{ topic: string, platform: string, dir: string }} T
 * @param {T[]} examples
 * @param {{ platforms: string[], only: string[] }} options
 * @returns {T[]}
 */
export function selectExamples(examples, { platforms, only }) {
  const topics = [...new Set(examples.map((e) => e.topic))].sort();
  for (const topic of only) {
    if (!topics.includes(topic)) {
      throw new Error('no example named ' + topic + '; the examples are ' + topics.join(', '));
    }
    if (!examples.some((e) => e.topic === topic && platforms.includes(e.platform))) {
      throw new Error(topic + ' has no ' + platforms.join(' or ') + ' example');
    }
  }
  return platforms.flatMap((platform) => examples
    .filter((e) => e.platform === platform && (only.length === 0 || only.includes(e.topic)))
    .sort((a, b) => (a.dir < b.dir ? -1 : a.dir > b.dir ? 1 : 0)));
}

/**
 * Every @nacrejs package the examples depend on, once, sorted
 * @param {{ pkg: Record<string, any> }[]} examples
 */
export function packagesFor(examples) {
  const names = new Set();
  for (const { pkg } of examples) {
    for (const section of ALL_SECTIONS) {
      for (const name of Object.keys(pkg[section] || {})) if (name.startsWith(SCOPE)) names.add(name);
    }
  }
  return [...names].sort();
}

/**
 * A copy of an example's package.json whose @nacrejs dependencies point at the packed tarballs
 * @param {Record<string, any>} pkg
 * @param {Record<string, string>} tarballs package name -> absolute path of its tarball
 */
export function pointAtTarballs(pkg, tarballs) {
  const out = structuredClone(pkg);
  for (const section of INSTALLED_SECTIONS) {
    for (const name of Object.keys(out[section] || {})) {
      if (!name.startsWith(SCOPE)) continue;
      if (!tarballs[name]) throw new Error(name + ' was not packed');
      out[section][name] = 'file:' + tarballs[name];
    }
  }
  return out;
}

/**
 * What a line nacre run printed means for the example: its start-up line ('ready'), an exception
 * or rejection nobody caught or a script that did not load ('error'), or nothing (null). Errors an
 * example logs on purpose are not caught exceptions, so they are nothing. Both platforms print the
 * message as-is (legacy "[JS][log] " / "[JS][error] " prefixes are also accepted).
 * @param {string} line
 * @param {string} topic
 * @returns {'ready' | 'error' | null}
 */
export function classifyLine(line, topic) {
  const clean = line.replace(/\s+$/, '').replace(/^.*\bNacre:\s+/, '');
  const tagged = clean.match(/\[JS\]\[(log|error)\] (.*)$/);
  if (tagged) {
    if (tagged[1] === 'log' && tagged[2] === topic + ' example ready') return 'ready';
    if (tagged[1] === 'error' && /^(Uncaught(?:\s|$)|Failed to load\b)/.test(tagged[2])) return 'error';
    return null;
  }
  if (clean.startsWith('[JS][')) return null;
  if (clean === topic + ' example ready') return 'ready';
  if (/^(Uncaught(?:\s|$)|Failed to load\b)/.test(clean)) return 'error';
  return null;
}

/** Processes started by runUntilReady that have not been stopped yet */
const running = new Set();

/** Stop a process started in its own group, and everything it started */
function stopGroup(child) {
  running.delete(child);
  const signal = (name) => { try { process.kill(-child.pid, name); } catch { /* already gone */ } };
  signal('SIGTERM');
  setTimeout(() => signal('SIGKILL'), 3000).unref();
}

/**
 * Run nacre run (or anything else) until the example's start-up line, an error, the process
 * ending, or the time running out. The process and what it started are stopped in every case
 * @param {{ command: string, args?: string[], cwd: string, env?: NodeJS.ProcessEnv, topic: string,
 *           timeout: number, log?: string }} options timeout in seconds; log: file for everything
 *   it printed
 * @returns {Promise<{ ok: boolean, reason: string, seconds: number }>}
 */
export function runUntilReady({ command, args = [], cwd, env, topic, timeout, log }) {
  return new Promise((resolve) => {
    const started = Date.now();
    const out = log ? fs.openSync(log, 'w') : null;
    const recent = [];
    const last = () => recent.slice(-20).map((line) => '    ' + line).join('\n');
    const want = '"' + topic + ' example ready"';
    let done = false;
    let failing = null;

    const child = spawn(command, args, { cwd, env, detached: true, stdio: ['ignore', 'pipe', 'pipe'] });
    running.add(child);

    const finish = (ok, reason) => {
      if (done) return;
      done = true;
      clearTimeout(timer);
      stopGroup(child);
      if (out !== null) fs.closeSync(out);
      resolve({ ok, reason, seconds: (Date.now() - started) / 1000 });
    };

    const onLine = (line) => {
      if (done) return;
      if (out !== null) fs.writeSync(out, line + '\n');
      recent.push(line.replace(/\r$/, ''));
      if (failing !== null) { failing.push(line); return; }
      const kind = classifyLine(line, topic);
      if (kind === 'ready') finish(true, 'ready');
      if (kind === 'error') {
        // The lines after it say where (the "at main.js:12" of an uncaught exception)
        failing = [line.trim()];
        setTimeout(() => finish(false, failing.join('\n')), 500);
      }
    };

    for (const stream of [child.stdout, child.stderr]) {
      let pending = '';
      stream.setEncoding('utf8');
      stream.on('data', (chunk) => {
        pending += chunk;
        const lines = pending.split('\n');
        pending = lines.pop();
        for (const line of lines) onLine(line);
      });
      stream.on('end', () => { if (pending) onLine(pending); pending = ''; });
    }

    child.on('error', (error) => finish(false, 'could not start ' + command + ': ' + error.message));
    let ended = null;
    const onEnded = () => {
      if (ended === null) return;
      const how = ended.signal ? 'was stopped by ' + ended.signal : 'exited with code ' + ended.code;
      finish(false, 'nacre run ' + how + ' before ' + want + (recent.length ? ':\n' + last() : ''));
    };
    child.on('exit', (code, signal) => {
      ended = { code, signal };
      // Normally "close" follows once the output is read; something it started may keep the pipes
      // open, so do not wait for that for long
      setTimeout(onEnded, 1000);
    });
    child.on('close', onEnded);

    const timer = setTimeout(() => finish(false, 'no ' + want + ' within ' + timeout + ' s' +
                                                 (recent.length ? '; the last lines:\n' + last() : '')),
                             timeout * 1000);
  });
}

// ---- Running it ----

/** Run a command, its output into a log file; returns null, or what went wrong */
function step(command, args, { cwd, log, env }) {
  try {
    const output = execFileSync(command, args, { cwd, env, encoding: 'utf8', stdio: 'pipe' });
    fs.appendFileSync(log, '$ ' + [command, ...args].join(' ') + '\n' + output + '\n');
    return null;
  } catch (error) {
    const text = [error.stdout, error.stderr].filter(Boolean).join('\n');
    fs.appendFileSync(log, '$ ' + [command, ...args].join(' ') + '\n' + text + '\n');
    const tail = text.trim().split('\n').slice(-20).map((line) => '    ' + line).join('\n');
    return [command, ...args].join(' ') + ' failed' + (tail ? ':\n' + tail : '');
  }
}

/** Take the app off the simulator or the device again; a failure here is not the example's */
function uninstall(example, target) {
  const config = JSON.parse(fs.readFileSync(path.join(example.at, 'nacre.config.json'), 'utf8'));
  const quiet = { stdio: 'ignore' };
  try {
    if (example.platform === 'ios') {
      execFileSync('xcrun', ['simctl', 'uninstall', target || 'booted', config.bundleId], quiet);
    } else if (example.platform === 'android') {
      const sdk = process.env.ANDROID_HOME || process.env.ANDROID_SDK_ROOT;
      const adb = sdk ? path.join(sdk, 'platform-tools', 'adb') : 'adb';
      execFileSync(adb, [...(target ? ['-s', target] : []), 'uninstall', config.applicationId], quiet);
    }
  } catch { /* nothing to take off, or not reachable */ }
}

async function runExample(example, { tarballs, work, options }) {
  const at = path.join(work, example.topic, example.platform);
  const log = path.join(at, 'smoke.log');
  copyExample(example.at, at);
  fs.writeFileSync(path.join(at, 'package.json'), JSON.stringify(pointAtTarballs(example.pkg, tarballs), null, 2) + '\n');
  fs.writeFileSync(log, '');
  const fail = (reason) => ({ ok: false, reason, seconds: 0, log });

  const install = step('npm', ['install', '--no-package-lock', '--no-audit', '--no-fund', '--loglevel=error'], { cwd: at, log });
  if (install) return fail(install);
  // Installed from the tarballs, not linked to the repository
  for (const name of packagesFor([example])) {
    const installed = path.join(at, 'node_modules', ...name.split('/'));
    if (!fs.existsSync(installed) || fs.lstatSync(installed).isSymbolicLink()) {
      return fail(name + ' is not installed as a package of its own in node_modules');
    }
  }
  const env = { ...process.env, PATH: path.join(at, 'node_modules', '.bin') + path.delimiter + process.env.PATH };
  for (const script of BUILD_SCRIPTS) {
    if (!example.pkg.scripts || !example.pkg.scripts[script]) continue;
    const failed = step('npm', ['run', script], { cwd: at, log, env });
    if (failed) return fail(failed);
  }

  const nacre = path.join(at, 'node_modules', '.bin', 'nacre');
  const result = await runUntilReady({
    command: nacre,
    args: ['run', '.', ...(options.target ? ['--target', options.target] : [])],
    cwd: at,
    env,
    topic: example.topic,
    timeout: options.timeout,
    log: path.join(at, 'nacre-run.log'),
  });
  if (!options.keep) uninstall({ ...example, at }, options.target);
  return { ...result, log: path.join(at, 'nacre-run.log') };
}

async function main(argv) {
  let options;
  let examples;
  const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
  try {
    options = parseArgs(argv);
    examples = selectExamples(findExamples(root), options);
  } catch (error) {
    console.error('smoke-examples: ' + error.message);
    console.error('usage: smoke-examples.mjs [--platform=ios|android|macos] [--only=topic,…] [--target=…] [--timeout=seconds] [--keep]');
    process.exit(1);
  }
  if (examples.length === 0) {
    console.log('No examples to run');
    return;
  }

  // The packages must be complete, the prebuilt frameworks and maven/ included
  const packages = new Map(publishOrder(root).map((p) => [p.name, p]));
  const version = packages.get('@nacrejs/types').pkg.version;
  const names = packagesFor(examples);
  const problems = [];
  for (const name of names) {
    const entry = packages.get(name);
    if (!entry) problems.push(name + ' is not a package to publish under packages/');
    else problems.push(...checkPackage(root, entry.dir, version));
  }
  if (problems.length > 0) {
    console.error('The packages the examples install are not ready:');
    for (const problem of problems) console.error('  - ' + problem);
    process.exit(1);
  }

  const work = fs.mkdtempSync(path.join(os.tmpdir(), 'nacre-examples-run-'));
  console.log('Working directory: ' + work);
  for (const signal of ['SIGINT', 'SIGTERM']) {
    process.on(signal, () => {
      for (const child of [...running]) stopGroup(child);
      process.exit(130);
    });
  }

  console.log('\n== Pack ' + names.join(' '));
  const npmDir = path.join(work, 'npm');
  fs.mkdirSync(npmDir);
  const tarballs = {};
  for (const name of names) {
    const output = execFileSync('npm', ['pack', '--json', '--loglevel=error', '--pack-destination', npmDir],
                                { cwd: packages.get(name).at, encoding: 'utf8', stdio: ['ignore', 'pipe', 'inherit'] });
    const [{ filename }] = JSON.parse(output.slice(output.indexOf('[')));
    tarballs[name] = path.join(npmDir, filename);
  }

  const results = [];
  for (const example of examples) {
    console.log('\n== ' + example.dir);
    const result = await runExample(example, { tarballs, work, options });
    results.push({ example, result });
    console.log(result.ok
      ? '  ready after ' + result.seconds.toFixed(1) + ' s'
      : '  FAILED: ' + result.reason + '\n  log: ' + result.log);
  }

  const failed = results.filter((r) => !r.result.ok);
  console.log('\n' + (results.length - failed.length) + ' of ' + results.length + ' examples came up' +
              (failed.length ? '; failed: ' + failed.map((r) => r.example.dir).join(', ') : ''));
  if (failed.length > 0 || options.keep) {
    console.log('Kept: ' + work);
  } else {
    fs.rmSync(work, { recursive: true, force: true });
  }
  process.exit(failed.length > 0 ? 1 : 0);
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  main(process.argv.slice(2));
}
