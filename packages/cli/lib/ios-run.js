// nacre run on an iOS project: build the app for one simulator and run it there, with its console
// output in the terminal until Ctrl+C.
//
//   1. Check the machine: macOS on Apple Silicon. The simulator slice of the prebuilt runtime is
//      arm64 only (V8's prebuilt simulator library has no x86_64), so an Intel Mac cannot build it.
//   2. Pick the simulator: --target (name or UDID), else a booted iPhone on iOS 18 or later, else
//      the first available one. Read only; nothing is written if there is none.
//   3. Generate ios/ when it is missing or its stamp no longer matches the project; otherwise copy
//      only the JS entry.
//   4. xcodebuild for that one simulator (-destination with its id: the generic simulator
//      destination builds every architecture, and the runtime has only arm64).
//   5. Boot it if needed, open the simulator window, install, stop the running copy, launch with
//      --console-pty so the app's output comes here.
'use strict';

const fs = require('fs');
const path = require('path');
const {
  fail, loadPlatformPackage, findEntry, copyIfChanged, projectState, staleReasons, stampRuntime,
  resolveDeploymentTarget, findExecutable, run: runTool, isArm64Host, shown,
} = require('./common.js');
const ios = require('./ios.js');

const needsSimulator = (lowest) =>
  'Add an iPhone simulator in Xcode: install the iOS ' + lowest + ' simulator in Xcode > Settings > ' +
  'Components if it is not there, then add an iPhone in Window > Devices and Simulators';

// "18.0" -> [18, 0]; compares versions part by part
const parts = (version) => String(version).split('.').map((n) => Number(n) || 0);
function atLeast(version, minimum) {
  const a = parts(version);
  const b = parts(minimum);
  for (let i = 0; i < Math.max(a.length, b.length); i++) {
    if ((a[i] || 0) !== (b[i] || 0)) return (a[i] || 0) > (b[i] || 0);
  }
  return true;
}

function checkHost() {
  if (process.platform !== 'darwin') fail('iOS simulator requires macOS');
  if (!isArm64Host()) fail('Nacre iOS simulator builds require an Apple Silicon Mac (arm64)');
}

function xcrun() {
  return findExecutable('xcrun') || '/usr/bin/xcrun';
}

// Every available simulator, in the order simctl lists them: { udid, name, os, booted, iPhone }.
// null when simctl cannot be run (no Xcode)
function listSimulators() {
  const out = runTool(xcrun(), ['simctl', 'list', 'devices', 'available', '-j']);
  if (out.status !== 0) return null;
  let devices;
  try {
    devices = JSON.parse(out.stdout).devices || {};
  } catch {
    return null;
  }
  const list = [];
  for (const [runtime, sims] of Object.entries(devices)) {
    const match = /SimRuntime\.iOS-(\d+)-(\d+)(?:-(\d+))?$/.exec(runtime);
    if (!match) continue;
    const os = match[1] + '.' + match[2] + (match[3] ? '.' + match[3] : '');
    for (const sim of sims) {
      if (sim.isAvailable === false) continue;
      list.push({
        udid: sim.udid,
        name: sim.name,
        os,
        booted: sim.state === 'Booted',
        iPhone: /\.iPhone/.test(sim.deviceTypeIdentifier || '') || /^iPhone\b/.test(sim.name),
      });
    }
  }
  return list;
}

const label = (sim) => sim.name + ' (iOS ' + sim.os + ')';
const canRun = (sim, minimum) => sim.iPhone && atLeast(sim.os, minimum);

// The simulator to run on, or an error saying why there is none
function pickSimulator(target, minimum, lowest = String(minimum).replace(/\.0$/, '')) {
  const sims = listSimulators();
  if (sims === null) fail('cannot list the simulators (xcrun simctl failed). Is Xcode installed? nacre doctor checks');
  const usable = sims.filter((sim) => canRun(sim, minimum));
  if (target !== undefined) {
    const named = sims.filter((sim) => sim.udid === target || sim.name === target);
    if (named.length === 0) {
      fail('no simulator named or with the UDID ' + JSON.stringify(target) + '. iPhone simulators with iOS ' + lowest +
           ' or later:\n' + (usable.length > 0 ? usable.map((sim) => '  ' + label(sim) + '  ' + sim.udid).join('\n')
                                                : '  (none) ' + needsSimulator(lowest)));
    }
    const fit = named.filter((sim) => canRun(sim, minimum));
    if (fit.length === 0) {
      fail(label(named[0]) + ' cannot run the app: Nacre needs an iPhone simulator with iOS ' + lowest + ' or later');
    }
    return fit.find((sim) => sim.booted) || fit[0];
  }
  if (usable.length === 0) fail('no iPhone simulator with iOS ' + lowest + ' or later. ' + needsSimulator(lowest));
  return usable.find((sim) => sim.booted) || usable[0];
}

// The simulator window: Simulator.app up to Xcode 26, DeviceHub.app from Xcode 27. Not finding it is
// fine: simctl does not need the window
function openSimulatorWindow() {
  const xcodeSelect = findExecutable('xcode-select') || '/usr/bin/xcode-select';
  const developer = runTool(xcodeSelect, ['-p']).stdout.trim();
  if (developer === '') return;
  for (const app of [path.join(developer, 'Applications', 'Simulator.app'),
                     path.resolve(developer, '..', 'Applications', 'DeviceHub.app')]) {
    if (fs.existsSync(app)) {
      runTool(findExecutable('open') || '/usr/bin/open', ['-a', app]);
      return;
    }
  }
}

// Generate ios/ when it is missing or out of date, in the runtime mode used last time; otherwise
// copy the JS entry only
function prepare(projectDir, config) {
  const iosDir = path.join(projectDir, 'ios');
  const { manifest } = loadPlatformPackage(projectDir, 'ios');
  const { runtime } = stampRuntime(iosDir);
  const reasons = staleReasons(iosDir, 'ios', projectState(projectDir, 'ios', manifest.js.assets, { runtimeMode: runtime }));
  if (reasons.length === 0 && !fs.existsSync(path.join(ios.xcodeProject(projectDir, config), 'project.pbxproj'))) {
    reasons.push('the Xcode project is missing');
  }
  if (reasons.length > 0) {
    console.log('Generating ios/ (' + reasons.join(', ') + ')');
    ios.generate(projectDir, config, { ...stampRuntime(iosDir), xcodegen: true, next: false });
    return;
  }
  console.log('ios/ is up to date');
  const entry = findEntry(projectDir, config);
  const outfile = path.join(projectDir, manifest.js.outfile || path.join('ios', manifest.js.directory, 'main.js'));
  if (copyIfChanged(entry.file, outfile)) console.log('Copied ' + entry.given + ' to ' + shown(outfile));
}

async function run(projectDir, config, { target }) {
  checkHost();
  // Problems with the project come before anything runs
  const { manifest } = loadPlatformPackage(projectDir, 'ios');
  findEntry(projectDir, config);
  const { minimum, lowest } = resolveDeploymentTarget(config, manifest);
  const sim = pickSimulator(target, minimum, lowest);

  prepare(projectDir, config);

  const iosDir = path.join(projectDir, 'ios');
  const derived = path.join(iosDir, 'build');
  console.log('Building for ' + label(sim) + '...');
  const xcodebuild = findExecutable('xcodebuild') || '/usr/bin/xcodebuild';
  const build = runTool(xcodebuild, [
    '-project', ios.xcodeProject(projectDir, config), '-scheme', 'App', '-configuration', 'Debug',
    '-sdk', 'iphonesimulator', '-destination', 'platform=iOS Simulator,id=' + sim.udid,
    '-derivedDataPath', derived, '-quiet', 'build',
  ], { stdio: 'inherit' });
  if (build.status !== 0) fail('the build failed; xcodebuild\'s output is above');

  if (!sim.booted) {
    console.log('Booting ' + label(sim) + '...');
    const boot = runTool(xcrun(), ['simctl', 'boot', sim.udid], { stdio: 'inherit' });
    if (boot.status !== 0) fail('could not boot ' + label(sim));
    runTool(xcrun(), ['simctl', 'bootstatus', sim.udid, '-b'], { stdio: 'ignore' });
    openSimulatorWindow();
  }
  const app = path.join(derived, 'Build', 'Products', 'Debug-iphonesimulator', config.name + '.app');
  const install = runTool(xcrun(), ['simctl', 'install', sim.udid, app], { stdio: 'inherit' });
  if (install.status !== 0) fail('could not install ' + app + ' on ' + label(sim));
  runTool(xcrun(), ['simctl', 'terminate', sim.udid, config.bundleId], { stdio: 'ignore' });
  console.log('Running ' + config.bundleId + ' on ' + label(sim) + ' (Ctrl+C to stop)');
  const launch = runTool(xcrun(), ['simctl', 'launch', '--console-pty', sim.udid, config.bundleId], { stdio: 'inherit' });
  return launch.status === null ? 1 : launch.status;
}

module.exports = { run, listSimulators, atLeast, label, canRun };
