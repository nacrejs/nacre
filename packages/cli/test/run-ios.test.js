// nacre run on an iOS project: build for one simulator and run the app there, with its output in
// the terminal.
//
//   node --test packages/cli/test/
//
// The tools (xcrun simctl, xcodebuild, xcodegen, open) are stubs that record how they were called;
// the machine is faked as an Apple Silicon Mac. What is checked: which simulator is picked, that
// the build names that one simulator (never generic/platform=iOS Simulator, which would build for
// every architecture), and the order of boot, install, terminate and launch.
'use strict';

const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { test } = require('node:test');
const { makeProject, stubs, nacre, tmp } = require('./support');

const MAC = { platform: 'darwin', arch: 'arm64' };

const IPHONE_26 = { udid: 'A26', name: 'iPhone 17', runtime: 'iOS-26-0' };
const IPHONE_27 = { udid: 'A27', name: 'iPhone 17 Pro', runtime: 'iOS-27-2' };
const IPHONE_18 = { udid: 'A18', name: 'iPhone 16', runtime: 'iOS-18-6' };
const IPHONE_17 = { udid: 'A17', name: 'iPhone 15', runtime: 'iOS-17-5' };
const IPAD_26 = { udid: 'P26', name: 'iPad Pro 13-inch (M5)', runtime: 'iOS-26-0' };

function run(state, { args = [], host = MAC, config } = {}) {
  const dir = makeProject({ platform: 'ios', config });
  const stub = stubs(state);
  const out = nacre(['run', dir, ...args], { env: stub.env, host });
  return { ...out, dir, stub };
}

/** The -destination the build used */
function destination(stub) {
  const build = stub.log().find((call) => call.tool === 'xcodebuild' && call.args[0] !== '-version');
  assert.ok(build, 'xcodebuild did not build');
  return build.args[build.args.indexOf('-destination') + 1];
}

// ---- The machine ----

test('not a Mac: error before doing anything', () => {
  const out = run({ simulators: [IPHONE_26] }, { host: { platform: 'linux', arch: 'x64' } });
  assert.equal(out.status, 1);
  assert.equal(out.stderr.trim(), 'nacre: iOS simulator requires macOS');
  assert.deepEqual(out.stub.log(), []);
  assert.equal(fs.existsSync(path.join(out.dir, 'ios')), false);
});

test('an Intel Mac: error before doing anything', () => {
  const out = run({ simulators: [IPHONE_26], arm64: false }, { host: { platform: 'darwin', arch: 'x64' } });
  assert.equal(out.status, 1);
  assert.equal(out.stderr.trim(), 'nacre: Nacre iOS simulator builds require an Apple Silicon Mac (arm64)');
  assert.equal(fs.existsSync(path.join(out.dir, 'ios')), false);
});

test('Node running as x64 on an Apple Silicon Mac (Rosetta): still allowed', () => {
  const out = run({ simulators: [IPHONE_26] }, { host: { platform: 'darwin', arch: 'x64' } });
  assert.equal(out.status, 0, out.stderr);
});

// ---- Which simulator ----

test('a booted iOS 18+ iPhone is used, and not booted again', () => {
  const out = run({ simulators: [IPHONE_26, IPHONE_27], booted: ['A27'] });
  assert.equal(out.status, 0, out.stderr);
  assert.equal(destination(out.stub), 'platform=iOS Simulator,id=A27');
  assert.deepEqual(out.stub.calls('xcrun').filter((c) => c.startsWith('simctl boot ')), []);
});

/** A fake Xcode with the simulator window app at one of its two places; returns its developer directory */
function fakeXcode(app) {
  const dev = path.join(tmp('nacre-cli-xcode-'), 'Xcode.app', 'Contents', 'Developer');
  const at = app === 'Simulator.app' ? path.join(dev, 'Applications', 'Simulator.app')
                                     : path.join(dev, '..', 'Applications', 'DeviceHub.app');
  fs.mkdirSync(at, { recursive: true });
  return { dev, app: path.resolve(at) };
}

test('none booted: the first iOS 18+ iPhone is booted, and the Simulator window opened', () => {
  const xcode = fakeXcode('Simulator.app');
  const ipad18 = { udid: 'P18', name: 'iPad Pro 13-inch (M5)', runtime: 'iOS-18-6' };
  const out = run({ simulators: [IPHONE_17, ipad18, IPHONE_18, IPHONE_26, IPHONE_27], developerDir: xcode.dev });
  assert.equal(out.status, 0, out.stderr);
  assert.equal(destination(out.stub), 'platform=iOS Simulator,id=A18');
  const xcrun = out.stub.calls('xcrun');
  assert.ok(xcrun.includes('simctl boot A18'), xcrun.join('\n'));
  assert.ok(xcrun.includes('simctl bootstatus A18 -b'), xcrun.join('\n'));
  assert.deepEqual(out.stub.calls('open'), ['-a ' + xcode.app]);
});

test('Xcode with DeviceHub instead of Simulator.app: that window is opened', () => {
  const xcode = fakeXcode('DeviceHub.app');
  const out = run({ simulators: [IPHONE_26], developerDir: xcode.dev });
  assert.equal(out.status, 0, out.stderr);
  assert.deepEqual(out.stub.calls('open'), ['-a ' + xcode.app]);
});

test('neither window app found: nothing is opened, the app still runs', () => {
  const dev = path.join(tmp('nacre-cli-xcode-'), 'Xcode.app', 'Contents', 'Developer');
  fs.mkdirSync(dev, { recursive: true });
  const out = run({ simulators: [IPHONE_26], developerDir: dev });
  assert.equal(out.status, 0, out.stderr);
  assert.deepEqual(out.stub.calls('open'), []);
  assert.ok(out.stub.calls('xcrun').includes('simctl launch --console-pty A26 com.example.shop'));
});

test('iPhones on iOS older than 18 and iPads are never picked', () => {
  const out = run({ simulators: [IPHONE_17, IPAD_26], booted: ['A17', 'P26'] });
  assert.equal(out.status, 1);
  assert.match(out.stderr, /^nacre: no iPhone simulator with iOS 18 or later/);
  assert.match(out.stderr, /Xcode/);
});

test('no simulators at all: error says how to get one', () => {
  const out = run({ simulators: [], emptyRuntimes: ['iOS-18-6'] });
  assert.equal(out.status, 1);
  assert.match(out.stderr, /^nacre: no iPhone simulator with iOS 18 or later/);
  assert.match(out.stderr, /Settings/);
});

test('deploymentTarget in nacre.config.json raises the lowest iOS version picked', () => {
  const out = run({ simulators: [IPHONE_26, IPHONE_27], booted: ['A26'] }, { config: { deploymentTarget: '27.0' } });
  assert.equal(out.status, 0, out.stderr);
  assert.equal(destination(out.stub), 'platform=iOS Simulator,id=A27');
});

test('missing-simulator help uses deploymentTarget version rather than hardcoding iOS 18', () => {
  const out = run({ simulators: [IPHONE_26] }, { config: { deploymentTarget: '27.0' } });
  assert.equal(out.status, 1);
  assert.match(out.stderr, /install the iOS 27 simulator/);
  assert.doesNotMatch(out.stderr, /iOS 18/);
});

test('invalid non-string deploymentTarget in nacre.config.json fails with CLI error', () => {
  const out = run({ simulators: [IPHONE_26] }, { config: { deploymentTarget: 26 } });
  assert.equal(out.status, 1);
  assert.match(out.stderr, /^nacre: .*deploymentTarget/);
});

test('--target by name', () => {
  const out = run({ simulators: [IPHONE_26, IPHONE_27], booted: ['A26'] }, { args: ['--target', 'iPhone 17 Pro'] });
  assert.equal(out.status, 0, out.stderr);
  assert.equal(destination(out.stub), 'platform=iOS Simulator,id=A27');
});

test('--target by UDID, --target=… works too', () => {
  const out = run({ simulators: [IPHONE_26, IPHONE_27] }, { args: ['--target=A27'] });
  assert.equal(out.status, 0, out.stderr);
  assert.equal(destination(out.stub), 'platform=iOS Simulator,id=A27');
});

test('--target matches nothing: error lists the simulators that can be used', () => {
  const out = run({ simulators: [IPHONE_26, IPHONE_27] }, { args: ['--target', 'iPhone 99'] });
  assert.equal(out.status, 1);
  assert.match(out.stderr, /^nacre: no simulator named or with the UDID "iPhone 99"/);
  assert.match(out.stderr, /iPhone 17 \(iOS 26\.0\)/);
  assert.match(out.stderr, /iPhone 17 Pro \(iOS 27\.2\)/);
});

test('--target names an iPhone on an older iOS, or an iPad: error says why', () => {
  const old = run({ simulators: [IPHONE_17, IPHONE_26] }, { args: ['--target', 'A17'] });
  assert.equal(old.status, 1);
  assert.match(old.stderr, /^nacre: iPhone 15 \(iOS 17\.5\)/);
  assert.match(old.stderr, /iOS 18/);
  const ipad = run({ simulators: [IPAD_26, IPHONE_26] }, { args: ['--target', 'P26'] });
  assert.equal(ipad.status, 1);
  assert.match(ipad.stderr, /iPhone/);
});

// ---- Build, install, launch ----

test('the build: Debug, for the simulator, into ios/build, never the generic destination', () => {
  const out = run({ simulators: [IPHONE_26], booted: ['A26'] });
  assert.equal(out.status, 0, out.stderr);
  const build = out.stub.log().find((call) => call.tool === 'xcodebuild');
  const args = build.args;
  const value = (name) => args[args.indexOf(name) + 1];
  assert.equal(value('-project'), path.join(out.dir, 'ios', 'Shop.xcodeproj'));
  assert.equal(value('-scheme'), 'App');
  assert.equal(value('-configuration'), 'Debug');
  assert.equal(value('-sdk'), 'iphonesimulator');
  assert.equal(value('-derivedDataPath'), path.join(out.dir, 'ios', 'build'));
  assert.equal(args[args.length - 1], 'build');
  assert.ok(!args.join(' ').includes('generic/platform'), args.join(' '));
});

test('after the build: install, stop the old copy, launch with the console attached, in that order', () => {
  const out = run({ simulators: [IPHONE_26], booted: ['A26'], launchOutput: 'hello from the app' });
  assert.equal(out.status, 0, out.stderr);
  const app = path.join(out.dir, 'ios', 'build', 'Build', 'Products', 'Debug-iphonesimulator', 'Shop.app');
  const simctl = out.stub.calls('xcrun').filter((c) => !c.startsWith('simctl list'));
  assert.deepEqual(simctl, [
    'simctl install A26 ' + app,
    'simctl terminate A26 com.example.shop',
    'simctl launch --console-pty A26 com.example.shop',
  ]);
  assert.match(out.stdout, /hello from the app/);
});

test('the order of everything: generate, build, boot, install, launch', () => {
  const out = run({ simulators: [IPHONE_26], developerDir: fakeXcode('Simulator.app').dev });
  assert.equal(out.status, 0, out.stderr);
  const steps = out.stub.log()
    .filter((call) => !(call.tool === 'xcrun' && call.args[1] === 'list') && call.tool !== 'xcode-select' &&
                      call.tool !== 'sysctl' && !(call.tool === 'xcodebuild' && call.args[0] === '-version'))
    .map((call) => call.tool + (call.tool === 'xcrun' ? ' ' + call.args[1] : ''));
  assert.deepEqual(steps, [
    'xcodegen', 'xcodebuild', 'xcrun boot', 'xcrun bootstatus', 'open', 'xcrun install', 'xcrun terminate', 'xcrun launch',
  ]);
});

test('the build fails: error, nothing is installed', () => {
  const out = run({ simulators: [IPHONE_26], booted: ['A26'], xcodebuildStatus: 65 });
  assert.equal(out.status, 1);
  assert.match(out.stderr, /^nacre: the build failed/m);
  assert.deepEqual(out.stub.calls('xcrun').filter((c) => c.startsWith('simctl install')), []);
});

test('the simulators are checked before generating or building', () => {
  const out = run({ simulators: [] });
  assert.equal(out.status, 1);
  assert.deepEqual(out.stub.calls('xcodegen'), []);
  assert.deepEqual(out.stub.calls('xcodebuild').filter((c) => c !== '-version'), []);
});

test('a project problem is reported before anything is run: the JS entry is missing', () => {
  const dir = makeProject({ platform: 'ios', files: { 'main.js': null } });
  const stub = stubs({ simulators: [IPHONE_26] });
  const out = nacre(['run', dir], { env: stub.env, host: MAC });
  assert.equal(out.status, 1);
  assert.match(out.stderr, /^nacre: cannot find JS entry main\.js/);
  assert.deepEqual(stub.calls('xcodebuild').filter((c) => c !== '-version'), []);
});

test('run with no directory uses the current one', () => {
  const dir = makeProject({ platform: 'ios' });
  const stub = stubs({ simulators: [IPHONE_26], booted: ['A26'] });
  const out = nacre(['run'], { cwd: dir, env: stub.env, host: MAC });
  assert.equal(out.status, 0, out.stderr);
  assert.equal(fs.existsSync(path.join(dir, 'ios', 'Shop.xcodeproj')), true);
});

test('no nacre.config.json: error says this is not a Nacre project', () => {
  const dir = tmp('nacre-cli-empty-');
  const out = nacre(['run', dir], { env: stubs({}).env, host: MAC });
  assert.equal(out.status, 1);
  assert.match(out.stderr, /^nacre: cannot find .*nacre\.config\.json/);
});
