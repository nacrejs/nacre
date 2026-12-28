// Stand-ins for the tools the command runs (xcrun, xcodebuild, xcodegen, adb, emulator, gradlew,
// npm, java, ...). Each stub in a test's stub directory is a two-line shell script that runs this
// file with the tool's name as the first argument.
//
// What the tools answer comes from state.json in the stub directory (NACRE_STUB_DIR), which the
// test writes and some stubs update (booting a simulator, starting an emulator). Every call is
// appended to log.jsonl as { tool, args, cwd, androidHome }, so a test can check what was run, in which order
// and where.
'use strict';

const fs = require('fs');
const path = require('path');

const dir = process.env.NACRE_STUB_DIR;
const [tool, ...args] = process.argv.slice(2);
const statePath = path.join(dir, 'state.json');
const state = JSON.parse(fs.readFileSync(statePath, 'utf8'));
const save = () => fs.writeFileSync(statePath, JSON.stringify(state, null, 2));

fs.appendFileSync(path.join(dir, 'log.jsonl'),
                  JSON.stringify({ tool, args, cwd: process.cwd(), androidHome: process.env.ANDROID_HOME }) + '\n');

const out = (text) => process.stdout.write(text.endsWith('\n') ? text : text + '\n');
const option = (name) => {
  const at = args.indexOf(name);
  return at === -1 ? undefined : args[at + 1];
};

// ---- iOS ----

function simulatorList() {
  const devices = {};
  for (const sim of state.simulators || []) {
    const key = 'com.apple.CoreSimulator.SimRuntime.' + sim.runtime;
    (devices[key] = devices[key] || []).push({
      udid: sim.udid,
      name: sim.name,
      state: (state.booted || []).includes(sim.udid) ? 'Booted' : 'Shutdown',
      isAvailable: true,
      deviceTypeIdentifier: 'com.apple.CoreSimulator.SimDeviceType.' + sim.name.replace(/ /g, '-'),
    });
  }
  for (const runtime of state.emptyRuntimes || []) {
    devices['com.apple.CoreSimulator.SimRuntime.' + runtime] = devices['com.apple.CoreSimulator.SimRuntime.' + runtime] || [];
  }
  return JSON.stringify({ devices }, null, 2);
}

function xcrun() {
  if (args[0] !== 'simctl') return 0;
  const sub = args[1];
  if (sub === 'list') {
    out(simulatorList());
    return 0;
  }
  if (sub === 'boot') {
    state.booted = [...(state.booted || []), args[2]];
    save();
    return 0;
  }
  if (sub === 'launch') {
    out(state.launchOutput || 'launched by the stub');
    return state.launchStatus || 0;
  }
  if (sub === 'terminate') return 0;
  return 0;
}

function xcodebuild() {
  if (args[0] === '-version') {
    if (state.xcodeVersion === null) {
      process.stderr.write('xcode-select: error: tool \'xcodebuild\' requires Xcode\n');
      return 1;
    }
    out((state.xcodeVersion || 'Xcode 26.0') + '\nBuild version 17A324');
    return 0;
  }
  if (state.xcodebuildStatus) return state.xcodebuildStatus;
  // A build: leave the product where xcodebuild puts it
  const project = option('-project');
  const derived = option('-derivedDataPath');
  const destination = option('-destination') || '';
  const configuration = option('-configuration') || 'Debug';
  if (project && derived) {
    const name = path.basename(project, '.xcodeproj');
    if (destination.includes('platform=macOS')) {
      const bin = path.join(derived, 'Build', 'Products', configuration, name + '.app', 'Contents', 'MacOS', name);
      fs.mkdirSync(path.dirname(bin), { recursive: true });
      fs.writeFileSync(bin, '#!/bin/sh\necho ' + JSON.stringify(state.launchOutput || 'launched macos stub') + '\n');
      fs.chmodSync(bin, 0o755);
    } else {
      fs.mkdirSync(path.join(derived, 'Build', 'Products', configuration + '-iphonesimulator', name + '.app'),
                   { recursive: true });
    }
  }
  return 0;
}

function xcodegen() {
  if (args[0] === '--version') {
    out('Version: 2.44.1');
    return 0;
  }
  if (state.xcodegenStatus) return state.xcodegenStatus;
  // generate: create the project next to project.yml, named after its name: line
  const yaml = fs.readFileSync(path.join(process.cwd(), 'project.yml'), 'utf8');
  const name = JSON.parse(/^name: (.*)$/m.exec(yaml)[1]);
  fs.mkdirSync(path.join(process.cwd(), name + '.xcodeproj'), { recursive: true });
  fs.writeFileSync(path.join(process.cwd(), name + '.xcodeproj', 'project.pbxproj'), '// stub\n');
  return 0;
}

// ---- Android ----

// Devices adb lists: the connected ones in the fixture, plus emulators started by the emulator stub
function onlineDevices() {
  const started = (state.started || []).map((name, index) => {
    const avd = (state.avds || []).find((a) => a.name === name) || {};
    return { serial: 'emulator-' + (5554 + 2 * index), abis: avd.abis || [avd.abi || 'arm64-v8a'],
             sdk: avd.sdk, avd: name };
  });
  return [...(state.devices || []), ...started];
}

function adb() {
  let rest = args;
  let serial = null;
  if (rest[0] === '-s') {
    serial = rest[1];
    rest = rest.slice(2);
  }
  if (rest[0] === 'devices') {
    out('List of devices attached');
    for (const device of onlineDevices()) out(device.serial + '\t' + (device.state || 'device'));
    for (const device of state.offline || []) out(device.serial + '\t' + device.state);
    out('');
    return 0;
  }
  const device = onlineDevices().find((d) => d.serial === serial);
  if (rest[0] === 'wait-for-device') return 0;
  if (rest[0] === 'emu' && rest[1] === 'avd' && rest[2] === 'name') {
    out(((device && device.avd) || '') + '\nOK');
    return 0;
  }
  if (rest[0] === 'shell' && rest[1] === 'getprop') {
    if (!device) return 1;
    if (rest[2] === 'ro.product.cpu.abilist') out(device.abis.join(','));
    else if (rest[2] === 'ro.build.version.sdk') out(String(device.sdk));
    else if (rest[2] === 'sys.boot_completed') out('1');
    else if (rest[2] === 'ro.product.model') out(device.model || 'Phone');
    else out('');
    return 0;
  }
  if (rest[0] === 'install') return state.installStatus || 0;
  if (rest[0] === 'logcat' && rest[1] === '-c') return 0;
  if (rest[0] === 'logcat') {
    out(state.logcatOutput || 'logged by the stub');
    return 0;
  }
  return 0;
}

// emulator -avd NAME keeps running, like the real one, until the test is long over; with
// state.emulatorExit it fails at once instead, without starting anything
function emulator() {
  if (args[0] === '-list-avds') {
    for (const avd of state.avds || []) out(avd.name);
    return 0;
  }
  const name = option('-avd');
  if (!name) return 0;
  if (state.emulatorExit) return state.emulatorExit;
  state.started = [...(state.started || []), name];
  save();
  setTimeout(() => {}, 20000);
  return 0;
}

function gradlew() {
  if (state.gradleStatus) return state.gradleStatus;
  if (args.includes(':app:assembleDebug')) {
    const apk = path.join(process.cwd(), 'app', 'build', 'outputs', 'apk', 'debug');
    fs.mkdirSync(apk, { recursive: true });
    fs.writeFileSync(path.join(apk, 'app-debug.apk'), 'apk');
  }
  return 0;
}

// ---- Others ----

function java() {
  if (args[0] === '-version') {
    process.stderr.write('openjdk version "' + (state.java || '17.0.12') + '" 2024-07-16\n');
    return 0;
  }
  return 0;
}

const tools = {
  xcrun,
  xcodebuild,
  xcodegen,
  adb,
  emulator,
  gradlew,
  java,
  'xcode-select': () => {
    out(state.developerDir || '/Applications/Xcode.app/Contents/Developer');
    return 0;
  },
  sysctl: () => {
    out(state.arm64 === false ? '0' : '1');
    return 0;
  },
  open: () => 0,
  npm: () => state.npmStatus || 0,
};

process.exitCode = (tools[tool] || (() => 0))();
