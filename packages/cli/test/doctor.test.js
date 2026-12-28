// nacre doctor: checks what building and running a project needs, says what is missing and how to
// get it. For the platform of the project in the directory; with no project there, for both.
//
//   node --test packages/cli/test/
//
// Every line it checks starts with ✓ (fine), ✗ (missing: running would fail) or ! (worth knowing,
// nothing fails because of it). The exit code is 1 when there is a ✗.
'use strict';

const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { test } = require('node:test');
const { makeProject, stubs, nacre, tmp, write } = require('./support');

const MAC = { platform: 'darwin', arch: 'arm64', node: '22.11.0' };
const IOS_TOOLS = ['xcrun', 'xcodebuild', 'xcodegen', 'xcode-select', 'sysctl', 'open'];

const IPHONE_26 = { udid: 'A26', name: 'iPhone 17', runtime: 'iOS-26-0' };
const IPHONE_18 = { udid: 'A18', name: 'iPhone 16', runtime: 'iOS-18-6' };
const IPHONE_17 = { udid: 'A17', name: 'iPhone 15', runtime: 'iOS-17-5' };
const PHONE = { serial: 'PHONE-1', abis: ['arm64-v8a', 'armeabi-v7a'], sdk: 34, model: 'Pixel 6' };
const X86_EMULATOR = { serial: 'emulator-5560', abis: ['x86_64'], sdk: 35 };
const AVD = { name: 'Pixel_9_API_37', abi: 'arm64-v8a', sdk: 37 };
const AVD_X86 = { name: 'Pixel_X86_API_37', abi: 'x86_64', sdk: 37 };
const AVD_OLD = { name: 'Pixel_API_29', abi: 'arm64-v8a', sdk: 29 };

const IOS_OK = { simulators: [IPHONE_26] };
const ANDROID_OK = { devices: [PHONE], avds: [AVD] };

/**
 * Run nacre doctor.
 * @param {'ios' | 'android' | 'macos' | null} platform the project's platform; null: a directory with no project
 */
function doctor(platform, state, { tools, sdk, host = MAC, args = [], config, files, env: extra } = {}) {
  const dir = platform ? makeProject({ platform, config, files }) : tmp('nacre-cli-empty-');
  const stub = stubs(state, {
    tools: tools || (platform === 'android' ? ['java'] : (platform === 'ios' || platform === 'macos') ? IOS_TOOLS : [...IOS_TOOLS, 'java']),
    sdk: sdk === undefined ? (platform === 'android' || platform === null) : sdk,
  });
  const out = nacre(['doctor', dir, ...args], { env: { ...stub.env, ...extra }, host });
  return { ...out, dir, stub };
}

/** The line of the output that mentions text */
function line(out, text) {
  const found = out.stdout.split('\n').find((l) => l.includes(text));
  assert.ok(found, JSON.stringify(text) + ' not in:\n' + out.stdout);
  return found.trim();
}

const ok = (out, text) => assert.match(line(out, text), /^✓ /, out.stdout);
const missing = (out, text) => assert.match(line(out, text), /^✗ /, out.stdout);
const warned = (out, text) => assert.match(line(out, text), /^! /, out.stdout);

// ---- Common ----

test('an iOS project with everything in place: all ✓, exit 0, no Android checks', () => {
  const out = doctor('ios', IOS_OK);
  assert.equal(out.status, 0, out.stdout + out.stderr);
  ok(out, 'Node.js 22.11.0');
  ok(out, 'nacre.config.json');
  ok(out, 'main.js');
  ok(out, '@nacrejs/ios');
  ok(out, 'Apple Silicon');
  ok(out, 'Xcode 26.0');
  ok(out, 'XcodeGen');
  ok(out, 'iPhone 17 (iOS 26.0)');
  assert.doesNotMatch(out.stdout, /JDK|ANDROID_HOME|adb/);
  assert.doesNotMatch(out.stdout, /^\s*✗ /m);
});

test('Node.js older than 20: ✗, exit 1', () => {
  const out = doctor('ios', IOS_OK, { host: { ...MAC, node: '18.19.0' } });
  assert.equal(out.status, 1);
  missing(out, 'Node.js 18.19.0');
  assert.match(line(out, 'Node.js 18.19.0'), /20/);
});

test('the JS entry is missing: ✗ naming it', () => {
  const out = doctor('ios', IOS_OK, { config: { entry: 'dist/main.js' } });
  assert.equal(out.status, 1);
  missing(out, 'dist/main.js');
});

test('the platform package is not installed: ✗, says to run npm install', () => {
  const out = doctor('ios', IOS_OK);
  fs.rmSync(path.join(out.dir, 'node_modules'), { recursive: true });
  const again = nacre(['doctor', out.dir], { env: out.stub.env, host: MAC });
  assert.equal(again.status, 1);
  missing(again, '@nacrejs/ios');
  assert.match(again.stdout, /npm install/);
});

test('nacre.config.json is not valid: ✗ with the reason, then both platforms are checked', () => {
  const dir = tmp('nacre-cli-bad-');
  write(path.join(dir, 'nacre.config.json'), JSON.stringify({ name: 'Shop' }));
  const stub = stubs({ ...IOS_OK, ...ANDROID_OK }, { tools: [...IOS_TOOLS, 'java'], sdk: true });
  const out = nacre(['doctor', dir], { env: stub.env, host: MAC });
  assert.equal(out.status, 1);
  missing(out, 'nacre.config.json');
  assert.match(out.stdout, /"platform"/);
  assert.match(out.stdout, /Xcode/);
  assert.match(out.stdout, /JDK/);
});

test('no project here: both platforms are checked, exit 0 when both are ready', () => {
  const out = doctor(null, { ...IOS_OK, ...ANDROID_OK });
  assert.equal(out.status, 0, out.stdout + out.stderr);
  assert.match(out.stdout, /nacre\.config\.json/);
  ok(out, 'Xcode 26.0');
  ok(out, 'JDK 17');
  ok(out, 'PHONE-1');
});

test('no project, not a Mac: iOS is skipped, not a problem', () => {
  const out = doctor(null, ANDROID_OK, { tools: ['java'], host: { platform: 'linux', arch: 'x64', node: '22.11.0' } });
  assert.equal(out.status, 0, out.stdout + out.stderr);
  assert.match(out.stdout, /iOS.*macOS/);
  assert.doesNotMatch(out.stdout, /^\s*✗ /m);
});

test('doctor with no directory checks the current one', () => {
  const dir = makeProject({ platform: 'ios' });
  const stub = stubs(IOS_OK);
  const out = nacre(['doctor'], { cwd: dir, env: stub.env, host: MAC });
  assert.equal(out.status, 0, out.stdout + out.stderr);
  ok(out, '@nacrejs/ios');
});

// ---- iOS ----

test('an iOS project on a computer that is not a Mac: ✗', () => {
  const out = doctor('ios', IOS_OK, { host: { platform: 'linux', arch: 'x64', node: '22.11.0' } });
  assert.equal(out.status, 1);
  missing(out, 'macOS');
});

test('an Intel Mac: ✗ Apple Silicon', () => {
  const out = doctor('ios', { ...IOS_OK, arm64: false }, { host: { ...MAC, arch: 'x64' } });
  assert.equal(out.status, 1);
  missing(out, 'Apple Silicon');
});

test('Xcode older than 26: ✗ saying 26', () => {
  const out = doctor('ios', { ...IOS_OK, xcodeVersion: 'Xcode 16.4' });
  assert.equal(out.status, 1);
  missing(out, 'Xcode 16.4');
  assert.match(line(out, 'Xcode 16.4'), /26/);
});

test('only the Command Line Tools: ✗, says to point xcode-select at Xcode', () => {
  const out = doctor('ios', { ...IOS_OK, xcodeVersion: null, developerDir: '/Library/Developer/CommandLineTools' });
  assert.equal(out.status, 1);
  missing(out, 'Xcode');
  assert.match(out.stdout, /xcode-select -s/);
});

test('no XcodeGen: ✗ with brew install xcodegen', () => {
  const out = doctor('ios', IOS_OK, { tools: IOS_TOOLS.filter((t) => t !== 'xcodegen') });
  assert.equal(out.status, 1);
  missing(out, 'XcodeGen');
  assert.match(out.stdout, /brew install xcodegen/);
});

test('no iPhone simulator with iOS 18 or later: ✗, the older ones are not counted', () => {
  const out = doctor('ios', { simulators: [IPHONE_17] });
  assert.equal(out.status, 1);
  missing(out, 'iOS 18');
});

test('iPhone simulator on iOS 18 counts as usable', () => {
  const out = doctor('ios', { simulators: [IPHONE_18] });
  assert.equal(out.status, 0, out.stdout + out.stderr);
  ok(out, 'iPhone 16 (iOS 18.6)');
});

test('invalid non-string deploymentTarget in nacre.config.json fails with CLI error in doctor', () => {
  const out = doctor('ios', IOS_OK, { config: { deploymentTarget: 18 } });
  assert.equal(out.status, 1);
  assert.match(out.stderr, /^nacre: .*deploymentTarget/);
});

// ---- Android ----

test('an Android project with everything in place: all ✓, exit 0, no iOS checks, no NDK check', () => {
  const out = doctor('android', ANDROID_OK);
  assert.equal(out.status, 0, out.stdout + out.stderr);
  ok(out, 'Node.js');
  ok(out, '@nacrejs/android');
  ok(out, 'JDK 17');
  ok(out, 'ANDROID_HOME');
  ok(out, 'android-37');
  ok(out, 'adb');
  assert.match(line(out, 'PHONE-1'), /arm64-v8a.*API 34/);
  ok(out, 'PHONE-1');
  ok(out, 'Pixel_9_API_37');
  assert.doesNotMatch(out.stdout, /Xcode|NDK/);
});

test('devices and AVDs that cannot run the app are marked, with the reason', () => {
  const out = doctor('android', { devices: [PHONE, X86_EMULATOR], avds: [AVD, AVD_X86, AVD_OLD] });
  assert.equal(out.status, 0, out.stdout + out.stderr);
  warned(out, 'emulator-5560');
  assert.match(line(out, 'emulator-5560'), /x86_64.*cannot run/);
  warned(out, 'Pixel_X86_API_37');
  assert.match(line(out, 'Pixel_X86_API_37'), /x86_64.*cannot run/);
  warned(out, 'Pixel_API_29');
  assert.match(line(out, 'Pixel_API_29'), /API 29.*cannot run/);
});

test('only x86_64 AVDs: ✗ that nothing can run the app, saying arm64-v8a', () => {
  const out = doctor('android', { avds: [AVD_X86] });
  assert.equal(out.status, 1);
  assert.match(out.stdout, /^\s*✗ .*arm64-v8a/m);
});

test('JDK older than 17: ✗ saying 17', () => {
  const out = doctor('android', { ...ANDROID_OK, java: '11.0.22' });
  assert.equal(out.status, 1);
  missing(out, 'JDK 11');
  assert.match(line(out, 'JDK 11'), /17/);
});

test('no Java at all: ✗', () => {
  const out = doctor('android', ANDROID_OK, { tools: [] });
  assert.equal(out.status, 1);
  missing(out, 'JDK');
});

test('JAVA_HOME is what Gradle uses, so it is what is checked', () => {
  const javaHome = tmp('nacre-cli-jdk-');
  // A java in JAVA_HOME that says 21, while the one on PATH (from the state) says 11
  write(path.join(javaHome, 'bin', 'java'),
        '#!/bin/sh\necho \'openjdk version "21.0.4" 2024-07-16\' >&2\n');
  fs.chmodSync(path.join(javaHome, 'bin', 'java'), 0o755);
  const out = doctor('android', { ...ANDROID_OK, java: '11.0.22' }, { env: { JAVA_HOME: javaHome } });
  assert.equal(out.status, 0, out.stdout + out.stderr);
  ok(out, 'JDK 21');
});

test('no Android SDK: ✗ ANDROID_HOME', () => {
  const out = doctor('android', ANDROID_OK, { sdk: false });
  assert.equal(out.status, 1);
  missing(out, 'ANDROID_HOME');
});

test('Android 37 platform not installed: ✗ with the sdkmanager line', () => {
  const out = doctor('android', ANDROID_OK, { sdk: { platforms: [] } });
  assert.equal(out.status, 1);
  missing(out, 'android-37');
  assert.match(out.stdout, /sdkmanager/);
});

test('no adb: ✗ with platform-tools', () => {
  const out = doctor('android', ANDROID_OK, { sdk: { adb: false } });
  assert.equal(out.status, 1);
  missing(out, 'adb');
  assert.match(out.stdout, /platform-tools/);
});

test('--runtime=source also checks the NDK', () => {
  const without = doctor('android', ANDROID_OK, { args: ['--runtime=source'] });
  assert.equal(without.status, 1);
  missing(without, 'NDK');
  assert.match(line(without, 'NDK'), /29\.0\.14206865/);
  const withNdk = doctor('android', ANDROID_OK, { args: ['--runtime=source'], sdk: { ndk: ['29.0.14206865'] } });
  assert.equal(withNdk.status, 0, withNdk.stdout + withNdk.stderr);
  ok(withNdk, 'NDK 29.0.14206865');
});

// ---- Without a platform package ----

test('what doctor assumes without a platform package is what the manifests in this repo say', () => {
  const { DEFAULTS } = require('../lib/doctor.js');
  const ios = JSON.parse(fs.readFileSync(path.join(__dirname, '../../ios/nacre-ios.json'), 'utf8'));
  const android = JSON.parse(fs.readFileSync(path.join(__dirname, '../../android/nacre-android.json'), 'utf8'));
  const macos = JSON.parse(fs.readFileSync(path.join(__dirname, '../../macos/nacre-macos.json'), 'utf8'));
  assert.equal(DEFAULTS.deploymentTarget, ios.deploymentTarget);
  assert.equal(DEFAULTS.macosDeploymentTarget, macos.deploymentTarget);
  assert.equal(DEFAULTS.sdk.min, android.sdk.min);
  assert.equal(DEFAULTS.sdk.compile, android.sdk.compile);
  assert.equal(DEFAULTS.ndkVersion, android.ndkVersion);
  assert.deepEqual(DEFAULTS.abis, android.abis);
});

// ---- macOS ----

test('a macOS project with everything in place: all ✓, exit 0, no iOS simulator or Android checks', () => {
  const out = doctor('macos', {});
  assert.equal(out.status, 0, out.stdout + out.stderr);
  ok(out, 'Node.js 22.11.0');
  ok(out, 'nacre.config.json');
  ok(out, 'main.js');
  ok(out, '@nacrejs/macos');
  ok(out, 'Apple Silicon');
  ok(out, 'Xcode 26.0');
  ok(out, 'XcodeGen');
  assert.doesNotMatch(out.stdout, /simulator|JDK|ANDROID_HOME|adb/);
  assert.doesNotMatch(out.stdout, /^\s*✗ /m);
});

test('a macOS project on Linux or Intel Mac: ✗', () => {
  const nonMac = doctor('macos', {}, { host: { platform: 'linux', arch: 'x64', node: '22.11.0' } });
  assert.equal(nonMac.status, 1);
  missing(nonMac, 'macOS: building');
  const intel = doctor('macos', { arm64: false }, { host: { ...MAC, arch: 'x64' } });
  assert.equal(intel.status, 1);
  missing(intel, 'Apple Silicon');
});
