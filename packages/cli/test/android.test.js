// Generating android/ when platform is "android".
//
//   node --test packages/cli/test/
//
// These cases all use source mode: the generated project uses includeBuild to reference the
// repository's android/, replacing nacre:runtime with its :runtime. framework mode (referencing the
// prebuilt runtime in the package) is in android-framework.test.js. Template files are copied as
// is; project-specific files are written in full by the command from the manifest and config. Each
// case creates a minimal project in a temporary directory, installs the repository's
// packages/android, and runs the command once.
'use strict';

const assert = require('node:assert/strict');
const { spawnSync } = require('node:child_process');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { test } = require('node:test');

const CLI = path.resolve(__dirname, '..', 'bin', 'nacre.js');
const ANDROID_PKG = path.resolve(__dirname, '..', '..', 'android');
const RUNTIME_SRC = path.resolve(__dirname, '..', '..', '..', 'android');
const MANIFEST = JSON.parse(fs.readFileSync(path.join(ANDROID_PKG, 'nacre-android.json'), 'utf8'));

const SHOP = { platform: 'android', name: 'Shop', applicationId: 'com.example.shop' };

/**
 * Create a project (or reuse an existing one) and run the command once.
 * @param {object} config the content of nacre.config.json
 * @param {{ dir?: string, args?: string[], files?: Record<string, string> }} [options]
 *   dir: run again on this existing project; args: command arguments (default --runtime=source);
 *   files: extra files in the project
 */
/** The JS entry each new project gets */
const ENTRY = "console.log('entry');\n";

function generate(config, options = {}) {
  let dir = options.dir;
  if (!dir) {
    dir = fs.mkdtempSync(path.join(os.tmpdir(), 'nacre-cli-test-'));
    const at = path.join(dir, 'node_modules', '@nacrejs', 'android');
    fs.mkdirSync(path.dirname(at), { recursive: true });
    fs.symlinkSync(ANDROID_PKG, at, 'dir');
    fs.writeFileSync(path.join(dir, 'package.json'), '{}');
    fs.writeFileSync(path.join(dir, 'main.js'), ENTRY);
  }
  for (const [file, content] of Object.entries(options.files || {})) {
    fs.mkdirSync(path.dirname(path.join(dir, file)), { recursive: true });
    fs.writeFileSync(path.join(dir, file), content);
  }
  fs.writeFileSync(path.join(dir, 'nacre.config.json'), JSON.stringify(config));
  const args = options.args || ['--runtime=source'];
  const out = spawnSync('node', [CLI, 'generate', dir, ...args], { encoding: 'utf8' });
  return {
    dir,
    ok: out.status === 0,
    stdout: out.stdout || '',
    stderr: out.stderr || '',
    exists: (file) => fs.existsSync(path.join(dir, file)),
    read: (file) => fs.readFileSync(path.join(dir, file), 'utf8'),
  };
}

/** Generation succeeded */
function assertGenerated(out) {
  assert.equal(out.ok, true, out.stderr);
}

/** It reported an error and generated nothing */
function assertRejected(out, pattern) {
  assert.equal(out.ok, false, 'expected an error, but generation succeeded');
  assert.match(out.stderr, /^nacre: /);
  if (pattern) assert.match(out.stderr, pattern);
  assert.equal(out.exists('android'), false, 'android/ was generated despite the error');
}

const APP_GRADLE = 'android/app/build.gradle.kts';
const ANDROID_MANIFEST = 'android/app/src/main/AndroidManifest.xml';
const STRINGS = 'android/app/src/main/res/values/strings.xml';
const NETWORK_CONFIG = 'android/app/src/main/res/xml/network_security_config.xml';

// ---- What gets generated ----

test('all generated files exist: from the template and written by the command', () => {
  const out = generate(SHOP);
  assertGenerated(out);
  for (const file of [
    'android/settings.gradle.kts',
    'android/build.gradle.kts',
    'android/gradle.properties',
    'android/gradlew',
    'android/gradlew.bat',
    'android/gradle/wrapper/gradle-wrapper.jar',
    'android/gradle/wrapper/gradle-wrapper.properties',
    APP_GRADLE,
    ANDROID_MANIFEST,
    STRINGS,
    'android/app/src/main/kotlin/nacre/app/MainApplication.kt',
    'android/app/src/main/kotlin/nacre/app/MainActivity.kt',
  ]) {
    assert.equal(out.exists(file), true, 'missing ' + file);
  }
});

test('gradlew is executable', () => {
  const out = generate(SHOP);
  assertGenerated(out);
  const mode = fs.statSync(path.join(out.dir, 'android/gradlew')).mode;
  assert.notEqual(mode & 0o111, 0, 'gradlew is not executable');
});

test('android/ has a .gitignore that ignores the whole directory', () => {
  const out = generate(SHOP);
  assertGenerated(out);
  assert.match(out.read('android/.gitignore'), /^\*$/m);
});

test('template shell: the package is always nacre.app, the activity extends NacreActivity', () => {
  const out = generate(SHOP);
  assertGenerated(out);
  assert.match(out.read('android/app/src/main/kotlin/nacre/app/MainActivity.kt'),
    /package nacre\.app[\s\S]*class MainActivity : NacreActivity\(\)/);
  assert.match(out.read('android/app/src/main/kotlin/nacre/app/MainApplication.kt'),
    /package nacre\.app[\s\S]*class MainApplication : Application\(\)/);
});

test('settings.gradle.kts: project name, app module, repositories from settings only', () => {
  const out = generate(SHOP);
  assertGenerated(out);
  const settings = out.read('android/settings.gradle.kts');
  assert.match(settings, /rootProject\.name = "Shop"/);
  assert.match(settings, /include\(":app"\)/);
  assert.match(settings, /RepositoriesMode\.FAIL_ON_PROJECT_REPOS/);
  assert.match(settings, /google\(\)/);
  assert.match(settings, /mavenCentral\(\)/);
});

test('source mode: includeBuild the android/ in the repository and substitute its :runtime for nacre:runtime', () => {
  const out = generate(SHOP);
  assertGenerated(out);
  const settings = out.read('android/settings.gradle.kts');
  const match = /includeBuild\("([^"]+)"\)/.exec(settings);
  assert.ok(match, 'no includeBuild:\n' + settings);
  assert.equal(path.resolve(out.dir, 'android', match[1]), RUNTIME_SRC);
  assert.match(settings,
    /substitute\(module\("nacre:runtime"\)\)\.using\(project\(":runtime"\)\)/);
});

test('--runtime-path pointing elsewhere: includeBuild points there too', () => {
  // Build a minimal directory shaped like the repository's android/: with settings.gradle.kts and
  // runtime/
  const fake = fs.mkdtempSync(path.join(os.tmpdir(), 'nacre-cli-runtime-'));
  fs.writeFileSync(path.join(fake, 'settings.gradle.kts'), '');
  fs.mkdirSync(path.join(fake, 'runtime'));
  fs.writeFileSync(path.join(fake, 'runtime', 'build.gradle.kts'), '');
  const out = generate(SHOP, { args: ['--runtime=source', '--runtime-path=' + fake] });
  assertGenerated(out);
  const match = /includeBuild\("([^"]+)"\)/.exec(out.read('android/settings.gradle.kts'));
  assert.equal(fs.realpathSync(path.resolve(out.dir, 'android', match[1])), fs.realpathSync(fake));
});

test('--runtime-path is not a runtime source directory: error says what is expected', () => {
  const empty = fs.mkdtempSync(path.join(os.tmpdir(), 'nacre-cli-runtime-'));
  const out = generate(SHOP, { args: ['--runtime=source', '--runtime-path=' + empty] });
  assertRejected(out, /--runtime-path/);
});

test('app/build.gradle.kts: application ID, SDK, ABI, depends on nacre:runtime, version from the manifest', () => {
  const out = generate(SHOP);
  assertGenerated(out);
  const gradle = out.read(APP_GRADLE);
  assert.match(gradle, /id\("com\.android\.application"\)/);
  assert.match(gradle, new RegExp('namespace = "' + MANIFEST.namespace.replace(/\./g, '\\.') + '"'));
  assert.match(gradle, /applicationId = "com\.example\.shop"/);
  assert.match(gradle, new RegExp('compileSdk = ' + MANIFEST.sdk.compile + '\\b'));
  assert.match(gradle, new RegExp('targetSdk = ' + MANIFEST.sdk.target + '\\b'));
  assert.match(gradle, new RegExp('minSdk = ' + MANIFEST.sdk.min + '\\b'));
  assert.match(gradle, new RegExp('ndkVersion = "' + MANIFEST.ndkVersion.replace(/\./g, '\\.') + '"'));
  assert.match(gradle, /abiFilters \+= listOf\("arm64-v8a"\)/);
  assert.match(gradle, new RegExp('implementation\\("' + MANIFEST.runtime + ':' +
    MANIFEST.runtimeVersion.replace(/\./g, '\\.') + '"\\)'));
  assert.match(gradle, new RegExp('JavaVersion\\.VERSION_' + MANIFEST.javaVersion));
});

test('version defaults to versionName "0.1.0", versionCode 1', () => {
  const out = generate(SHOP);
  assertGenerated(out);
  const gradle = out.read(APP_GRADLE);
  assert.match(gradle, /versionName = "0\.1\.0"/);
  assert.match(gradle, /versionCode = 1\b/);
});

test('versionName, versionCode, minSdk set: written as given', () => {
  const out = generate({ ...SHOP, versionName: '2.3.0-beta', versionCode: 42, minSdk: 33 });
  assertGenerated(out);
  const gradle = out.read(APP_GRADLE);
  assert.match(gradle, /versionName = "2\.3\.0-beta"/);
  assert.match(gradle, /versionCode = 42\b/);
  assert.match(gradle, /minSdk = 33\b/);
});

test('quotes and $ in versionName are escaped in the Kotlin string', () => {
  const out = generate({ ...SHOP, versionName: '1.0 "x" $y' });
  assertGenerated(out);
  assert.match(out.read(APP_GRADLE), /versionName = "1\.0 \\"x\\" \\\$y"/);
});

test('$ in the project name is escaped in the Kotlin string', () => {
  const out = generate({ ...SHOP, name: 'Shop$1' });
  assertGenerated(out);
  assert.match(out.read('android/settings.gradle.kts'), /rootProject\.name = "Shop\\\$1"/);
});

test('Release signing is read from Gradle properties, all four keys present', () => {
  const out = generate(SHOP);
  assertGenerated(out);
  const gradle = out.read(APP_GRADLE);
  assert.match(gradle, /nacre\.signing\./);
  for (const key of ['storeFile', 'storePassword', 'keyAlias', 'keyPassword']) {
    assert.match(gradle, new RegExp('"' + key + '"'), 'does not read nacre.signing.' + key);
  }
});

test('Release is shrunk by R8 without obfuscation; Debug is not shrunk', () => {
  const out = generate(SHOP);
  assertGenerated(out);
  const gradle = out.read(APP_GRADLE);
  const release = gradle.match(/release \{[\s\S]*?\n {8}\}/);
  assert.ok(release, 'no release block');
  assert.match(release[0], /isMinifyEnabled = true/);
  assert.match(release[0],
               /proguardFiles\(getDefaultProguardFile\("proguard-android-optimize\.txt"\), "proguard-rules\.pro"\)/);
  assert.doesNotMatch(gradle, /debug \{/, 'Debug keeps the default (not shrunk)');
  // Obfuscation would rename library classes, and a Java exception's simple class name is the
  // name of the Error JS sees
  const rules = out.read('android/app/proguard-rules.pro');
  assert.match(rules, /^-dontobfuscate$/m);
});

test('manifest: Application and the activity carry the attributes nacre-android.json requires', () => {
  const out = generate(SHOP);
  assertGenerated(out);
  const xml = out.read(ANDROID_MANIFEST);
  for (const [name, value] of Object.entries({ ...MANIFEST.application, ...MANIFEST.activity })) {
    assert.ok(xml.includes(name + '="' + value + '"'), 'the manifest has no ' + name + '="' + value + '"');
  }
  assert.match(xml, /android:label="@string\/app_name"/);
  assert.match(xml, /android\.intent\.action\.MAIN/);
  assert.match(xml, /android\.intent\.category\.LAUNCHER/);
});

test('manifest: nothing for options not set (permissions, schemes, orientation, cleartext domains)', () => {
  const out = generate(SHOP);
  assertGenerated(out);
  const xml = out.read(ANDROID_MANIFEST);
  assert.doesNotMatch(xml, /uses-permission/);
  assert.doesNotMatch(xml, /android\.intent\.action\.VIEW/);
  assert.doesNotMatch(xml, /screenOrientation/);
  assert.doesNotMatch(xml, /networkSecurityConfig/);
  assert.equal(out.exists(NETWORK_CONFIG), false);
});

test('app name: name is used without displayName', () => {
  const out = generate(SHOP);
  assertGenerated(out);
  assert.match(out.read(STRINGS), /<string name="app_name">Shop<\/string>/);
});

test('app name: displayName is used when set, escaped as an Android string resource', () => {
  const out = generate({ ...SHOP, displayName: 'Tom\'s "Shop" & <Co>' });
  assertGenerated(out);
  assert.match(out.read(STRINGS),
    /<string name="app_name">Tom\\'s \\"Shop\\" &amp; &lt;Co&gt;<\/string>/);
});

test('app name starting with @ or ?: escaped, not taken as a resource reference', () => {
  const at = generate({ ...SHOP, displayName: '@home' });
  assertGenerated(at);
  assert.match(at.read(STRINGS), /<string name="app_name">\\@home<\/string>/);
  const question = generate({ ...SHOP, displayName: '?shop' });
  assertGenerated(question);
  assert.match(question.read(STRINGS), /<string name="app_name">\\\?shop<\/string>/);
});

test('permissions: one uses-permission per entry, in the order given', () => {
  const out = generate({ ...SHOP, permissions: ['android.permission.CAMERA', 'android.permission.VIBRATE'] });
  assertGenerated(out);
  const xml = out.read(ANDROID_MANIFEST);
  const names = [...xml.matchAll(/<uses-permission android:name="([^"]+)"/g)].map((m) => m[1]);
  assert.deepEqual(names, ['android.permission.CAMERA', 'android.permission.VIBRATE']);
});

test('urlSchemes: the activity gets a VIEW intent-filter with one data line per scheme', () => {
  const out = generate({ ...SHOP, urlSchemes: ['shop', 'shop-dev'] });
  assertGenerated(out);
  const xml = out.read(ANDROID_MANIFEST);
  const filter = /<intent-filter>(?:(?!<\/intent-filter>)[\s\S])*android\.intent\.action\.VIEW[\s\S]*?<\/intent-filter>/.exec(xml);
  assert.ok(filter, 'no VIEW intent-filter:\n' + xml);
  assert.match(filter[0], /android\.intent\.category\.DEFAULT/);
  assert.match(filter[0], /android\.intent\.category\.BROWSABLE/);
  const schemes = [...filter[0].matchAll(/<data android:scheme="([^"]+)"/g)].map((m) => m[1]);
  assert.deepEqual(schemes, ['shop', 'shop-dev']);
});

test('screenOrientation: set on the activity', () => {
  const out = generate({ ...SHOP, screenOrientation: 'sensorPortrait' });
  assertGenerated(out);
  assert.match(out.read(ANDROID_MANIFEST), /android:screenOrientation="sensorPortrait"/);
});

test('cleartextDomains: writes a network security config and Application points to it', () => {
  const out = generate({ ...SHOP, cleartextDomains: ['127.0.0.1', 'localhost'] });
  assertGenerated(out);
  assert.match(out.read(ANDROID_MANIFEST),
    /android:networkSecurityConfig="@xml\/network_security_config"/);
  const config = out.read(NETWORK_CONFIG);
  assert.match(config, /cleartextTrafficPermitted="true"/);
  const domains = [...config.matchAll(/<domain includeSubdomains="false">([^<]+)<\/domain>/g)].map((m) => m[1]);
  assert.deepEqual(domains, ['127.0.0.1', 'localhost']);
});

test('the project assets/ is copied to app/src/main/assets/app/', () => {
  const out = generate(SHOP, { files: { 'assets/images/a.png': 'png', 'assets/data.txt': 'hi' } });
  assertGenerated(out);
  assert.equal(out.read('android/app/src/main/assets/app/images/a.png'), 'png');
  assert.equal(out.read('android/app/src/main/assets/app/data.txt'), 'hi');
});

test('app/src/main/assets/ is created even without assets/, with the JS entry copied into it', () => {
  const out = generate(SHOP);
  assertGenerated(out);
  assert.equal(out.read('android/app/src/main/assets/main.js'), ENTRY);
  assert.equal(out.exists('android/app/src/main/assets/app'), false);
});

test('generating again: build outputs are kept, main.js is copied from the entry again, removed assets and settings go away', () => {
  const first = generate({ ...SHOP, cleartextDomains: ['localhost'] },
    { files: { 'assets/old.txt': 'old' } });
  assertGenerated(first);
  fs.writeFileSync(path.join(first.dir, 'android/app/src/main/assets/main.js'), 'console.log(1)');
  const keep = {
    'android/app/build/marker': 'x',
    'android/.gradle/marker': 'x',
    'android/build/marker': 'x',
  };
  for (const [file, content] of Object.entries(keep)) {
    fs.mkdirSync(path.dirname(path.join(first.dir, file)), { recursive: true });
    fs.writeFileSync(path.join(first.dir, file), content);
  }
  fs.rmSync(path.join(first.dir, 'assets/old.txt'));
  const second = generate(SHOP, { dir: first.dir, files: { 'assets/new.txt': 'new' } });
  assertGenerated(second);
  for (const file of Object.keys(keep)) assert.equal(second.exists(file), true, file + ' was deleted');
  assert.equal(second.read('android/app/src/main/assets/main.js'), ENTRY);
  assert.equal(second.exists('android/app/src/main/assets/app/old.txt'), false);
  assert.equal(second.read('android/app/src/main/assets/app/new.txt'), 'new');
  assert.equal(second.exists(NETWORK_CONFIG), false);
  assert.doesNotMatch(second.read(ANDROID_MANIFEST), /networkSecurityConfig/);
});

test('output: where it was generated, where the JS entry went and what to run next', () => {
  const out = generate(SHOP);
  assertGenerated(out);
  assert.match(out.stdout, /runtime: source/);
  assert.match(out.stdout, /android\/app\/src\/main\/assets\/main\.js/);
  assert.match(out.stdout, /gradlew/);
});

// ---- Mistakes: report an error and generate nothing ----

const REJECTED = [
  ['name missing', { name: undefined }, /"name"/],
  ['name is not a string', { name: 5 }, /"name"/],
  ['name is an empty string', { name: '' }, /"name"/],
  ['name has characters Gradle does not accept', { name: 'Shop/Dev' }, /"name"/],
  ['applicationId missing', { applicationId: undefined }, /"applicationId"/],
  ['applicationId is not a string', { applicationId: 1 }, /applicationId/],
  ['applicationId has only one segment', { applicationId: 'shop' }, /applicationId/],
  ['applicationId has a segment starting with a digit', { applicationId: 'com.1shop' }, /applicationId/],
  ['applicationId contains -', { applicationId: 'com.my-shop' }, /applicationId/],
  ['displayName is not a string', { displayName: 5 }, /displayName/],
  ['versionName is not a string', { versionName: 1 }, /versionName/],
  ['versionName is an empty string', { versionName: '' }, /versionName/],
  ['versionCode is 0', { versionCode: 0 }, /versionCode/],
  ['versionCode is negative', { versionCode: -1 }, /versionCode/],
  ['versionCode is fractional', { versionCode: 1.5 }, /versionCode/],
  ['versionCode given as a string', { versionCode: '1' }, /versionCode/],
  ['versionCode over the limit', { versionCode: 2100000001 }, /versionCode/],
  ['minSdk below what the runtime supports', { minSdk: 29 }, /minSdk/],
  ['minSdk is fractional', { minSdk: 30.5 }, /minSdk/],
  ['minSdk given as a string', { minSdk: '31' }, /minSdk/],
  ['minSdk above compileSdk', { minSdk: 99 }, /minSdk/],
  ['urlSchemes is not an array', { urlSchemes: 'shop' }, /urlSchemes/],
  ['urlSchemes contains a non-string', { urlSchemes: [1] }, /urlSchemes/],
  ['urlSchemes includes ://', { urlSchemes: ['shop://'] }, /urlSchemes/],
  ['urlSchemes contains a space', { urlSchemes: ['my shop'] }, /urlSchemes/],
  ['urlSchemes has uppercase', { urlSchemes: ['Shop'] }, /lowercase/],
  ['urlSchemes is https', { urlSchemes: ['https'] }, /urlSchemes/],
  ['urlSchemes has a duplicate', { urlSchemes: ['shop', 'shop'] }, /twice/],
  ['screenOrientation is not a string', { screenOrientation: ['portrait'] }, /screenOrientation/],
  ['screenOrientation uses an iOS name', { screenOrientation: 'landscapeLeft' }, /sensorLandscape/],
  ['permissions is not an array', { permissions: 'android.permission.CAMERA' }, /permissions/],
  ['permissions contains a non-string', { permissions: [1] }, /permissions/],
  ['permissions uses a short name', { permissions: ['CAMERA'] }, /android\.permission\.CAMERA/],
  ['permissions has a duplicate', { permissions: ['android.permission.CAMERA', 'android.permission.CAMERA'] }, /twice/],
  ['cleartextDomains is not an array', { cleartextDomains: 'localhost' }, /cleartextDomains/],
  ['cleartextDomains includes a scheme', { cleartextDomains: ['http://localhost'] }, /cleartextDomains/],
  ['cleartextDomains includes a port', { cleartextDomains: ['127.0.0.1:47831'] }, /cleartextDomains/],
  ['cleartextDomains contains an empty string', { cleartextDomains: [''] }, /cleartextDomains/],
];

for (const [what, patch, pattern] of REJECTED) {
  test(what + ': error, nothing is generated', () => {
    assertRejected(generate({ ...SHOP, ...patch }), pattern);
  });
}

test('an invalid screenOrientation: the error lists every Android orientation name', () => {
  const out = generate({ ...SHOP, screenOrientation: 'up' });
  assertRejected(out);
  for (const name of ['unspecified', 'portrait', 'landscape', 'sensorPortrait', 'fullSensor', 'locked']) {
    assert.ok(out.stderr.includes(name), 'not listed: ' + name);
  }
});

test('gradlePlugins adds root apply-false and app plugin declarations', () => {
  const out = generate({
    ...SHOP,
    gradlePlugins: [
      { id: 'com.google.gms.google-services', version: '4.4.2' },
    ],
  });
  assertGenerated(out);
  const rootGradle = out.read('android/build.gradle.kts');
  const appGradle = out.read(APP_GRADLE);
  assert.match(rootGradle, /id\("com\.google\.gms\.google-services"\)\s+version\s+"4\.4\.2"\s+apply false/);
  assert.match(appGradle, /id\("com\.google\.gms\.google-services"\)/);
});

test('appFiles copies project config files into android/app/', () => {
  const out = generate(
    {
      ...SHOP,
      appFiles: { 'google-services.json': 'google-services.json' },
    },
    {
      files: { 'google-services.json': '{"project_info":{"project_id":"demo"}}\n' },
    },
  );
  assertGenerated(out);
  assert.equal(out.exists('android/app/google-services.json'), true);
  assert.match(out.read('android/app/google-services.json'), /"project_id":"demo"/);
});

for (const [what, patch, pattern] of [
  ['gradlePlugins is not an array', { gradlePlugins: 'com.google.gms.google-services' }, /gradlePlugins/],
  ['gradlePlugins has invalid plugin id', { gradlePlugins: [{ id: 'bad plugin', version: '1.0.0' }] }, /gradlePlugins/],
  ['gradlePlugins has duplicate id', { gradlePlugins: [{ id: 'a.b', version: '1.0' }, { id: 'a.b', version: '2.0' }] }, /gradlePlugins/],
  ['appFiles targets outside android/app', { appFiles: { '../escape': 'google-services.json' } }, /appFiles/],
  ['appFiles source does not exist', { appFiles: { 'google-services.json': 'missing.json' } }, /appFiles/],
]) {
  test(what + ': error, nothing is generated', () => {
    assertRejected(generate({ ...SHOP, ...patch }), pattern);
  });
}
