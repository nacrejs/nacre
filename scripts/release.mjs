#!/usr/bin/env node
// Script for publishing the npm packages. The packages live as-is in packages/<dir>/; all packages
// share one version and are published together.
//
//   node scripts/release.mjs version <version> [--ios-only]
//                                                 change the version: every package, the
//                                                 dependencies between packages, the version
//                                                 written into the frameworks (--ios-only leaves
//                                                 Android packages and examples untouched)
//   node scripts/release.mjs check                check that every package is complete, and that
//                                                 the examples type-check and bundle against them
//                                                 (installs their other dependencies from npm into
//                                                 a temporary directory); changes nothing
//   node scripts/release.mjs check-examples       only the examples part of check
//   node scripts/release.mjs check-ios [--ios-only]
//                                                 the same, without what Android builds
//                                                 (maven/): for the macOS job, which doesn't
//                                                 build it. check-android checks that part
//   node scripts/release.mjs pack [--ios-only] [dir]
//                                                 check, then pack each package to publish
//                                                 into a tarball (default build/npm)
//   node scripts/release.mjs pending              list the packages whose version is not on
//                                                 npm yet, one per line
//   node scripts/release.mjs publish [--dry-run]  check, then publish to npm in order,
//                                                 skipping those already published
//
// A version with a suffix (0.0.1-beta.1) is published to the dist-tag of the same name (beta) and
// does not become the one installed by default; a release version is published to latest.
//
// publish can be rerun: npm accepts a given version only once, so it first asks whether each
// package already has this version and skips those that do. If it stops halfway, running it again
// publishes the rest. CI also relies on pending to decide whether a merge should publish.
//
// Unpublished packages (those marked private: the example module) still get their version bumped,
// but are not checked, packed or published.
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const LICENSE_ID = 'MIT';
// Publishing and lookups both name the official registry explicitly. Many people's npm points at a
// mirror (registry.npmmirror.com); mirrors do not accept publishes, and npm login would also be sent
// to the mirror's login page
const REGISTRY = 'https://registry.npmjs.org/';
const SCOPE = '@nacrejs/';
// Packages that are deliberately not published. They must be marked private; every other package
// must not be. Listing them explicitly is what tells "forgot to remove private" apart from "never
// meant to be published"
const UNPUBLISHED = ['@nacrejs/example-module'];
// Other packages depend on these, so they are published first
const FIRST = ['@nacrejs/types', '@nacrejs/ios', '@nacrejs/cli'];

const VERSION = /^(\d+\.\d+\.\d+)(?:-([a-z]+)(?:\.\d+)?)?$/;

function parseVersion(version) {
  const match = VERSION.exec(String(version));
  if (!match) {
    throw new Error('not a version number: ' + version + ' (expected something like 1.2.3 or 1.2.3-beta.1)');
  }
  return { core: match[1], channel: match[2] || null };
}

/** Which npm dist-tag this version is published to */
export function tagFor(version) {
  return parseVersion(version).channel || 'latest';
}

/** The version written into the framework's Info.plist: three numeric components only */
export function frameworkVersion(version) {
  return parseVersion(version).core;
}

function readPackages(root) {
  const base = path.join(root, 'packages');
  return fs.readdirSync(base).sort()
    .filter((dir) => fs.existsSync(path.join(base, dir, 'package.json')))
    .map((dir) => {
      const file = path.join(base, dir, 'package.json');
      const pkg = JSON.parse(fs.readFileSync(file, 'utf8'));
      return { dir, at: path.join(base, dir), file, pkg, name: pkg.name };
    });
}

/** Whether a package directory belongs to Android rather than iOS/shared deliverables */
function isAndroidPackage(root, dir) {
  return dir === ANDROID_DIR || fs.existsSync(path.join(root, 'packages', dir, 'nacre-android.json'));
}

/** The packages to publish, in publishing order */
export function publishOrder(root, { iosOnly = false } = {}) {
  const publishable = readPackages(root).filter(
    (p) => p.pkg.private !== true && (!iosOnly || !isAndroidPackage(root, p.dir)),
  );
  const rank = (p) => (FIRST.includes(p.name) ? FIRST.indexOf(p.name) : FIRST.length);
  return publishable.sort((a, b) => rank(a) - rank(b) || (a.name < b.name ? -1 : 1));
}

/**
 * Whether a package is complete. Returns a list of problems; an empty list means complete.
 * @param {string} root repository root
 * @param {string} dir directory name under packages/
 * @param {string} version the version every package should have
 * @param {{ unbuilt?: string[] }} [options] unbuilt: entries of "files" that are built elsewhere
 *   and checked there, so they need not exist here
 */
export function checkPackage(root, dir, version, { unbuilt = [] } = {}) {
  const at = path.join(root, 'packages', dir);
  const pkg = JSON.parse(fs.readFileSync(path.join(at, 'package.json'), 'utf8'));
  const who = pkg.name;
  const problems = [];
  const add = (text) => problems.push(who + ': ' + text);
  // Unpublished packages have only one requirement: they must not be published by mistake
  if (UNPUBLISHED.includes(who)) {
    if (pkg.private !== true) add('it is not to be published, so package.json must have "private": true');
    return problems;
  }

  if (pkg.private !== undefined) add('package.json has "private", so publishing would be rejected');
  if (pkg.version !== version) add('version is ' + pkg.version + ', the other packages are ' + version);
  if (pkg.license !== LICENSE_ID) add('license must be ' + LICENSE_ID + ', it is ' + pkg.license);
  if (!pkg.publishConfig || pkg.publishConfig.access !== 'public') {
    add('publishConfig.access must be public: scoped packages are private by default, so the first publish would be rejected');
  }
  if (!pkg.publishConfig || pkg.publishConfig.registry !== REGISTRY) {
    add('publishConfig.registry must be ' + REGISTRY + ': without it, anyone whose npm points at a mirror would publish to the mirror');
  }
  if (!pkg.repository || pkg.repository.directory !== 'packages/' + dir) {
    add('repository.directory must be packages/' + dir);
  }
  if (!Array.isArray(pkg.files) || pkg.files.length === 0) {
    add('no "files": without it, files users do not need, such as tests, are packed too');
  } else {
    for (const file of pkg.files) {
      if (!unbuilt.includes(file) && !fs.existsSync(path.join(at, file))) {
        add('"files" lists ' + file + ', which does not exist' +
            (file.endsWith('.xcframework') ? ' (run ios/scripts/build-xcframework.sh first)' : ''));
      }
    }
  }
  if (!fs.existsSync(path.join(at, 'README.md'))) add('no README.md');
  const license = path.join(at, 'LICENSE.md');
  if (!fs.existsSync(license)) {
    add('no LICENSE.md');
  } else if (fs.readFileSync(license, 'utf8') !== fs.readFileSync(path.join(root, 'LICENSE.md'), 'utf8')) {
    add('LICENSE.md differs from the one at the repository root');
  }
  for (const section of ['dependencies', 'peerDependencies']) {
    for (const [name, range] of Object.entries(pkg[section] || {})) {
      if (name.startsWith(SCOPE) && range !== version) {
        add(section + ': ' + name + ' must be pinned to ' + version + ' (all packages are published together with one version), it is ' + range);
      }
    }
  }
  return problems;
}

/**
 * The packages whose version is not on npm yet, in publishing order.
 * @param {string} root
 * @param {(name: string, version: string) => boolean} isPublished
 */
export function pendingPackages(root, isPublished) {
  return publishOrder(root).filter((p) => !isPublished(p.name, p.pkg.version));
}

/** Ask npm whether this version of this package exists */
function isPublishedOnNpm(name, version) {
  try {
    const out = execFileSync('npm', ['view', name + '@' + version, 'version', '--registry', REGISTRY],
                             { encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] });
    return out.trim() === version;
  } catch {
    // npm exits non-zero both when the package does not exist and when the version does not exist
    return false;
  }
}

/**
 * Whether the version written into the prebuilt framework is right: it will not match if the
 * version was changed without rebuilding
 */
function checkFrameworkVersions(root, version, { iosOnly = false } = {}) {
  const want = frameworkVersion(version);
  const problems = [];
  for (const p of publishOrder(root, { iosOnly })) {
    for (const file of (p.pkg.files || []).filter((f) => f.endsWith('.xcframework'))) {
      const name = path.basename(file, '.xcframework');
      const plist = path.join(p.at, file, 'ios-arm64', name + '.framework', 'Info.plist');
      if (!fs.existsSync(plist)) continue;   // if missing, checkPackage has already reported it
      let got = '';
      try {
        got = execFileSync('plutil', ['-extract', 'CFBundleShortVersionString', 'raw', plist],
                           { encoding: 'utf8' }).trim();
      } catch {
        got = '(unreadable)';
      }
      if (got !== want) {
        problems.push(p.name + ': ' + file + ' has version ' + got + ', expected ' + want +
                      '. It is stale; rerun ios/scripts/build-xcframework.sh');
      }
      // The runtime also compiles the full version (with the beta suffix) into the binary and
      // prints it in the startup log. Info.plist has only three numeric components and cannot
      // tell beta.1 from beta.2, so the binary is checked separately for this string
      if (p.name === '@nacrejs/ios') {
        const binary = path.join(p.at, file, 'ios-arm64', name + '.framework', name);
        if (fs.existsSync(binary) && !fs.readFileSync(binary).includes(Buffer.from(version))) {
          problems.push(p.name + ': the binary in ' + file + ' does not contain the version ' + version +
                        ', so the startup log would print a different version. It is stale; rerun ios/scripts/build-xcframework.sh');
        }
      }
    }
  }
  return problems;
}

// ---- Android's prebuilt runtime ----
//
// The maven/ of @nacrejs/android is a local Maven repository (built by build-maven.sh, not
// committed): nacre:runtime, plus the libraries the runtime and the host shell depend on, stored
// unchanged. runtimeVersion in the manifest nacre-android.json is the runtime's version; the
// generated project fetches the runtime by it.

const ANDROID_DIR = 'android';
const RUNTIME_VERSION = /("runtimeVersion":\s*)"[^"]*"/;

/** Every coordinate in maven/ (group:name:version), derived from the directory each pom is in */
function mavenCoordinates(maven) {
  const found = [];
  const walk = (dir, parts) => {
    for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
      if (entry.isDirectory()) {
        walk(path.join(dir, entry.name), [...parts, entry.name]);
      } else if (entry.name.endsWith('.pom') && parts.length >= 3) {
        const version = parts[parts.length - 1];
        const name = parts[parts.length - 2];
        if (entry.name === name + '-' + version + '.pom') {
          found.push(parts.slice(0, -2).join('.') + ':' + name + ':' + version);
        }
      }
    }
  };
  walk(maven, []);
  return found.sort();
}

/**
 * Whether the Android runtime is complete. Returns a list of problems.
 * The manifest's runtimeVersion is always checked; when built (about to publish, or a dry run) it
 * also checks that maven/ has the runtime at this version, that every library in maven/ is listed
 * in the third-party notices, and that the notices list nothing extra
 * @param {string} root
 * @param {string} version the version every package should have
 * @param {{ built: boolean }} options
 */
export function checkAndroid(root, version, { built }) {
  const at = path.join(root, 'packages', ANDROID_DIR);
  const problems = [];
  const add = (text) => problems.push('@nacrejs/android: ' + text);
  const manifest = JSON.parse(fs.readFileSync(path.join(at, 'nacre-android.json'), 'utf8'));
  if (manifest.runtimeVersion !== version) {
    add('nacre-android.json has runtimeVersion ' + manifest.runtimeVersion + ', expected ' + version +
        ' (scripts/release.mjs version updates it too)');
  }
  if (!built) return problems;

  const maven = path.join(at, 'maven');
  const runtime = 'nacre/runtime/' + version;
  for (const ext of ['aar', 'pom', 'module']) {
    if (!fs.existsSync(path.join(maven, runtime, 'runtime-' + version + '.' + ext))) {
      add('maven/ has no ' + runtime + '/runtime-' + version + '.' + ext + ', run android/scripts/build-maven.sh first');
      return problems;
    }
  }
  const libraries = mavenCoordinates(maven).filter((c) => !c.startsWith('nacre:runtime:'));
  const notices = path.join(at, 'THIRD-PARTY-NOTICES.md');
  const text = fs.existsSync(notices) ? fs.readFileSync(notices, 'utf8') : '';
  const noticed = new Set([...text.matchAll(/`([\w.-]+:[\w.-]+:[\w.+-]+)`/g)].map((m) => m[1]));
  const missing = libraries.filter((c) => !noticed.has(c));
  const extra = [...noticed].filter((c) => !libraries.includes(c)).sort();
  if (missing.length > 0) add('in maven/ but not in THIRD-PARTY-NOTICES.md: ' + missing.join(', '));
  if (extra.length > 0) add('in THIRD-PARTY-NOTICES.md but not in maven/: ' + extra.join(', '));
  return problems;
}

// ---- Android native module packages ----
//
// A module package's nacre-android.json names the runtime version its library is compiled against
// (requires.runtimeVersion; the CLI requires it to equal the installed runtime's). Our own module
// packages are released with the runtime, so it moves with the version.

/** The packages other than @nacrejs/android that have a nacre-android.json */
function androidModulePackages(root) {
  return readPackages(root)
    .filter((p) => p.dir !== ANDROID_DIR && fs.existsSync(path.join(p.at, 'nacre-android.json')));
}

/**
 * Whether every Android module package names this version. Returns a list of problems
 * @param {string} root
 * @param {string} version the version every package should have
 */
export function checkAndroidModules(root, version) {
  const problems = [];
  for (const p of androidModulePackages(root)) {
    const manifest = JSON.parse(fs.readFileSync(path.join(p.at, 'nacre-android.json'), 'utf8'));
    const need = manifest.requires && manifest.requires.runtimeVersion;
    if (need !== version) {
      problems.push(p.name + ': nacre-android.json has requires.runtimeVersion ' + need + ', expected ' + version +
                    ' (scripts/release.mjs version updates it too)');
    }
  }
  return problems;
}

// ---- Examples ----
//
// examples/<topic>/<platform>/ is one Nacre project each, for developers outside the repository to
// copy and run. They install the published packages by exact version, so they move with the version
// (setVersion), and before a release check makes sure they still type-check, and bundle where they
// bundle, against the packages about to be published. Pull requests do not check them: check-ios,
// which runs there, leaves them out.

const EXAMPLES_DIR = 'examples';
const PLATFORMS = ['ios', 'android'];
const DEPENDENCY_SECTIONS = ['dependencies', 'devDependencies', 'peerDependencies'];

/** A path relative to the repository, with forward slashes */
const relative = (root, at) => path.relative(root, at).split(path.sep).join('/');

/**
 * The example projects: examples/<topic>/<platform>/ with a package.json, sorted by directory
 * @param {string} root
 */
export function findExamples(root) {
  const base = path.join(root, EXAMPLES_DIR);
  if (!fs.existsSync(base)) return [];
  const found = [];
  for (const topic of fs.readdirSync(base, { withFileTypes: true })) {
    if (!topic.isDirectory()) continue;
    for (const platform of PLATFORMS) {
      const at = path.join(base, topic.name, platform);
      const file = path.join(at, 'package.json');
      if (!fs.existsSync(file)) continue;
      found.push({ topic: topic.name, platform, dir: relative(root, at), at, file,
                   pkg: JSON.parse(fs.readFileSync(file, 'utf8')) });
    }
  }
  return found.sort((a, b) => (a.dir < b.dir ? -1 : a.dir > b.dir ? 1 : 0));
}

/**
 * Every file with this name under examples/, except what npm installed (node_modules) and the
 * native project the CLI generated in a project (the ios/ or android/ next to its
 * nacre.config.json)
 */
function exampleFiles(root, name) {
  const found = [];
  const walk = (dir) => {
    const entries = fs.readdirSync(dir, { withFileTypes: true });
    const isProject = entries.some((entry) => entry.name === 'nacre.config.json');
    for (const entry of entries) {
      if (entry.isDirectory()) {
        if (entry.name === 'node_modules' || (isProject && PLATFORMS.includes(entry.name))) continue;
        walk(path.join(dir, entry.name));
      } else if (entry.name === name) {
        found.push(path.join(dir, entry.name));
      }
    }
  };
  const base = path.join(root, EXAMPLES_DIR);
  if (fs.existsSync(base)) walk(base);
  return found.sort();
}

/**
 * Whether the examples are in order, without installing anything. Returns a list of problems
 * @param {string} root
 * @param {string} version the version about to be published
 */
export function checkExamples(root, version) {
  const problems = [];
  for (const e of findExamples(root)) {
    const add = (text) => problems.push(e.dir + ': ' + text);
    for (const section of DEPENDENCY_SECTIONS) {
      for (const [name, spec] of Object.entries(e.pkg[section] || {})) {
        if (name.startsWith(SCOPE)) {
          if (spec !== version) add(name + ' must be ' + version + ' (the version about to be published), it is ' + spec);
        } else if (String(spec).startsWith('file:')) {
          const to = path.resolve(e.at, spec.slice('file:'.length));
          if (to !== e.at && !to.startsWith(e.at + path.sep)) {
            add(name + ' is ' + spec + ', which is outside the example: someone who copies only this directory would not have it');
          }
        }
      }
    }
    const config = path.join(e.at, 'nacre.config.json');
    if (!fs.existsSync(config)) {
      add('no nacre.config.json');
    } else {
      const { platform } = JSON.parse(fs.readFileSync(config, 'utf8'));
      if (platform !== e.platform) {
        add('nacre.config.json has platform ' + JSON.stringify(platform) + ', but the example is in ' + e.platform + '/');
      }
    }
    if (!fs.existsSync(path.join(e.at, 'tsconfig.json'))) add('no tsconfig.json: every example is type-checked before a release');
  }
  for (const file of exampleFiles(root, 'nacre-android.json')) {
    const manifest = JSON.parse(fs.readFileSync(file, 'utf8'));
    const need = manifest.requires && manifest.requires.runtimeVersion;
    if (need !== undefined && need !== version) {
      problems.push(relative(root, path.dirname(file)) + ': nacre-android.json has requires.runtimeVersion ' + need +
                    ', expected ' + version + ' (scripts/release.mjs version updates it too)');
    }
  }
  return problems;
}

/**
 * What checking the examples takes. The examples are checked together in one temporary directory:
 * their other dependencies installed once from npm (install, as name@version), the @nacrejs
 * packages they use copied from packages/ (nacre: the versions about to be published are not on npm
 * yet), then a type check for each and a bundle for each that has a build script (steps)
 * @param {string} root
 */
export function planExampleChecks(root) {
  const packages = new Map(readPackages(root).map((p) => [p.name, p.dir]));
  const problems = [];
  const install = new Map();
  const nacre = new Map();
  const steps = [];
  for (const e of findExamples(root)) {
    const dependencies = { ...(e.pkg.dependencies || {}), ...(e.pkg.devDependencies || {}) };
    for (const [name, spec] of Object.entries(dependencies)) {
      if (name.startsWith(SCOPE)) {
        if (packages.has(name)) nacre.set(name, packages.get(name));
        else problems.push(e.dir + ': depends on ' + name + ', which is not a package under packages/');
      } else if (!String(spec).startsWith('file:')) {
        const seen = install.get(name);
        if (seen === undefined) {
          install.set(name, { spec, from: e.dir });
        } else if (seen.spec !== spec) {
          problems.push('examples: ' + name + ' is ' + seen.spec + ' in ' + seen.from + ' but ' + spec + ' in ' + e.dir +
                        '; they are checked with one install, so they must agree');
        }
      }
    }
    if (!('typescript' in dependencies)) {
      problems.push(e.dir + ': typescript is not in its dependencies, so it cannot be type-checked');
    }
    steps.push({ example: e.dir, step: 'typecheck' });
    if (e.pkg.scripts && e.pkg.scripts.build) steps.push({ example: e.dir, step: 'build' });
  }
  const byName = (a, b) => (a < b ? -1 : a > b ? 1 : 0);
  return {
    problems,
    install: [...install.keys()].sort(byName).map((name) => name + '@' + install.get(name).spec),
    nacre: [...nacre.keys()].sort(byName).map((name) => ({ name, dir: nacre.get(name) })),
    steps,
  };
}

// Left out when an example is copied for checking, at any depth: what npm installed, what bundlers
// and builds wrote, the prebuilt products of a native module package
const NOT_COPIED = new Set(['node_modules', 'dist', 'build', 'maven', '.gradle']);

/**
 * Copy an example's own files: not what npm installed, bundler output, built products, or the
 * native project the CLI generated in it
 * @param {string} from
 * @param {string} to
 */
export function copyExample(from, to) {
  fs.cpSync(from, to, {
    recursive: true,
    filter: (src) => {
      const parts = path.relative(from, src).split(path.sep);
      const name = parts[parts.length - 1];
      if (parts.length === 1 && PLATFORMS.includes(name)) return false;
      return !NOT_COPIED.has(name) && !name.endsWith('.xcframework');
    },
  });
}

/**
 * Copy one of our packages into the examples' node_modules: only what a type check and a bundle
 * read, without the prebuilt frameworks and maven/, which are large and are checked elsewhere
 * @param {string} from
 * @param {string} to
 */
export function copyNacrePackage(from, to) {
  fs.cpSync(from, to, {
    recursive: true,
    filter: (src) => {
      const name = path.basename(src);
      return name !== 'node_modules' && name !== 'maven' && !name.endsWith('.xcframework');
    },
  });
}

/** The text a command printed when it failed, indented under the problem */
function failureOutput(error) {
  const text = [error.stdout, error.stderr].filter(Boolean).join('\n').trim() || String(error.message);
  return text.split('\n').slice(0, 40).map((line) => '      ' + line).join('\n');
}

/**
 * Check the examples for real: install, type-check, bundle. Needs npm and the network. Returns a
 * list of problems
 * @param {string} root
 */
function runExampleChecks(root) {
  const plan = planExampleChecks(root);
  // Without one consistent install the checks below say nothing
  if (plan.problems.length > 0) return plan.problems;
  if (plan.steps.length === 0) return [];
  const work = fs.mkdtempSync(path.join(os.tmpdir(), 'nacre-examples-'));
  try {
    fs.writeFileSync(path.join(work, 'package.json'), '{ "private": true }\n');
    console.log('Examples: installing ' + plan.install.join(' '));
    try {
      execFileSync('npm', ['install', '--no-save', '--no-package-lock', '--no-audit', '--no-fund', '--loglevel=error',
                           ...plan.install], { cwd: work, encoding: 'utf8', stdio: 'pipe' });
    } catch (error) {
      return ['examples: npm install of their dependencies failed:\n' + failureOutput(error)];
    }
    // After npm install: npm removes from node_modules whatever it did not install itself
    for (const { name, dir } of plan.nacre) {
      copyNacrePackage(path.join(root, 'packages', dir), path.join(work, 'node_modules', ...name.split('/')));
    }
    const tsc = path.join(work, 'node_modules', 'typescript', 'bin', 'tsc');
    const bin = path.join(work, 'node_modules', '.bin');
    const problems = [];
    const copied = new Set();
    for (const { example, step } of plan.steps) {
      // Copied under the same path, so that from there module resolution walks up to the
      // node_modules above
      const at = path.join(work, ...example.split('/'));
      if (!copied.has(example)) { copyExample(path.join(root, ...example.split('/')), at); copied.add(example); }
      const what = step === 'typecheck' ? 'tsc --noEmit' : 'npm run build';
      const started = Date.now();
      try {
        if (step === 'typecheck') {
          execFileSync(process.execPath, [tsc, '--noEmit', '-p', at], { cwd: at, encoding: 'utf8', stdio: 'pipe' });
        } else {
          execFileSync('npm', ['run', '--silent', 'build'],
                       { cwd: at, encoding: 'utf8', stdio: 'pipe',
                         env: { ...process.env, PATH: bin + path.delimiter + process.env.PATH } });
          // The bundle must land where nacre.config.json says the JS is
          const { entry = 'main.js' } = JSON.parse(fs.readFileSync(path.join(at, 'nacre.config.json'), 'utf8'));
          if (!fs.existsSync(path.join(at, entry))) {
            problems.push(example + ': npm run build did not write ' + entry + ', the entry in nacre.config.json');
            continue;
          }
        }
        console.log('  ' + example + ': ' + what + ' passed (' + ((Date.now() - started) / 1000).toFixed(1) + ' s)');
      } catch (error) {
        problems.push(example + ': ' + what + ' failed:\n' + failureOutput(error));
      }
    }
    return problems;
  } finally {
    fs.rmSync(work, { recursive: true, force: true });
  }
}

/**
 * Change the version. Everything is read and computed first, then written together, so an error
 * midway does not leave a half-changed state
 */
export function setVersion(root, version, { iosOnly = false } = {}) {
  const core = frameworkVersion(version);
  const writes = [];
  for (const p of readPackages(root)) {
    if (iosOnly && (p.pkg.private === true || isAndroidPackage(root, p.dir))) continue;
    p.pkg.version = version;
    for (const section of ['dependencies', 'peerDependencies']) {
      for (const name of Object.keys(p.pkg[section] || {})) {
        if (name.startsWith(SCOPE)) p.pkg[section][name] = version;
      }
    }
    writes.push([p.file, JSON.stringify(p.pkg, null, 2) + '\n']);
  }
  const project = path.join(root, 'ios', 'project.yml');
  // MARKETING_VERSION can only be three numeric components (it goes into Info.plist); the full
  // version (with the beta suffix) goes separately into NACRE_VERSION, is compiled into the
  // runtime and printed in the startup log
  writes.push([project, fs.readFileSync(project, 'utf8')
    .replace(/(MARKETING_VERSION: )"[^"]*"/g, '$1"' + core + '"')
    .replace(/(NACRE_VERSION: )"[^"]*"/g, '$1"' + version + '"')]);
  if (!iosOnly) {
    // The runtime version in the Android manifest. The manifest has comments and blank lines, so only
    // this one value is replaced
    const androidManifest = path.join(root, 'packages', ANDROID_DIR, 'nacre-android.json');
    if (fs.existsSync(androidManifest)) {
      const text = fs.readFileSync(androidManifest, 'utf8');
      if (!RUNTIME_VERSION.test(text)) throw new Error(androidManifest + ' has no runtimeVersion');
      writes.push([androidManifest, text.replace(RUNTIME_VERSION, '$1' + JSON.stringify(version))]);
    }
    // The runtime version each Android module package is compiled against: the only runtimeVersion in
    // its manifest, inside requires
    for (const p of androidModulePackages(root)) {
      const file = path.join(p.at, 'nacre-android.json');
      const text = fs.readFileSync(file, 'utf8');
      if (!RUNTIME_VERSION.test(text)) throw new Error(file + ' has no requires.runtimeVersion');
      writes.push([file, text.replace(RUNTIME_VERSION, '$1' + JSON.stringify(version))]);
    }
    // The examples install the published packages by exact version: every @nacrejs dependency in every
    // package.json of theirs (the example projects, and native module packages inside them)
    for (const file of exampleFiles(root, 'package.json')) {
      const pkg = JSON.parse(fs.readFileSync(file, 'utf8'));
      let changed = false;
      for (const section of DEPENDENCY_SECTIONS) {
        for (const name of Object.keys(pkg[section] || {})) {
          if (name.startsWith(SCOPE)) { pkg[section][name] = version; changed = true; }
        }
      }
      if (changed) writes.push([file, JSON.stringify(pkg, null, 2) + '\n']);
    }
    // A native module package inside an example is compiled against the runtime of this version
    for (const file of exampleFiles(root, 'nacre-android.json')) {
      const text = fs.readFileSync(file, 'utf8');
      if (RUNTIME_VERSION.test(text)) writes.push([file, text.replace(RUNTIME_VERSION, '$1' + JSON.stringify(version))]);
    }
  }
  for (const [file, text] of writes) fs.writeFileSync(file, text);
  return writes.length;
}

function currentVersion(root, { iosOnly = false } = {}) {
  const first = publishOrder(root, { iosOnly })[0];
  if (!first) throw new Error('no packages to publish under packages/');
  return first.pkg.version;
}

/**
 * Whether the whole repository is ready to publish. Returns a list of problems.
 * @param {string} root repository root
 * @param {{ androidBuilt?: boolean, examples?: boolean, iosOnly?: boolean }} [options] androidBuilt:
 *   false leaves out what Android builds (maven/ of @nacrejs/android), for where it isn't built;
 *   check-android checks it where it is. examples: also check the examples (without installing
 *   anything); only check does, not check-ios, which runs on pull requests. iosOnly: only check
 *   iOS/shared packages, ignoring Android package versions and manifests.
 */
export function checkAll(root, { androidBuilt = true, examples = false, iosOnly = false } = {}) {
  const version = currentVersion(root, { iosOnly });
  parseVersion(version);
  // Only check what @nacrejs/android has built when it is to be published; otherwise only check the
  // manifest's version
  const android = iosOnly ? null : readPackages(root).find((p) => p.dir === ANDROID_DIR);
  const androidModules = new Set(androidModulePackages(root).map((p) => p.dir));
  const unbuilt = (dir) => ((dir === ANDROID_DIR || androidModules.has(dir)) && !androidBuilt ? ['maven'] : []);
  const packages = readPackages(root).filter((p) => !iosOnly || !isAndroidPackage(root, p.dir));
  return [
    ...packages.flatMap((p) => checkPackage(root, p.dir, version, { unbuilt: unbuilt(p.dir) })),
    ...checkFrameworkVersions(root, version, { iosOnly }),
    ...(android ? checkAndroid(root, version, { built: androidBuilt && android.pkg.private !== true }) : []),
    ...(iosOnly ? [] : checkAndroidModules(root, version)),
    ...(examples && !iosOnly ? checkExamples(root, version) : []),
  ];
}

// In GitHub Actions, also print a message as an annotation. Logs require signing in to read, while
// annotations are public, so finding out why CI failed does not require digging through the log
function annotate(text) {
  if (process.env.GITHUB_ACTIONS === 'true') console.log('::error::' + text.replace(/\r?\n/g, ' '));
}

function requireClean(root, { iosOnly = false } = {}) {
  const problems = checkAll(root, { androidBuilt: !iosOnly, examples: false, iosOnly });
  if (problems.length > 0) {
    console.error('Found ' + problems.length + ' problem(s); fix them first:');
    for (const problem of problems) { console.error('  - ' + problem); annotate(problem); }
    process.exit(1);
  }
}

function main(argv) {
  const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
  const [command, ...rest] = argv;

  if (command === 'version') {
    const iosOnly = rest.includes('--ios-only');
    const args = rest.filter((arg) => arg !== '--ios-only');
    if (args.length !== 1) { console.error('usage: release.mjs version <version> [--ios-only]'); process.exit(1); }
    const count = setVersion(root, args[0], { iosOnly });
    console.log('Version set to ' + args[0] + ' (frameworks get ' + frameworkVersion(args[0]) + '), ' + count + ' files changed' +
                (iosOnly ? ' (iOS/shared only)' : ''));
    console.log('If the framework version changed, rerun ios/scripts/build-xcframework.sh' +
                (iosOnly ? '' : '; for Android, rerun android/scripts/build-maven.sh'));
    return;
  }

  if (command === 'check' || command === 'check-ios') {
    const iosOnly = command === 'check-ios' && rest.includes('--ios-only');
    const extra = rest.filter((arg) => !(command === 'check-ios' && arg === '--ios-only'));
    if (extra.length > 0) {
      console.error('usage: release.mjs ' + command + (command === 'check-ios' ? ' [--ios-only]' : ''));
      process.exit(1);
    }
    const version = currentVersion(root, { iosOnly });
    const full = command === 'check';
    const problems = checkAll(root, { androidBuilt: full, examples: full, iosOnly });
    if (full) problems.push(...runExampleChecks(root));
    for (const problem of problems) { console.log('  - ' + problem); annotate(problem); }
    console.log(problems.length === 0
      ? 'Complete' + (iosOnly ? ' (iOS/shared only)' : full ? '' : ' (without Android\'s maven/ and the examples)') + ': ' +
        publishOrder(root, { iosOnly }).length + ' packages' + (full ? ', ' + findExamples(root).length + ' examples' : '') +
        ', version ' + version + ', dist-tag ' + tagFor(version)
      : 'Found ' + problems.length + ' problem(s)');
    process.exit(problems.length === 0 ? 0 : 1);
  }

  if (command === 'check-examples') {
    const version = currentVersion(root);
    const problems = [...checkExamples(root, version), ...runExampleChecks(root)];
    for (const problem of problems) { console.log('  - ' + problem); annotate(problem); }
    console.log(problems.length === 0 ? 'Examples complete: ' + findExamples(root).length + ' examples, version ' + version
                                      : 'Found ' + problems.length + ' problem(s)');
    process.exit(problems.length === 0 ? 0 : 1);
  }

  // Only check what @nacrejs/android has built, without the iOS packages (check needs their
  // frameworks): used by scripts/smoke-android.sh, which runs where the frameworks are not built
  if (command === 'check-android') {
    const version = currentVersion(root);
    const problems = checkAndroid(root, version, { built: true });
    for (const problem of problems) { console.log('  - ' + problem); annotate(problem); }
    console.log(problems.length === 0 ? '@nacrejs/android complete: version ' + version : 'Found ' + problems.length + ' problem(s)');
    process.exit(problems.length === 0 ? 0 : 1);
  }

  if (command === 'pack') {
    const iosOnly = rest.includes('--ios-only');
    const args = rest.filter((arg) => arg !== '--ios-only');
    if (args.length > 1) { console.error('usage: release.mjs pack [--ios-only] [dir]'); process.exit(1); }
    requireClean(root, { iosOnly });
    const out = path.resolve(args[0] || path.join(root, 'build', 'npm'));
    fs.rmSync(out, { recursive: true, force: true });
    fs.mkdirSync(out, { recursive: true });
    for (const p of publishOrder(root, { iosOnly })) {
      const result = JSON.parse(execFileSync('npm', ['pack', '--json', '--pack-destination', out],
                                             { cwd: p.at, encoding: 'utf8' }))[0];
      console.log(p.name.padEnd(36) + (result.size / 1048576).toFixed(2).padStart(6) + ' MB  ' +
                  String(result.entryCount).padStart(4) + ' files  ' + result.filename);
    }
    console.log('Packed into ' + path.relative(process.cwd(), out));
    return;
  }

  if (command === 'publish') {
    const dry = rest.includes('--dry-run');
    if (rest.some((arg) => arg !== '--dry-run')) { console.error('usage: release.mjs publish [--dry-run]'); process.exit(1); }
    requireClean(root);
    const version = currentVersion(root);
    const tag = tagFor(version);
    console.log((dry ? 'Dry run, not publishing: ' : 'Publishing: ') + 'version ' + version + ', dist-tag ' + tag);
    const pending = new Set(pendingPackages(root, isPublishedOnNpm).map((p) => p.name));
    for (const p of publishOrder(root)) {
      if (!pending.has(p.name)) {
        console.log('→ ' + p.name + ': ' + version + ' is already on npm, skipping');
        continue;
      }
      console.log('→ ' + p.name);
      try {
        execFileSync('npm', ['publish', '--tag', tag, '--access', 'public', '--registry', REGISTRY,
                             ...(dry ? ['--dry-run'] : [])],
                     { cwd: p.at, stdio: 'inherit' });
      } catch {
        // npm's own error has already been printed above; here we only say where it stopped and
        // what to do next
        const text = p.name + ' failed to publish; stopping here. The packages before it are already published; rerunning the same command skips them and continues';
        console.error('\n' + text);
        annotate(text);
        process.exit(1);
      }
    }
    return;
  }

  if (command === 'pending') {
    for (const p of pendingPackages(root, isPublishedOnNpm)) console.log(p.name);
    return;
  }

  console.error('usage: release.mjs version <version> [--ios-only] | check | check-ios [--ios-only] | check-android | check-examples | pack [--ios-only] [dir] | pending | publish [--dry-run]');
  process.exit(1);
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  main(process.argv.slice(2));
}
