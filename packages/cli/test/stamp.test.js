// The stamp, ios/.nacre-stamp.json or android/.nacre-stamp.json: what the generated directory was
// generated from.
//
//   node --test packages/cli/test/
//
// nacre generate writes it last. nacre run compares it with the project: when the project still
// matches, only the JS entry is copied again; otherwise the directory is generated again. What
// counts: the platform, the @nacrejs/cli version, the runtime mode, nacre.config.json, the
// platform package and the capability (native module) packages as installed in node_modules
// (version and manifest), the icon and launch screen files, and assets/. The JS entry does not
// count: it changes on every edit, and copying it is all it needs.
'use strict';

const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { test } = require('node:test');
const {
  CLI_VERSION, REPO, makeProject, fakeIosPackage, fakeMacosPackage, fakeAndroidPackage, fakeCapability, stubs, nacre, write, pngHeader,
} = require('./support');

const MAC = { platform: 'darwin', arch: 'arm64' };
const SIMULATOR = { simulators: [{ udid: 'SIM-1', name: 'iPhone 17', runtime: 'iOS-26-0' }], booted: ['SIM-1'] };
const PHONE = { devices: [{ serial: 'PHONE-1', abis: ['arm64-v8a', 'armeabi-v7a'], sdk: 34 }] };

/** An iOS project and its stubs; run() runs nacre run once and returns the output */
function iosProject(options = {}) {
  const pkg = options.pkg || fakeIosPackage();
  const dir = makeProject({ platform: 'ios', pkg, ...options });
  const stub = stubs(SIMULATOR);
  const run = () => nacre(['run', dir], { env: stub.env, host: MAC });
  const regenerations = () => stub.calls('xcodegen').filter((args) => args.startsWith('generate')).length;
  return { dir, pkg, stub, run, regenerations };
}

function macosProject(options = {}) {
  const pkg = options.pkg || fakeMacosPackage();
  const dir = makeProject({ platform: 'macos', pkg, ...options });
  const stub = stubs({});
  const run = () => nacre(['run', dir], { env: stub.env, host: MAC });
  const regenerations = () => stub.calls('xcodegen').filter((args) => args.startsWith('generate')).length;
  return { dir, pkg, stub, run, regenerations };
}

function androidProject(options = {}) {
  const pkg = options.pkg || fakeAndroidPackage();
  const dir = makeProject({ platform: 'android', pkg, ...options });
  const stub = stubs(PHONE, { tools: [], sdk: true });
  const run = () => nacre(['run', dir], { env: stub.env });
  // Generating lays res/ down fresh, so a file left in it is gone after a regeneration
  const marker = path.join(dir, 'android', 'app', 'src', 'main', 'res', 'marker.txt');
  const mark = () => write(marker, 'left by the test');
  const regenerated = () => !fs.existsSync(marker);
  return { dir, pkg, stub, run, mark, regenerated };
}

const stampOf = (dir, platform) => JSON.parse(fs.readFileSync(path.join(dir, platform, '.nacre-stamp.json'), 'utf8'));

// ---- What generate writes ----

test('generate writes the stamp: platform, CLI version, runtime mode, config and packages', () => {
  const dir = makeProject({ platform: 'ios' });
  const out = nacre(['generate', dir, '--no-xcodegen']);
  assert.equal(out.status, 0, out.stderr);
  const stamp = stampOf(dir, 'ios');
  assert.equal(stamp.platform, 'ios');
  assert.equal(stamp.cli, CLI_VERSION);
  assert.deepEqual(stamp.runtime, { mode: 'framework' });
  assert.match(stamp.config, /^[0-9a-f]{64}$/);
  assert.equal(stamp.packages['@nacrejs/ios'].version, '1.0.0');
  assert.match(stamp.packages['@nacrejs/ios'].manifest, /^[0-9a-f]{64}$/);
});

test('generate in source mode records the runtime source directory', () => {
  const dir = makeProject({ platform: 'android' });
  const out = nacre(['generate', dir, '--runtime=source']);
  assert.equal(out.status, 0, out.stderr);
  assert.deepEqual(stampOf(dir, 'android').runtime, { mode: 'source', path: path.join(REPO, 'android') });
});

test('generate fails while writing (xcodegen fails): no stamp is left, so the next run generates again', () => {
  const { dir, stub } = iosProject();
  const ok = nacre(['generate', dir], { env: stub.env, host: MAC });
  assert.equal(ok.status, 0, ok.stderr);
  const state = stub.state();
  fs.writeFileSync(path.join(stub.dir, 'state.json'), JSON.stringify({ ...state, xcodegenStatus: 1 }));
  const failed = nacre(['generate', dir], { env: stub.env, host: MAC });
  assert.equal(failed.status, 1);
  assert.equal(fs.existsSync(path.join(dir, 'ios', '.nacre-stamp.json')), false);
});

// ---- iOS: when run generates again ----

test('iOS: the first run generates ios/; the second only copies the JS', () => {
  const p = iosProject();
  const first = p.run();
  assert.equal(first.status, 0, first.stderr);
  assert.equal(p.regenerations(), 1);
  assert.match(first.stdout, /Generating ios\//);
  const second = p.run();
  assert.equal(second.status, 0, second.stderr);
  assert.equal(p.regenerations(), 1);
  assert.match(second.stdout, /ios\/ is up to date/);
});

test('iOS: only the JS entry changed: not generated again, the new JS is copied', () => {
  const p = iosProject();
  assert.equal(p.run().status, 0);
  fs.writeFileSync(path.join(p.dir, 'main.js'), "console.log('edited');\n");
  const out = p.run();
  assert.equal(out.status, 0, out.stderr);
  assert.equal(p.regenerations(), 1);
  assert.equal(fs.readFileSync(path.join(p.dir, 'ios', 'JS', 'main.js'), 'utf8'), "console.log('edited');\n");
});

test('iOS: the JS entry is not rewritten when it has not changed (so the build stays incremental)', () => {
  const p = iosProject();
  assert.equal(p.run().status, 0);
  const copy = path.join(p.dir, 'ios', 'JS', 'main.js');
  const before = fs.statSync(copy).mtimeMs;
  fs.utimesSync(copy, new Date(Date.now() - 60000), new Date(Date.now() - 60000));
  const old = fs.statSync(copy).mtimeMs;
  assert.notEqual(old, before);
  assert.equal(p.run().status, 0);
  assert.equal(fs.statSync(copy).mtimeMs, old);
});

test('iOS: nacre.config.json changed: generated again, the reason is printed', () => {
  const p = iosProject();
  assert.equal(p.run().status, 0);
  const config = JSON.parse(fs.readFileSync(path.join(p.dir, 'nacre.config.json'), 'utf8'));
  fs.writeFileSync(path.join(p.dir, 'nacre.config.json'), JSON.stringify({ ...config, displayName: 'Flowers' }));
  const out = p.run();
  assert.equal(out.status, 0, out.stderr);
  assert.equal(p.regenerations(), 2);
  assert.match(out.stdout, /Generating ios\/.*nacre\.config\.json changed/);
});

test('iOS: a file in assets/ added, changed or removed: generated again each time', () => {
  const p = iosProject();
  assert.equal(p.run().status, 0);
  write(path.join(p.dir, 'assets', 'logo.svg'), '<svg/>');
  assert.equal(p.run().status, 0);
  assert.equal(p.regenerations(), 2);
  write(path.join(p.dir, 'assets', 'logo.svg'), '<svg></svg>');
  const changed = p.run();
  assert.equal(p.regenerations(), 3);
  assert.match(changed.stdout, /assets\//);
  fs.rmSync(path.join(p.dir, 'assets', 'logo.svg'));
  assert.equal(p.run().status, 0);
  assert.equal(p.regenerations(), 4);
});

test('iOS: the icon added or replaced: generated again', () => {
  const p = iosProject();
  assert.equal(p.run().status, 0);
  write(path.join(p.dir, 'icon.png'), pngHeader(1024, 1024));
  const out = p.run();
  assert.equal(out.status, 0, out.stderr);
  assert.equal(p.regenerations(), 2);
  assert.match(out.stdout, /icon\.png/);
});

test('iOS: the installed @nacrejs/ios updated (version or manifest): generated again', () => {
  const p = iosProject();
  assert.equal(p.run().status, 0);
  fs.writeFileSync(path.join(p.pkg, 'package.json'), JSON.stringify({ name: '@nacrejs/ios', version: '1.0.1' }));
  const out = p.run();
  assert.equal(out.status, 0, out.stderr);
  assert.equal(p.regenerations(), 2);
  assert.match(out.stdout, /@nacrejs\/ios/);
  const manifest = JSON.parse(fs.readFileSync(path.join(p.pkg, 'nacre-ios.json'), 'utf8'));
  fs.writeFileSync(path.join(p.pkg, 'nacre-ios.json'), JSON.stringify({ ...manifest, '//note': 'changed' }));
  assert.equal(p.run().status, 0);
  assert.equal(p.regenerations(), 3);
});

test('iOS: what package.json says is not what counts, what is installed is', () => {
  const p = iosProject();
  assert.equal(p.run().status, 0);
  const pkgPath = path.join(p.dir, 'package.json');
  const pkg = JSON.parse(fs.readFileSync(pkgPath, 'utf8'));
  fs.writeFileSync(pkgPath, JSON.stringify({ ...pkg, devDependencies: { '@nacrejs/ios': '^9.9.9' } }));
  assert.equal(p.run().status, 0);
  assert.equal(p.regenerations(), 1);
});

test('iOS: a capability package added, updated or removed: generated again each time', () => {
  const p = iosProject();
  assert.equal(p.run().status, 0);
  const cap = fakeCapability(p.dir, '@acme/fake');
  assert.equal(p.run().status, 0);
  assert.equal(p.regenerations(), 2);
  fs.writeFileSync(path.join(cap, 'package.json'), JSON.stringify({ name: '@acme/fake', version: '1.1.0' }));
  const updated = p.run();
  assert.equal(p.regenerations(), 3);
  assert.match(updated.stdout, /@acme\/fake/);
  const pkgPath = path.join(p.dir, 'package.json');
  const pkg = JSON.parse(fs.readFileSync(pkgPath, 'utf8'));
  delete pkg.dependencies['@acme/fake'];
  fs.writeFileSync(pkgPath, JSON.stringify(pkg));
  assert.equal(p.run().status, 0);
  assert.equal(p.regenerations(), 4);
});

test('iOS: rebuilding @nacrejs/ios xcframework with same version regenerates ios/', () => {
  const p = iosProject();
  assert.equal(p.run().status, 0);
  assert.equal(p.regenerations(), 1);
  write(path.join(p.pkg, 'Nacre.xcframework', 'Info.plist'), '<plist version="2"/>\n');
  const rebuilt = p.run();
  assert.equal(rebuilt.status, 0, rebuilt.stderr);
  assert.equal(p.regenerations(), 2);
  assert.match(rebuilt.stdout, /@nacrejs\/ios/);
});

test('iOS: rebuilding local capability xcframework and vendoredFrameworks with same version copies updated binaries', () => {
  const p = iosProject();
  const cap = fakeCapability(p.dir, '@acme/fake');
  write(path.join(cap, 'vendor', 'RiskSDK.xcframework', 'Info.plist'), '<plist build="1"/>\n');
  const capManifest = JSON.parse(fs.readFileSync(path.join(cap, 'nacre-ios.json'), 'utf8'));
  fs.writeFileSync(path.join(cap, 'nacre-ios.json'),
                   JSON.stringify({ ...capManifest, vendoredFrameworks: ['vendor/RiskSDK.xcframework'] }));

  assert.equal(p.run().status, 0);
  assert.equal(p.regenerations(), 1);

  // Rebuild main xcframework in place without changing version or manifest
  write(path.join(cap, 'NacreFake.xcframework', 'ios-arm64', 'NacreFake.framework', 'NacreFake'), 'binary-v2');
  const out1 = p.run();
  assert.equal(out1.status, 0, out1.stderr);
  assert.equal(p.regenerations(), 2);
  assert.match(out1.stdout, /@acme\/fake/);
  assert.equal(fs.readFileSync(path.join(p.dir, 'ios', 'NacreFake.xcframework', 'ios-arm64', 'NacreFake.framework', 'NacreFake'), 'utf8'),
               'binary-v2');

  // Rebuild vendored xcframework in place without changing version or manifest
  write(path.join(cap, 'vendor', 'RiskSDK.xcframework', 'Info.plist'), '<plist build="2-updated"/>\n');
  const out2 = p.run();
  assert.equal(out2.status, 0, out2.stderr);
  assert.equal(p.regenerations(), 3);
  assert.equal(fs.readFileSync(path.join(p.dir, 'ios', 'RiskSDK.xcframework', 'Info.plist'), 'utf8'),
               '<plist build="2-updated"/>\n');
});

test('iOS: ios/ deleted, or the stamp deleted: generated again', () => {
  const p = iosProject();
  assert.equal(p.run().status, 0);
  fs.rmSync(path.join(p.dir, 'ios', '.nacre-stamp.json'));
  assert.equal(p.run().status, 0);
  assert.equal(p.regenerations(), 2);
  fs.rmSync(path.join(p.dir, 'ios'), { recursive: true });
  assert.equal(p.run().status, 0);
  assert.equal(p.regenerations(), 3);
});

test('iOS: the Xcode project missing (generated with --no-xcodegen): run generates again', () => {
  const p = iosProject();
  const generated = nacre(['generate', p.dir, '--no-xcodegen'], { env: p.stub.env, host: MAC });
  assert.equal(generated.status, 0, generated.stderr);
  assert.equal(p.regenerations(), 0);
  assert.equal(p.run().status, 0);
  assert.equal(p.regenerations(), 1);
});

test('iOS: the stamp was written by another @nacrejs/cli version: generated again', () => {
  const p = iosProject();
  assert.equal(p.run().status, 0);
  const stampPath = path.join(p.dir, 'ios', '.nacre-stamp.json');
  fs.writeFileSync(stampPath, JSON.stringify({ ...stampOf(p.dir, 'ios'), cli: '0.0.1' }));
  const out = p.run();
  assert.equal(p.regenerations(), 2);
  assert.match(out.stdout, /@nacrejs\/cli/);
});

test('iOS: a stamp that is not valid JSON: generated again, no crash', () => {
  const p = iosProject();
  assert.equal(p.run().status, 0);
  fs.writeFileSync(path.join(p.dir, 'ios', '.nacre-stamp.json'), '{');
  assert.equal(p.run().status, 0);
  assert.equal(p.regenerations(), 2);
});

test('iOS: run generates again in the runtime mode generate used last time', () => {
  const p = iosProject();
  const source = nacre(['generate', p.dir, '--runtime=source'], { env: p.stub.env, host: MAC });
  assert.equal(source.status, 0, source.stderr);
  write(path.join(p.dir, 'assets', 'a.txt'), 'a');
  assert.equal(p.run().status, 0);
  assert.equal(stampOf(p.dir, 'ios').runtime.mode, 'source');
  assert.match(fs.readFileSync(path.join(p.dir, 'ios', 'project.yml'), 'utf8'), /projectReferences:/);
});

test('iOS: source mode ignores @nacrejs/ios and target-bearing capability xcframeworks, but tracks vendoredFrameworks', () => {
  const p = iosProject();
  const cap = fakeCapability(p.dir, '@acme/fake', { target: 'NacreFake' });
  write(path.join(cap, 'vendor', 'RiskSDK.xcframework', 'Info.plist'), '<plist build="1"/>\n');
  const capManifest = JSON.parse(fs.readFileSync(path.join(cap, 'nacre-ios.json'), 'utf8'));
  fs.writeFileSync(path.join(cap, 'nacre-ios.json'),
                   JSON.stringify({ ...capManifest, target: 'NacreFake', vendoredFrameworks: ['vendor/RiskSDK.xcframework'] }));

  const generated = nacre(['generate', p.dir, '--runtime=source'], { env: p.stub.env, host: MAC });
  assert.equal(generated.status, 0, generated.stderr);
  assert.equal(p.regenerations(), 1);

  // Rebuilding Nacre.xcframework or a target-bearing capability xcframework does not trigger regeneration in source mode
  write(path.join(p.pkg, 'Nacre.xcframework', 'Info.plist'), '<plist version="2"/>\n');
  write(path.join(cap, 'NacreFake.xcframework', 'Info.plist'), '<plist build="2"/>\n');
  const noRegen = p.run();
  assert.equal(noRegen.status, 0, noRegen.stderr);
  assert.equal(p.regenerations(), 1);
  assert.match(noRegen.stdout, /ios\/ is up to date/);

  // Rebuilding a vendored framework DOES still trigger regeneration in source mode
  write(path.join(cap, 'vendor', 'RiskSDK.xcframework', 'Info.plist'), '<plist build="2"/>\n');
  const regen = p.run();
  assert.equal(regen.status, 0, regen.stderr);
  assert.equal(p.regenerations(), 2);
});

test('iOS: iosArtifactStates skips degenerate "." / outside paths and tracks valid "..name" paths', () => {
  const { iosArtifactStates } = require('../lib/common.js');
  const pkgDir = fs.mkdtempSync(path.join(require('node:os').tmpdir(), 'nacre-art-'));
  write(path.join(pkgDir, 'pkg-file.txt'), 'outside-sentinel');
  write(path.join(pkgDir, '..weird.xcframework', 'Info.plist'), '<plist/>');
  const states = iosArtifactStates(pkgDir, {
    xcframework: '.',
    vendoredFrameworks: ['../escape.xcframework', '..weird.xcframework'],
  });
  assert.equal(states['pkg-file.txt'], undefined);
  assert.equal(states['../escape.xcframework'], undefined);
  assert.ok(states['..weird.xcframework/Info.plist']);
});

// ---- Android: the same rules ----

test('Android: only the JS entry changed: not generated again, the new JS is copied', () => {
  const p = androidProject();
  assert.equal(p.run().status, 0);
  p.mark();
  fs.writeFileSync(path.join(p.dir, 'main.js'), "console.log('edited');\n");
  const out = p.run();
  assert.equal(out.status, 0, out.stderr);
  assert.equal(p.regenerated(), false);
  assert.match(out.stdout, /android\/ is up to date/);
  assert.equal(fs.readFileSync(path.join(p.dir, 'android', 'app', 'src', 'main', 'assets', 'main.js'), 'utf8'),
               "console.log('edited');\n");
});

test('Android: nacre.config.json changed: generated again', () => {
  const p = androidProject();
  assert.equal(p.run().status, 0);
  p.mark();
  const config = JSON.parse(fs.readFileSync(path.join(p.dir, 'nacre.config.json'), 'utf8'));
  fs.writeFileSync(path.join(p.dir, 'nacre.config.json'), JSON.stringify({ ...config, versionName: '1.0.1' }));
  const out = p.run();
  assert.equal(out.status, 0, out.stderr);
  assert.equal(p.regenerated(), true);
  assert.match(out.stdout, /Generating android\/.*nacre\.config\.json changed/);
});

test('Android: icon-foreground.png or assets/ changed: generated again', () => {
  const p = androidProject();
  assert.equal(p.run().status, 0);
  p.mark();
  write(path.join(p.dir, 'icon-foreground.png'), pngHeader(432, 432));
  assert.equal(p.run().status, 0);
  assert.equal(p.regenerated(), true);
  p.mark();
  write(path.join(p.dir, 'assets', 'page.html'), '<p>hi</p>');
  assert.equal(p.run().status, 0);
  assert.equal(p.regenerated(), true);
});

test('Android: the installed @nacrejs/android or a native module package updated: generated again', () => {
  const p = androidProject();
  assert.equal(p.run().status, 0);
  assert.equal('artifacts' in stampOf(p.dir, 'android').packages['@nacrejs/android'], false);
  p.mark();
  fs.writeFileSync(path.join(p.pkg, 'package.json'), JSON.stringify({ name: '@nacrejs/android', version: '2.0.0' }));
  assert.equal(p.run().status, 0);
  assert.equal(p.regenerated(), true);
  const runtimeVersion = JSON.parse(fs.readFileSync(path.join(p.pkg, 'nacre-android.json'), 'utf8')).runtimeVersion;
  fakeCapability(p.dir, '@acme/risk', { platform: 'android', runtimeVersion });
  p.mark();
  const out = p.run();
  assert.equal(out.status, 0, out.stderr);
  assert.equal(p.regenerated(), true);
  assert.match(out.stdout, /@acme\/risk/);
});

// ---- macOS: the same rules ----

test('macOS: the first run generates macos/; the second only copies the JS', () => {
  const p = macosProject();
  const first = p.run();
  assert.equal(first.status, 0, first.stderr);
  assert.equal(p.regenerations(), 1);
  assert.match(first.stdout, /Generating macos\//);
  const second = p.run();
  assert.equal(second.status, 0, second.stderr);
  assert.equal(p.regenerations(), 1);
  assert.match(second.stdout, /macos\/ is up to date/);
});

test('macOS: rebuilding @nacrejs/macos xcframework in place regenerates macos/', () => {
  const p = macosProject();
  assert.equal(p.run().status, 0);
  assert.equal(p.regenerations(), 1);
  write(path.join(p.pkg, 'Nacre.xcframework', 'Info.plist'), '<plist version="2"/>\n');
  const rebuilt = p.run();
  assert.equal(rebuilt.status, 0, rebuilt.stderr);
  assert.equal(p.regenerations(), 2);
  assert.match(rebuilt.stdout, /@nacrejs\/macos/);
});
