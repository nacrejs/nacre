// Tests for scripts/release.mjs: only the parts that touch neither the network nor npm: how
// versions are converted, the publishing order, how a package is judged "complete".
//
//   node --test scripts/test/*.test.mjs
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { test } from 'node:test';

import {
  checkAll, checkAndroid, checkAndroidModules, checkExamples, checkPackage, copyExample, copyNacrePackage, findExamples,
  frameworkVersion, pendingPackages, planExampleChecks, publishOrder, setVersion, tagFor,
} from '../release.mjs';

const LICENSE = 'the license text\n';

/**
 * Build a small repository in a temporary directory: the license at the root, plus the given
 * packages.
 * @param {Record<string, { pkg: object, files?: Record<string, string> }>} packages directory
 *   name → contents
 */
function repo(packages) {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'nacre-release-test-'));
  fs.writeFileSync(path.join(root, 'LICENSE.md'), LICENSE);
  fs.mkdirSync(path.join(root, 'ios'), { recursive: true });
  fs.writeFileSync(path.join(root, 'ios', 'project.yml'),
                   'a:\n        MARKETING_VERSION: "0.1.0"\n        NACRE_VERSION: "0.1.0"\nb:\n        MARKETING_VERSION: "0.1.0"\n');
  for (const [dir, { pkg, files = {} }] of Object.entries(packages)) {
    const at = path.join(root, 'packages', dir);
    fs.mkdirSync(at, { recursive: true });
    fs.writeFileSync(path.join(at, 'package.json'), JSON.stringify(pkg, null, 2) + '\n');
    for (const [file, content] of Object.entries(files)) {
      fs.mkdirSync(path.dirname(path.join(at, file)), { recursive: true });
      fs.writeFileSync(path.join(at, file), content);
    }
  }
  return root;
}

/** A complete package */
const good = (name, dir, extra = {}) => ({
  pkg: {
    name, version: '0.0.1', license: 'MIT',
    repository: { type: 'git', url: 'git+https://example.com/x.git', directory: 'packages/' + dir },
    files: ['index.d.ts'],
    publishConfig: { access: 'public', registry: 'https://registry.npmjs.org/' }, ...extra,
  },
  files: { 'index.d.ts': 'export {};\n', 'LICENSE.md': LICENSE, 'README.md': '# x\n' },
});

// ---------------------------------------------------------------- converting versions

test('dist-tag: a release version gets latest, a suffixed one gets the suffix name', () => {
  assert.equal(tagFor('0.0.1'), 'latest');
  assert.equal(tagFor('0.0.1-beta.1'), 'beta');
  assert.equal(tagFor('1.2.3-rc.0'), 'rc');
});

test('dist-tag: rejects something that is not a version number', () => {
  assert.throws(() => tagFor('beta'), /version number/);
  assert.throws(() => tagFor('0.0.1-'), /version number/);
});

test('framework version: drops the suffix, keeps the three numbers', () => {
  assert.equal(frameworkVersion('0.0.1-beta.1'), '0.0.1');
  assert.equal(frameworkVersion('1.2.3'), '1.2.3');
});

// ---------------------------------------------------------------- publishing order

test('publish order: types, runtime and CLI first, capability packages by name, unpublished ones left out', () => {
  const root = repo({
    photos: good('@nacrejs/photos', 'photos'),
    cli: good('@nacrejs/cli', 'cli'),
    'example-module': { pkg: { name: '@nacrejs/example-module', version: '0.0.1', private: true } },
    ios: good('@nacrejs/ios', 'ios'),
    camera: good('@nacrejs/camera', 'camera'),
    types: good('@nacrejs/types', 'types'),
  });
  assert.deepEqual(publishOrder(root).map((p) => p.name),
                   ['@nacrejs/types', '@nacrejs/ios', '@nacrejs/cli', '@nacrejs/camera', '@nacrejs/photos']);
});

// ---------------------------------------------------------------- whether a package is complete

test('complete package: no problems', () => {
  const root = repo({ types: good('@nacrejs/types', 'types') });
  assert.deepEqual(checkPackage(root, 'types', '0.0.1'), []);
});

for (const [what, change, expected] of [
  ['marked private', (p) => { p.pkg.private = true; }, /private/],
  ['version differs from the other packages', (p) => { p.pkg.version = '0.0.2'; }, /version is 0\.0\.2/],
  ['license is not MIT', (p) => { p.pkg.license = 'Apache-2.0'; }, /license/],
  ['public access not set', (p) => { delete p.pkg.publishConfig.access; }, /publishConfig\.access/],
  ['official registry not set', (p) => { delete p.pkg.publishConfig.registry; }, /publishConfig\.registry/],
  ['registry is a mirror', (p) => { p.pkg.publishConfig.registry = 'https://registry.npmmirror.com/'; },
   /publishConfig\.registry/],
  ['packed files not limited', (p) => { delete p.pkg.files; }, /files/],
  ['wrong repository directory', (p) => { p.pkg.repository.directory = 'packages/other'; }, /repository/],
  ['a file listed in files does not exist', (p) => { p.pkg.files.push('Missing.xcframework'); }, /Missing\.xcframework/],
  ['no license file', (p) => { delete p.files['LICENSE.md']; }, /LICENSE\.md/],
  ['license file differs from the root one', (p) => { p.files['LICENSE.md'] = 'edited\n'; }, /LICENSE\.md.*differs/],
  ['no README', (p) => { delete p.files['README.md']; }, /README\.md/],
  ['depends on another Nacre package without a pinned version', (p) => { p.pkg.peerDependencies = { '@nacrejs/types': '*' }; },
   /@nacrejs\/types.*0\.0\.1/],
]) {
  test('incomplete: ' + what, () => {
    const one = good('@nacrejs/types', 'types');
    change(one);
    const root = repo({ types: one });
    const problems = checkPackage(root, 'types', '0.0.1');
    assert.equal(problems.length, 1, JSON.stringify(problems));
    assert.match(problems[0], expected);
  });
}

test('depends on other Nacre packages pinned to the same version: no problems', () => {
  const one = good('@nacrejs/camera', 'camera',
                   { peerDependencies: { '@nacrejs/ios': '0.0.1', '@nacrejs/types': '0.0.1' } });
  assert.deepEqual(checkPackage(repo({ camera: one }), 'camera', '0.0.1'), []);
});

test('unpublished package: only requires it to be marked private', () => {
  const root = repo({ 'example-module': { pkg: { name: '@nacrejs/example-module', version: '9.9.9', private: true } } });
  assert.deepEqual(checkPackage(root, 'example-module', '0.0.1'), []);
});

test('unpublished package not marked private: reported, so it is not published by mistake', () => {
  const root = repo({ 'example-module': { pkg: { name: '@nacrejs/example-module', version: '0.0.1' } } });
  const problems = checkPackage(root, 'example-module', '0.0.1');
  assert.equal(problems.length, 1, JSON.stringify(problems));
  assert.match(problems[0], /private/);
});

// ---------------------------------------------------------------- changing the version

test('set version: updates every package version, the dependencies between packages, the framework version and the version in the startup log together', () => {
  const root = repo({
    types: good('@nacrejs/types', 'types'),
    camera: good('@nacrejs/camera', 'camera',
                 { peerDependencies: { '@nacrejs/ios': '0.0.1', '@nacrejs/types': '0.0.1', other: '^1.0.0' } }),
    'example-module': { pkg: { name: '@nacrejs/example-module', version: '0.0.1', private: true } },
  });
  setVersion(root, '0.0.2-beta.3');
  const read = (dir) => JSON.parse(fs.readFileSync(path.join(root, 'packages', dir, 'package.json'), 'utf8'));
  assert.equal(read('types').version, '0.0.2-beta.3');
  assert.equal(read('example-module').version, '0.0.2-beta.3');
  assert.deepEqual(read('camera').peerDependencies,
                   { '@nacrejs/ios': '0.0.2-beta.3', '@nacrejs/types': '0.0.2-beta.3', other: '^1.0.0' });
  assert.equal(fs.readFileSync(path.join(root, 'ios', 'project.yml'), 'utf8'),
               'a:\n        MARKETING_VERSION: "0.0.2"\n        NACRE_VERSION: "0.0.2-beta.3"\nb:\n        MARKETING_VERSION: "0.0.2"\n');
});

// The Android manifest holds the runtime's version (the generated project fetches nacre:runtime
// from the package's maven/ by it). The manifest has comments and blank lines; only this one value
// changes, everything else stays as it was
const ANDROID_MANIFEST = '{\n  "//": "notes",\n  "manifestVersion": 1,\n  "runtimeVersion": "0.0.1",\n\n  "runtime": "nacre:runtime"\n}\n';

test('set version: updates runtimeVersion in the Android manifest and leaves everything else untouched', () => {
  const root = repo({
    types: good('@nacrejs/types', 'types'),
    android: { pkg: { name: '@nacrejs/android', version: '0.0.1', private: true },
               files: { 'nacre-android.json': ANDROID_MANIFEST } },
  });
  setVersion(root, '0.0.2-beta.3');
  assert.equal(fs.readFileSync(path.join(root, 'packages', 'android', 'nacre-android.json'), 'utf8'),
               ANDROID_MANIFEST.replace('"runtimeVersion": "0.0.1"', '"runtimeVersion": "0.0.2-beta.3"'));
});

// A native module package for Android names the runtime version it was compiled against
// (requires.runtimeVersion in its nacre-android.json; the CLI requires it to equal the installed
// runtime). Our own module packages are released with the runtime, so the version moves with it
const MODULE_MANIFEST = '{\n  "//": "notes",\n  "capability": "example-module",\n  "requires": {\n    "runtimeVersion": "0.0.1"\n  },\n  "dependency": "nacre:example-module:1.0.0"\n}\n';

test('set version: updates requires.runtimeVersion in a module package\'s Android manifest and nothing else in it', () => {
  const root = repo({
    types: good('@nacrejs/types', 'types'),
    'example-module': { pkg: { name: '@nacrejs/example-module', version: '0.0.1', private: true },
                        files: { 'nacre-android.json': MODULE_MANIFEST } },
  });
  setVersion(root, '0.0.2-beta.3');
  assert.equal(fs.readFileSync(path.join(root, 'packages', 'example-module', 'nacre-android.json'), 'utf8'),
               MODULE_MANIFEST.replace('"runtimeVersion": "0.0.1"', '"runtimeVersion": "0.0.2-beta.3"'));
});

test('set version: rejects something that is not a version number and changes nothing', () => {
  const root = repo({ types: good('@nacrejs/types', 'types') });
  assert.throws(() => setVersion(root, 'next'), /version number/);
  assert.equal(JSON.parse(fs.readFileSync(path.join(root, 'packages', 'types', 'package.json'), 'utf8')).version,
               '0.0.1');
});

// ---------------------------------------------------------------- which are not published yet

test('pending packages: those already on npm at this version are skipped, order unchanged', () => {
  const root = repo({
    types: good('@nacrejs/types', 'types'),
    ios: good('@nacrejs/ios', 'ios'),
    cli: good('@nacrejs/cli', 'cli'),
    camera: good('@nacrejs/camera', 'camera'),
  });
  const asked = [];
  const pending = pendingPackages(root, (name, version) => {
    asked.push(name + '@' + version);
    return name === '@nacrejs/types' || name === '@nacrejs/cli';
  });
  assert.deepEqual(pending.map((p) => p.name), ['@nacrejs/ios', '@nacrejs/camera']);
  assert.deepEqual(asked, ['@nacrejs/types@0.0.1', '@nacrejs/ios@0.0.1', '@nacrejs/cli@0.0.1', '@nacrejs/camera@0.0.1']);
});

test('pending packages: empty when everything is published', () => {
  const root = repo({ types: good('@nacrejs/types', 'types') });
  assert.deepEqual(pendingPackages(root, () => true), []);
});

// ---------------------------------------------------------------- Android's prebuilt runtime

/**
 * A @nacrejs/android: the manifest has runtimeVersion, maven/ holds the given coordinates (poms
 * only), and the third-party notices list the noticed coordinates
 */
function androidRepo({ runtimeVersion = '0.0.1', runtime = true, coordinates = [], noticed = coordinates } = {}) {
  const files = {
    'nacre-android.json': ANDROID_MANIFEST.replace('"0.0.1"', JSON.stringify(runtimeVersion)),
    'THIRD-PARTY-NOTICES.md': '# Third-Party Notices\n\n| Library | License |\n| --- | --- |\n' +
      noticed.map((c) => '| `' + c + '` | Apache-2.0 |\n').join(''),
  };
  if (runtime) {
    for (const ext of ['aar', 'pom', 'module']) files['maven/nacre/runtime/0.0.1/runtime-0.0.1.' + ext] = ext;
  }
  for (const c of coordinates) {
    const [group, name, version] = c.split(':');
    files['maven/' + group.split('.').join('/') + '/' + name + '/' + version + '/' + name + '-' + version + '.pom'] =
      '<project/>';
  }
  return repo({ android: { pkg: { name: '@nacrejs/android', version: '0.0.1', private: true }, files } });
}

const LIBS = ['com.squareup.okhttp3:okhttp:5.5.1', 'androidx.core:core:1.13.0'];

test('Android: manifest runtimeVersion matches the version, no problems', () => {
  assert.deepEqual(checkAndroid(androidRepo(), '0.0.1', { built: false }), []);
});

test('Android: a wrong manifest runtimeVersion is reported whether or not it was built', () => {
  const problems = checkAndroid(androidRepo({ runtimeVersion: '0.1.0' }), '0.0.1', { built: false });
  assert.equal(problems.length, 1, JSON.stringify(problems));
  assert.match(problems[0], /runtimeVersion/);
  assert.match(problems[0], /0\.1\.0/);
});

test('Android built package: runtime present, every coordinate in the third-party notices, no problems', () => {
  assert.deepEqual(checkAndroid(androidRepo({ coordinates: LIBS }), '0.0.1', { built: true }), []);
});

test('Android built package: no runtime of this version in maven/, says to run the build script first', () => {
  const problems = checkAndroid(androidRepo({ runtime: false, coordinates: LIBS }), '0.0.1', { built: true });
  assert.equal(problems.length, 1, JSON.stringify(problems));
  assert.match(problems[0], /nacre\/runtime\/0\.0\.1/);
  assert.match(problems[0], /build-maven\.sh/);
});

test('Android built package: a coordinate in maven/ but not in the third-party notices is reported', () => {
  const problems = checkAndroid(androidRepo({ coordinates: LIBS, noticed: [LIBS[0]] }), '0.0.1', { built: true });
  assert.equal(problems.length, 1, JSON.stringify(problems));
  assert.match(problems[0], /androidx\.core:core:1\.13\.0/);
  assert.match(problems[0], /THIRD-PARTY-NOTICES/);
});

test('Android built package: a coordinate in the third-party notices but not in maven/ is reported too', () => {
  const problems = checkAndroid(androidRepo({ coordinates: [LIBS[0]], noticed: LIBS }), '0.0.1', { built: true });
  assert.equal(problems.length, 1, JSON.stringify(problems));
  assert.match(problems[0], /androidx\.core:core:1\.13\.0/);
});

test('Android not built: maven/ and the third-party notices are not checked', () => {
  assert.deepEqual(checkAndroid(androidRepo({ runtime: false, coordinates: LIBS, noticed: [] }), '0.0.1',
                                { built: false }), []);
});

// ---------------------------------------------------------------- Android native module packages

test('Android module packages: requires.runtimeVersion matches the version, no problems', () => {
  const root = repo({
    'example-module': { pkg: { name: '@nacrejs/example-module', version: '0.0.1', private: true },
                        files: { 'nacre-android.json': MODULE_MANIFEST } },
  });
  assert.deepEqual(checkAndroidModules(root, '0.0.1'), []);
});

test('Android module packages: a requires.runtimeVersion behind the version is reported', () => {
  const root = repo({
    'example-module': { pkg: { name: '@nacrejs/example-module', version: '0.0.1', private: true },
                        files: { 'nacre-android.json': MODULE_MANIFEST } },
  });
  const problems = checkAndroidModules(root, '0.0.2');
  assert.equal(problems.length, 1);
  assert.match(problems[0], /^@nacrejs\/example-module: nacre-android\.json has requires\.runtimeVersion 0\.0\.1, expected 0\.0\.2/);
});

test('Android module packages: @nacrejs/android itself and packages without the manifest are not modules', () => {
  const root = repo({
    android: { pkg: { name: '@nacrejs/android', version: '0.0.1', private: true },
               files: { 'nacre-android.json': ANDROID_MANIFEST } },
    types: good('@nacrejs/types', 'types'),
  });
  assert.deepEqual(checkAndroidModules(root, '0.0.2'), []);
});

// ---------------------------------------------------------------- the whole repository: check and check-ios

/**
 * A repository about to be published: types, plus a published @nacrejs/android whose maven/ has not
 * been built (as on the macOS job, where it is built on Linux instead)
 */
function releaseRepo({ androidVersion = '0.0.1' } = {}) {
  const android = good('@nacrejs/android', 'android',
                       { version: androidVersion, files: ['nacre-android.json', 'maven', 'THIRD-PARTY-NOTICES.md'] });
  android.files = { ...android.files, 'nacre-android.json': ANDROID_MANIFEST, 'THIRD-PARTY-NOTICES.md': '# Notices\n' };
  const root = repo({ types: good('@nacrejs/types', 'types'), android });
  fs.writeFileSync(path.join(root, 'ios', 'project.yml'),
                   'a:\n        MARKETING_VERSION: "0.0.1"\n        NACRE_VERSION: "0.0.1"\n');
  return root;
}

test('check: a published @nacrejs/android without maven/ is incomplete', () => {
  const problems = checkAll(releaseRepo());
  assert.ok(problems.some((p) => /^@nacrejs\/android: "files" lists maven, which does not exist/.test(p)), problems.join('\n'));
  assert.ok(problems.some((p) => /^@nacrejs\/android: maven\/ has no nacre\/runtime\/0\.0\.1/.test(p)), problems.join('\n'));
});

test('check-ios: what Android builds (maven/) is not checked, so nothing is reported', () => {
  assert.deepEqual(checkAll(releaseRepo(), { androidBuilt: false }), []);
});

test('check-ios: the rest of @nacrejs/android is still checked', () => {
  const problems = checkAll(releaseRepo({ androidVersion: '0.0.2' }), { androidBuilt: false });
  assert.deepEqual(problems, ['@nacrejs/android: version is 0.0.2, the other packages are 0.0.1']);
});

// ---------------------------------------------------------------- examples
//
// examples/<topic>/<platform>/ is a Nacre project each. They install the published packages by
// their exact version, so the version moves with the packages, and the check makes sure they still
// type-check (and bundle, for those that bundle) against the packages about to be published.

/**
 * Add example projects to a repository.
 * @param {string} root
 * @param {Record<string, Record<string, string | object>>} examples path under examples/ → files
 *   (objects are written as JSON)
 */
function addExamples(root, examples) {
  for (const [dir, files] of Object.entries(examples)) {
    for (const [file, content] of Object.entries(files)) {
      const at = path.join(root, 'examples', dir, file);
      fs.mkdirSync(path.dirname(at), { recursive: true });
      fs.writeFileSync(at, typeof content === 'string' ? content : JSON.stringify(content, null, 2) + '\n');
    }
  }
  return root;
}

/** A complete example project on a platform */
const example = (platform, { deps = {}, scripts = {}, config = {} } = {}) => ({
  'package.json': {
    name: 'nacre-example', private: true, scripts: { check: 'tsc --noEmit', ...scripts },
    devDependencies: {
      '@nacrejs/cli': '0.0.1', ['@nacrejs/' + platform]: '0.0.1', '@nacrejs/types': '0.0.1', typescript: '5.9.3', ...deps,
    },
  },
  'nacre.config.json': { platform, name: 'Example', ...(platform === 'ios' ? { bundleId: 'com.example.x' } : { applicationId: 'com.example.x' }), ...config },
  'tsconfig.json': '{}\n',
  'main.js': 'console.log("ready");\n',
});

const readJson = (file) => JSON.parse(fs.readFileSync(file, 'utf8'));

test('examples: found as examples/<topic>/<platform>/, sorted, other directories ignored', () => {
  const root = addExamples(repo({ types: good('@nacrejs/types', 'types') }), {
    'text/ios': example('ios'),
    'text/android': example('android'),
    'layout/android': example('android'),
    'README.md': {},
    'notes/web': example('ios'),
  });
  fs.writeFileSync(path.join(root, 'examples', 'README.md'), '# Examples\n');
  assert.deepEqual(findExamples(root).map((e) => e.dir),
                   ['examples/layout/android', 'examples/text/android', 'examples/text/ios']);
  assert.deepEqual(findExamples(root).map((e) => [e.topic, e.platform]),
                   [['layout', 'android'], ['text', 'android'], ['text', 'ios']]);
});

test('examples: none when there is no examples/ directory', () => {
  assert.deepEqual(findExamples(repo({ types: good('@nacrejs/types', 'types') })), []);
});

test('set version: updates the @nacrejs dependencies of every example and leaves the rest of package.json alone', () => {
  const root = addExamples(repo({ types: good('@nacrejs/types', 'types') }), {
    'text/ios': example('ios', { deps: { '@nacrejs/photos': '0.0.1' } }),
    'react/android': example('android', { deps: { react: '19.3.1' }, scripts: { build: 'esbuild main.jsx' } }),
  });
  setVersion(root, '0.0.2-beta.3');
  assert.deepEqual(readJson(path.join(root, 'examples', 'text', 'ios', 'package.json')).devDependencies, {
    '@nacrejs/cli': '0.0.2-beta.3', '@nacrejs/ios': '0.0.2-beta.3', '@nacrejs/types': '0.0.2-beta.3',
    '@nacrejs/photos': '0.0.2-beta.3', typescript: '5.9.3',
  });
  const react = readJson(path.join(root, 'examples', 'react', 'android', 'package.json'));
  assert.equal(react.devDependencies.react, '19.3.1');
  assert.deepEqual(react.scripts, { check: 'tsc --noEmit', build: 'esbuild main.jsx' });
});

test('set version: a native module package inside an example gets its peer dependencies and requires.runtimeVersion moved, nothing else', () => {
  const root = addExamples(repo({ types: good('@nacrejs/types', 'types') }), {
    'native-module/android': {
      ...example('android', { deps: { 'example-greeter': 'file:./greeter' } }),
      'greeter/package.json': { name: 'example-greeter', version: '1.0.0', peerDependencies: { '@nacrejs/android': '0.0.1' } },
      'greeter/nacre-android.json': MODULE_MANIFEST,
    },
  });
  setVersion(root, '0.0.2');
  const at = path.join(root, 'examples', 'native-module', 'android');
  assert.deepEqual(readJson(path.join(at, 'greeter', 'package.json')),
                   { name: 'example-greeter', version: '1.0.0', peerDependencies: { '@nacrejs/android': '0.0.2' } });
  assert.equal(fs.readFileSync(path.join(at, 'greeter', 'nacre-android.json'), 'utf8'),
               MODULE_MANIFEST.replace('"runtimeVersion": "0.0.1"', '"runtimeVersion": "0.0.2"'));
  assert.equal(readJson(path.join(at, 'package.json')).devDependencies['example-greeter'], 'file:./greeter');
});

test('set version: what npm installed into an example and the native project generated in it are left alone', () => {
  const root = addExamples(repo({ types: good('@nacrejs/types', 'types') }), {
    'text/android': {
      ...example('android'),
      'node_modules/@nacrejs/types/package.json': { name: '@nacrejs/types', version: '0.0.1' },
      'node_modules/other/nacre-android.json': MODULE_MANIFEST,
      'android/app/package.json': { name: 'generated', dependencies: { '@nacrejs/types': '0.0.1' } },
    },
  });
  setVersion(root, '0.0.2');
  const at = path.join(root, 'examples', 'text', 'android');
  assert.equal(readJson(path.join(at, 'node_modules', '@nacrejs', 'types', 'package.json')).version, '0.0.1');
  assert.equal(fs.readFileSync(path.join(at, 'node_modules', 'other', 'nacre-android.json'), 'utf8'), MODULE_MANIFEST);
  assert.equal(readJson(path.join(at, 'android', 'app', 'package.json')).dependencies['@nacrejs/types'], '0.0.1');
  assert.equal(readJson(path.join(at, 'package.json')).devDependencies['@nacrejs/types'], '0.0.2');
});

test('examples check: complete examples, no problems', () => {
  const root = addExamples(repo({ types: good('@nacrejs/types', 'types') }), {
    'text/ios': example('ios'),
    'native-module/android': {
      ...example('android', { deps: { 'example-greeter': 'file:./greeter' } }),
      'greeter/package.json': { name: 'example-greeter', version: '1.0.0' },
      'greeter/nacre-android.json': MODULE_MANIFEST,
    },
  });
  assert.deepEqual(checkExamples(root, '0.0.1'), []);
});

for (const [what, dir, files, expected] of [
  ['a Nacre package pinned to another version', 'text/ios',
   example('ios', { deps: { '@nacrejs/types': '0.0.0' } }),
   /^examples\/text\/ios: @nacrejs\/types must be 0\.0\.1 \(the version about to be published\), it is 0\.0\.0$/],
  ['a Nacre package with a range instead of an exact version', 'text/ios',
   example('ios', { deps: { '@nacrejs/cli': '^0.0.1' } }),
   /^examples\/text\/ios: @nacrejs\/cli must be 0\.0\.1 .*it is \^0\.0\.1$/],
  ['a Nacre package taken from the repository instead of npm', 'text/ios',
   example('ios', { deps: { '@nacrejs/types': 'file:../../../packages/types' } }),
   /^examples\/text\/ios: @nacrejs\/types must be 0\.0\.1 .*file:/],
  ['a local package outside the example', 'native-module/ios',
   example('ios', { deps: { greeter: 'file:../greeter' } }),
   /^examples\/native-module\/ios: greeter is file:\.\.\/greeter, which is outside the example/],
  ['the config names the other platform', 'text/ios',
   example('ios', { config: { platform: 'android' } }),
   /^examples\/text\/ios: nacre\.config\.json has platform "android", but the example is in ios\/$/],
  ['no nacre.config.json', 'text/android',
   (() => { const e = example('android'); delete e['nacre.config.json']; return e; })(),
   /^examples\/text\/android: no nacre\.config\.json$/],
  ['no tsconfig.json', 'text/android',
   (() => { const e = example('android'); delete e['tsconfig.json']; return e; })(),
   /^examples\/text\/android: no tsconfig\.json/],
  ['a module manifest behind the version', 'native-module/android',
   { ...example('android'), 'greeter/package.json': { name: 'example-greeter', version: '1.0.0' },
     'greeter/nacre-android.json': MODULE_MANIFEST.replace('0.0.1', '0.0.0') },
   /^examples\/native-module\/android\/greeter: nacre-android\.json has requires\.runtimeVersion 0\.0\.0, expected 0\.0\.1/],
]) {
  test('examples check: ' + what, () => {
    const root = addExamples(repo({ types: good('@nacrejs/types', 'types') }), { [dir]: files });
    const problems = checkExamples(root, '0.0.1');
    assert.equal(problems.length, 1, JSON.stringify(problems));
    assert.match(problems[0], expected);
  });
}

test('check: the examples are checked only when asked (check before a release), not by check-ios, which runs on pull requests', () => {
  const root = addExamples(releaseRepo(), { 'text/ios': example('ios', { deps: { '@nacrejs/types': '0.0.0' } }) });
  assert.deepEqual(checkAll(root, { androidBuilt: false }), []);
  assert.deepEqual(checkAll(root, { androidBuilt: false, examples: true }),
                   ['examples/text/ios: @nacrejs/types must be 0.0.1 (the version about to be published), it is 0.0.0']);
});

test('check: android capability packages treat maven as unbuilt only when androidBuilt is false', () => {
  const base = releaseRepo();
  const at = path.join(base, 'packages', 'android-barcode');
  fs.mkdirSync(at, { recursive: true });
  fs.writeFileSync(path.join(at, 'package.json'), JSON.stringify({
    name: '@nacrejs/android-barcode',
    version: '0.0.1',
    license: 'MIT',
    repository: { type: 'git', url: 'git+https://example.com/x.git', directory: 'packages/android-barcode' },
    files: ['index.d.ts', 'nacre-android.json', 'maven'],
    publishConfig: { access: 'public', registry: 'https://registry.npmjs.org/' },
  }, null, 2) + '\n');
  fs.writeFileSync(path.join(at, 'index.d.ts'), 'export {};\n');
  fs.writeFileSync(path.join(at, 'README.md'), '# barcode\n');
  fs.writeFileSync(path.join(at, 'LICENSE.md'), LICENSE);
  fs.writeFileSync(path.join(at, 'nacre-android.json'), MODULE_MANIFEST);

  assert.deepEqual(checkAll(base, { androidBuilt: false }), []);
  assert.match(checkAll(base, { androidBuilt: true }).join('\n'), /"files" lists maven, which does not exist/);
});

test('examples plan: one install for every other dependency, Nacre packages copied from packages/, a type check for each, a bundle for those with a build script', () => {
  const root = addExamples(repo({
    types: good('@nacrejs/types', 'types'), cli: good('@nacrejs/cli', 'cli'), ios: good('@nacrejs/ios', 'ios'),
    android: good('@nacrejs/android', 'android'), photos: good('@nacrejs/photos', 'photos'),
  }), {
    'text/ios': example('ios', { deps: { '@nacrejs/photos': '0.0.1' } }),
    'react/android': example('android', { deps: { react: '19.3.1', esbuild: '0.28.2' }, scripts: { build: 'esbuild main.jsx' } }),
    'native-module/ios': example('ios', { deps: { 'example-greeter': 'file:./greeter' } }),
  });
  const plan = planExampleChecks(root);
  assert.deepEqual(plan.problems, []);
  assert.deepEqual(plan.install, ['esbuild@0.28.2', 'react@19.3.1', 'typescript@5.9.3']);
  assert.deepEqual(plan.nacre, [
    { name: '@nacrejs/android', dir: 'android' }, { name: '@nacrejs/cli', dir: 'cli' },
    { name: '@nacrejs/ios', dir: 'ios' }, { name: '@nacrejs/photos', dir: 'photos' }, { name: '@nacrejs/types', dir: 'types' },
  ]);
  assert.deepEqual(plan.steps, [
    { example: 'examples/native-module/ios', step: 'typecheck' },
    { example: 'examples/react/android', step: 'typecheck' },
    { example: 'examples/react/android', step: 'build' },
    { example: 'examples/text/ios', step: 'typecheck' },
  ]);
});

test('examples plan: two examples that want different versions of the same dependency are reported', () => {
  const root = addExamples(repo({ types: good('@nacrejs/types', 'types'), cli: good('@nacrejs/cli', 'cli'),
                                  ios: good('@nacrejs/ios', 'ios'), android: good('@nacrejs/android', 'android') }), {
    'text/ios': example('ios', { deps: { typescript: '5.9.2' } }),
    'text/android': example('android'),
  });
  const { problems } = planExampleChecks(root);
  assert.equal(problems.length, 1, JSON.stringify(problems));
  assert.match(problems[0], /^examples: typescript is 5\.9\.3 in examples\/text\/android but 5\.9\.2 in examples\/text\/ios/);
});

test('examples plan: an example without typescript is reported, it cannot be type-checked', () => {
  const root = addExamples(repo({ types: good('@nacrejs/types', 'types'), cli: good('@nacrejs/cli', 'cli'),
                                  ios: good('@nacrejs/ios', 'ios') }), {
    'text/ios': (() => { const e = example('ios'); delete e['package.json'].devDependencies.typescript; return e; })(),
  });
  assert.deepEqual(planExampleChecks(root).problems,
                   ['examples/text/ios: typescript is not in its dependencies, so it cannot be type-checked']);
});

test('examples plan: a Nacre package that is not in packages/ is reported', () => {
  const root = addExamples(repo({ types: good('@nacrejs/types', 'types') }), {
    'text/ios': example('ios'),
  });
  const { problems } = planExampleChecks(root);
  assert.deepEqual(problems, [
    'examples/text/ios: depends on @nacrejs/cli, which is not a package under packages/',
    'examples/text/ios: depends on @nacrejs/ios, which is not a package under packages/',
  ]);
});

/** Every file under a directory, relative, sorted */
function listFiles(dir) {
  const out = [];
  const walk = (at, rel) => {
    for (const entry of fs.readdirSync(at, { withFileTypes: true })) {
      if (entry.isDirectory()) walk(path.join(at, entry.name), rel + entry.name + '/');
      else out.push(rel + entry.name);
    }
  };
  walk(dir, '');
  return out.sort();
}

test('copy an example: its own files only, not what npm installed, the generated native project or bundler output', () => {
  const root = addExamples(repo({}), {
    'react/ios': {
      ...example('ios'),
      'src/app.jsx': 'export {};\n',
      'assets/page.html': '<p></p>\n',
      'node_modules/react/index.js': '',
      'ios/project.yml': '',
      'dist/main.js': '',
    },
  });
  const to = path.join(fs.mkdtempSync(path.join(os.tmpdir(), 'nacre-release-test-')), 'react-ios');
  copyExample(path.join(root, 'examples', 'react', 'ios'), to);
  assert.deepEqual(listFiles(to),
                   ['assets/page.html', 'main.js', 'nacre.config.json', 'package.json', 'src/app.jsx', 'tsconfig.json']);
});

test('copy a Nacre package for the type check: without the prebuilt frameworks and maven/', () => {
  const root = repo({
    photos: { pkg: { name: '@nacrejs/photos', version: '0.0.1' },
              files: { 'index.d.ts': '', 'nacre-ios.json': '{}', 'NacrePhotos.xcframework/Info.plist': '' } },
    android: { pkg: { name: '@nacrejs/android', version: '0.0.1' },
               files: { 'nacre-android.json': '{}', 'maven/nacre/runtime/x.pom': '', 'template/gradlew': '' } },
  });
  const to = fs.mkdtempSync(path.join(os.tmpdir(), 'nacre-release-test-'));
  copyNacrePackage(path.join(root, 'packages', 'photos'), path.join(to, 'photos'));
  copyNacrePackage(path.join(root, 'packages', 'android'), path.join(to, 'android'));
  assert.deepEqual(listFiles(path.join(to, 'photos')), ['index.d.ts', 'nacre-ios.json', 'package.json']);
  assert.deepEqual(listFiles(path.join(to, 'android')), ['nacre-android.json', 'package.json', 'template/gradlew']);
});

test('check-ios skips unbuilt maven/ on Android capability module packages', () => {
  const root = repo({
    types: good('@nacrejs/types', 'types'),
    'android-push': {
      pkg: {
        ...good('@nacrejs/android-push', 'android-push').pkg,
        files: ['index.js', 'index.d.ts', 'nacre-android.json', 'maven'],
      },
      files: {
        'index.js': 'export {};\n',
        'index.d.ts': 'export {};\n',
        'nacre-android.json': JSON.stringify({
          capability: 'android-push',
          requires: { runtimeVersion: '0.0.1' },
          project: ':push',
          maven: 'maven',
          dependency: 'nacre.push:android-push:1.0.0',
        }),
        'LICENSE.md': LICENSE,
        'README.md': '# push\n',
      },
    },
  });
  assert.deepEqual(checkAll(root, { androidBuilt: false }), []);
  assert.match(checkAll(root, { androidBuilt: true }).join('\n'), /"files" lists maven/);
});

// ---------------------------------------------------------------- --ios-only temporary pre-releases

test('publish order with iosOnly leaves out @nacrejs/android and Android capability packages', () => {
  const root = repo({
    types: good('@nacrejs/types', 'types'),
    ios: good('@nacrejs/ios', 'ios'),
    cli: good('@nacrejs/cli', 'cli'),
    camera: good('@nacrejs/camera', 'camera'),
    android: good('@nacrejs/android', 'android'),
    'android-push': {
      pkg: good('@nacrejs/android-push', 'android-push').pkg,
      files: { 'index.d.ts': 'export {};\n', 'nacre-android.json': MODULE_MANIFEST, 'LICENSE.md': LICENSE, 'README.md': '# p\n' },
    },
  });
  assert.deepEqual(publishOrder(root, { iosOnly: true }).map((p) => p.name),
                   ['@nacrejs/types', '@nacrejs/ios', '@nacrejs/cli', '@nacrejs/camera']);
});

test('set version with iosOnly updates iOS and shared packages plus project.yml, leaving Android and examples untouched', () => {
  const root = addExamples(repo({
    types: good('@nacrejs/types', 'types'),
    ios: good('@nacrejs/ios', 'ios'),
    cli: good('@nacrejs/cli', 'cli'),
    camera: good('@nacrejs/camera', 'camera',
                 { peerDependencies: { '@nacrejs/ios': '0.0.1', '@nacrejs/types': '0.0.1' } }),
    android: { pkg: good('@nacrejs/android', 'android').pkg,
               files: { 'index.d.ts': 'export {};\n', 'nacre-android.json': ANDROID_MANIFEST, 'LICENSE.md': LICENSE, 'README.md': '# a\n' } },
    'android-push': {
      pkg: good('@nacrejs/android-push', 'android-push',
                { peerDependencies: { '@nacrejs/android': '0.0.1', '@nacrejs/types': '0.0.1' } }).pkg,
      files: { 'index.d.ts': 'export {};\n', 'nacre-android.json': MODULE_MANIFEST, 'LICENSE.md': LICENSE, 'README.md': '# p\n' },
    },
  }), {
    'hello/ios': example('ios', { deps: { '@nacrejs/ios': '0.0.1' } }),
  });
  setVersion(root, '0.1.0-beta.1', { iosOnly: true });
  const read = (dir) => JSON.parse(fs.readFileSync(path.join(root, 'packages', dir, 'package.json'), 'utf8'));
  assert.equal(read('types').version, '0.1.0-beta.1');
  assert.equal(read('ios').version, '0.1.0-beta.1');
  assert.equal(read('cli').version, '0.1.0-beta.1');
  assert.deepEqual(read('camera').peerDependencies, { '@nacrejs/ios': '0.1.0-beta.1', '@nacrejs/types': '0.1.0-beta.1' });
  assert.equal(read('android').version, '0.0.1');
  assert.equal(read('android-push').version, '0.0.1');
  assert.deepEqual(read('android-push').peerDependencies, { '@nacrejs/android': '0.0.1', '@nacrejs/types': '0.0.1' });
  assert.equal(fs.readFileSync(path.join(root, 'packages', 'android', 'nacre-android.json'), 'utf8'), ANDROID_MANIFEST);
  assert.equal(readJson(path.join(root, 'examples', 'hello', 'ios', 'package.json')).devDependencies['@nacrejs/ios'], '0.0.1');
  assert.equal(fs.readFileSync(path.join(root, 'ios', 'project.yml'), 'utf8'),
               'a:\n        MARKETING_VERSION: "0.1.0"\n        NACRE_VERSION: "0.1.0-beta.1"\nb:\n        MARKETING_VERSION: "0.1.0"\n');
});

test('check-ios with iosOnly ignores Android package version drift while still checking iOS packages', () => {
  const root = releaseRepo({ androidVersion: '0.0.1' });
  setVersion(root, '0.1.0-beta.1', { iosOnly: true });
  assert.equal(JSON.parse(fs.readFileSync(path.join(root, 'packages', 'android', 'package.json'), 'utf8')).version, '0.0.1');
  assert.deepEqual(checkAll(root, { androidBuilt: false, iosOnly: true }), []);

  const badRoot = releaseRepo({ androidVersion: '0.0.1' });
  setVersion(badRoot, '0.1.0-beta.1', { iosOnly: true });
  fs.unlinkSync(path.join(badRoot, 'packages', 'types', 'README.md'));
  const problems = checkAll(badRoot, { androidBuilt: false, iosOnly: true });
  assert.equal(problems.length, 1);
  assert.match(problems[0], /@nacrejs\/types: no README\.md/);
});
