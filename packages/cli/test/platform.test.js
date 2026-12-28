// platform in nacre.config.json: one platform per project; the command reads it to decide whether
// to generate ios/ or android/. Platform settings are written directly at the top level; the old
// wrapper layer "ios": { … } is gone, and the old form is not kept.
//
//   node --test packages/cli/test/
//
// Each case creates a minimal project in a temporary directory, runs the command once, and looks at
// the errors and what was generated.
'use strict';

const assert = require('node:assert/strict');
const { spawnSync } = require('node:child_process');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { test } = require('node:test');

const CLI = path.resolve(__dirname, '..', 'bin', 'nacre.js');
const IOS_PKG = path.resolve(__dirname, '..', '..', 'ios');
const MACOS_PKG = path.resolve(__dirname, '..', '..', 'macos');

/**
 * Create a project and run the command once.
 * @param {object} config the content of nacre.config.json
 * @param {{ ios?: boolean, macos?: boolean }} [installed] which platform packages are installed (default: @nacrejs/ios installed)
 * @param {Record<string, string>} [files] extra files in the project (directories in the path are created)
 */
function generate(config, installed = { ios: true }, files = {}) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'nacre-cli-test-'));
  if (installed.ios) {
    const at = path.join(dir, 'node_modules', '@nacrejs', 'ios');
    fs.mkdirSync(path.dirname(at), { recursive: true });
    fs.symlinkSync(IOS_PKG, at, 'dir');
  }
  if (installed.macos) {
    const at = path.join(dir, 'node_modules', '@nacrejs', 'macos');
    fs.mkdirSync(path.dirname(at), { recursive: true });
    fs.symlinkSync(MACOS_PKG, at, 'dir');
  }
  for (const [file, content] of Object.entries(files)) {
    fs.mkdirSync(path.dirname(path.join(dir, file)), { recursive: true });
    fs.writeFileSync(path.join(dir, file), content);
  }
  fs.writeFileSync(path.join(dir, 'package.json'), '{}');
  if (!files['main.js']) fs.writeFileSync(path.join(dir, 'main.js'), '');
  fs.writeFileSync(path.join(dir, 'nacre.config.json'), JSON.stringify(config));
  const out = spawnSync('node', [CLI, 'generate', dir, '--runtime=source', '--no-xcodegen'], { encoding: 'utf8' });
  return {
    ok: out.status === 0,
    stdout: out.stdout || '',
    stderr: out.stderr || '',
    exists: (file) => fs.existsSync(path.join(dir, file)),
  };
}

const IOS = { platform: 'ios', name: 'Shop', bundleId: 'com.example.shop' };

/** It reported an error and generated nothing */
function assertRejected(out) {
  assert.equal(out.ok, false, 'expected an error, but generation succeeded');
  assert.match(out.stderr, /^nacre: /);
  assert.equal(out.exists('ios'), false, 'ios/ was generated despite the error');
  assert.equal(out.exists('android'), false, 'android/ was generated despite the error');
  assert.equal(out.exists('macos'), false, 'macos/ was generated despite the error');
}

test('platform is ios: generates ios/, not android/ or macos/', () => {
  const out = generate(IOS);
  assert.equal(out.ok, true, out.stderr);
  assert.equal(out.exists('ios/project.yml'), true);
  assert.equal(out.exists('android'), false);
  assert.equal(out.exists('macos'), false);
});

test('platform is macos: generates macos/, not ios/ or android/', () => {
  const out = generate({ platform: 'macos', name: 'Shop', bundleId: 'com.example.shop' }, { macos: true });
  assert.equal(out.ok, true, out.stderr);
  assert.equal(out.exists('macos/project.yml'), true);
  assert.equal(out.exists('ios'), false);
  assert.equal(out.exists('android'), false);
});

test('platform missing: error says to set platform, lists ios, android, and macos', () => {
  const out = generate({ name: 'Shop', bundleId: 'com.example.shop' });
  assertRejected(out);
  assert.match(out.stderr, /"platform"/);
  assert.match(out.stderr, /"ios"/);
  assert.match(out.stderr, /"android"/);
  assert.match(out.stderr, /"macos"/);
});

for (const [what, platform] of [
  ['an unknown platform', 'web'],
  ['in the wrong case', 'iOS'],
  ['an empty string', ''],
  ['not a string', true],
  ['an array', ['ios']],
]) {
  test('platform is ' + what + ': error, lists ios, android, and macos', () => {
    const out = generate({ ...IOS, platform });
    assertRejected(out);
    assert.match(out.stderr, /"platform"/);
    assert.match(out.stderr, /"ios", "android", or "macos"/);
  });
}

test('an invalid platform: the error quotes the value given', () => {
  const out = generate({ ...IOS, platform: 'web' });
  assert.match(out.stderr, /"web"/);
});

test('old format (no platform, platform settings nested in "ios"): error says to add platform and move the keys to the top level', () => {
  const out = generate({
    name: 'Shop', bundleId: 'com.example.shop',
    ios: { urlSchemes: ['shop'], infoPlist: { NSCameraUsageDescription: 'Scan' } },
  });
  assertRejected(out);
  assert.match(out.stderr, /"platform": "ios"/);
  assert.match(out.stderr, /top level/);
  // Names the keys that need moving
  assert.match(out.stderr, /urlSchemes/);
  assert.match(out.stderr, /infoPlist/);
});

test('platform set but the "ios" section still present: error says to move its keys to the top level', () => {
  const out = generate({ ...IOS, ios: { orientations: ['portrait'] } });
  assertRejected(out);
  assert.match(out.stderr, /"ios"/);
  assert.match(out.stderr, /top level/);
  assert.match(out.stderr, /orientations/);
});

test('"ios" is an empty object: also an error', () => {
  const out = generate({ ...IOS, ios: {} });
  assertRejected(out);
  assert.match(out.stderr, /"ios"/);
});

test('platform is android, @nacrejs/android not installed: error says to install it', () => {
  const out = generate({ platform: 'android', name: 'Shop', applicationId: 'com.example.shop' });
  assertRejected(out);
  assert.match(out.stderr, /@nacrejs\/android is not installed/);
  assert.match(out.stderr, /npm install @nacrejs\/android/);
});

test('platform is android: @nacrejs/ios is not used even when installed', () => {
  const out = generate({ platform: 'android', name: 'Shop', applicationId: 'com.example.shop' });
  assert.doesNotMatch(out.stderr, /@nacrejs\/ios/);
});

test('platform is ios, @nacrejs/ios not installed: error says to install it', () => {
  const out = generate(IOS, { ios: false });
  assertRejected(out);
  assert.match(out.stderr, /@nacrejs\/ios is not installed/);
});

test('an invalid platform is reported first, whether or not the platform package is installed', () => {
  const out = generate({ ...IOS, platform: 'web' }, { ios: false });
  assert.match(out.stderr, /"platform"/);
  assert.doesNotMatch(out.stderr, /not installed/);
});

// After flattening, the easiest mistake is writing the other platform's key (e.g. bundleId in an
// Android project). Errors in both directions, saying what it is called on this platform; reported
// before checking whether the platform package is installed
const ANDROID = { platform: 'android', name: 'Shop', applicationId: 'com.example.shop' };

for (const [key, value, hint] of [
  ['bundleId', 'com.example.shop', /"applicationId"/],
  ['version', '1.0', /"versionName"/],
  ['buildNumber', '1', /"versionCode"/],
  ['deploymentTarget', '26.0', /"minSdk"/],
  ['orientations', ['portrait'], /"screenOrientation"/],
  ['infoPlist', {}, /"permissions"/],
  ['entitlements', {}, /entitlements/],
]) {
  test('android project with the iOS key ' + key + ': error gives the Android name', () => {
    const out = generate({ ...ANDROID, [key]: value }, { ios: false });
    assertRejected(out);
    assert.match(out.stderr, new RegExp('"' + key + '" is an iOS key'));
    assert.match(out.stderr, hint);
    assert.doesNotMatch(out.stderr, /not installed/);
  });
}

for (const [key, value, hint] of [
  ['applicationId', 'com.example.shop', /"bundleId"/],
  ['versionName', '1.0', /"version"/],
  ['versionCode', 1, /"buildNumber"/],
  ['minSdk', 30, /"deploymentTarget"/],
  ['screenOrientation', 'portrait', /"orientations"/],
  ['permissions', [], /"infoPlist"/],
  ['cleartextDomains', [], /NSAppTransportSecurity/],
  ['iconBackground', '#FFFFFF', /icon\.png/],
]) {
  test('iOS project with the Android key ' + key + ': error gives the iOS name', () => {
    const out = generate({ ...IOS, [key]: value });
    assertRejected(out);
    assert.match(out.stderr, new RegExp('"' + key + '" is an Android key'));
    assert.match(out.stderr, hint);
  });
}

// Same for icon and splash screen files: putting the other platform's ones is an error in both
// directions, saying what this platform expects. Also reported before checking whether the platform
// package is installed (file names compared exactly, a different case does not count, same as when
// finding the icon)
for (const [file, content, hint] of [
  ['icon.png', 'png', /icon-foreground\.png/],
  ['icon.icon/icon.json', '{}', /icon-foreground\.png/],
  ['launch.storyboard', '<document/>', /"launchScreen"/],
]) {
  const name = file.split('/')[0];
  test('android project with the iOS file ' + name + ': error says what to use on Android', () => {
    const out = generate(ANDROID, { ios: false }, { [file]: content });
    assertRejected(out);
    assert.match(out.stderr, new RegExp(name.replace('.', '\\.') + ' is an iOS file'));
    assert.match(out.stderr, hint);
    assert.doesNotMatch(out.stderr, /not installed/);
  });
}

for (const file of ['icon-foreground.png', 'icon-background.png', 'icon-monochrome.png']) {
  test('iOS project with the Android file ' + file + ': error says what to use on iOS', () => {
    const out = generate(IOS, { ios: true }, { [file]: 'png' });
    assertRejected(out);
    assert.match(out.stderr, new RegExp(file.replace('.', '\\.') + ' is an Android file'));
    assert.match(out.stderr, /icon\.png/);
  });
}

test('platform is macos, @nacrejs/macos not installed: error says to install it', () => {
  const out = generate({ platform: 'macos', name: 'Shop', bundleId: 'com.example.shop' }, { ios: false, macos: false });
  assertRejected(out);
  assert.match(out.stderr, /@nacrejs\/macos is not installed/);
  assert.match(out.stderr, /npm install @nacrejs\/macos/);
});

test('macOS project with Android or iOS-only keys/files fails clearly', () => {
  const MACOS = { platform: 'macos', name: 'Shop', bundleId: 'com.example.shop' };
  const errOri = generate({ ...MACOS, orientations: ['portrait'] }, { macos: true });
  assertRejected(errOri);
  assert.match(errOri.stderr, /"orientations"/);
  const errAppId = generate({ ...MACOS, applicationId: 'com.example.shop' }, { macos: true });
  assertRejected(errAppId);
  assert.match(errAppId.stderr, /"applicationId"/);
  const errLaunch = generate(MACOS, { macos: true }, { 'launch.png': 'png' });
  assertRejected(errLaunch);
  assert.match(errLaunch.stderr, /launch\.png/);
  const errAndroidIcon = generate(MACOS, { macos: true }, { 'icon-foreground.png': 'png' });
  assertRejected(errAndroidIcon);
  assert.match(errAndroidIcon.stderr, /icon-foreground\.png/);
});

test('a file name in the wrong case does not count as the other platform: Icon.png in an Android project is not reported', () => {
  const out = generate(ANDROID, { ios: false }, { 'Icon.png': 'png' });
  assert.doesNotMatch(out.stderr, /is an iOS file/);
});
