// nacre doctor: what building and running the project needs, checked on this computer.
//
// One line per check: ✓ fine, ✗ missing (building or running would fail; how to fix it follows,
// indented), ! worth knowing (nothing fails because of it). The exit code is 1 when there is a ✗.
// The project's platform decides which checks run; with no project in the directory, both
// platforms are checked, and iOS is skipped (not a ✗) on a computer that is not a Mac.
'use strict';

const fs = require('fs');
const path = require('path');
const {
  PLATFORM_NAMES, CliError, readConfig, findEntry, loadPlatformPackage, resolveDeploymentTarget,
  findExecutable, run, isArm64Host,
} = require('./common.js');
const iosRun = require('./ios-run.js');
const androidRun = require('./android-run.js');

// What the platform packages of this version need, for when the project has none installed (or
// there is no project). All @nacrejs packages are released together at one version, so these are
// the values in the manifests of that version; a test keeps them equal
const DEFAULTS = {
  deploymentTarget: '18.0',
  macosDeploymentTarget: '14.0',
  sdk: { min: 30, compile: 37 },
  ndkVersion: '29.0.14206865',
  abis: ['arm64-v8a'],
};
const MIN_NODE = 20;
const MIN_XCODE = 26;
const MIN_JDK = 17;

function report() {
  const lines = [];
  let problems = 0;
  return {
    section: (title) => lines.push('', title),
    ok: (text) => lines.push('  ✓ ' + text),
    warn: (text, hint) => lines.push('  ! ' + text, ...(hint ? hint.split('\n').map((l) => '      ' + l) : [])),
    missing: (text, hint) => {
      problems++;
      lines.push('  ✗ ' + text, ...(hint ? hint.split('\n').map((l) => '      ' + l) : []));
    },
    note: (text) => lines.push('  - ' + text),
    print: () => console.log(lines.join('\n')),
    get problems() {
      return problems;
    },
  };
}

// Run fn; a CliError it throws becomes its message, anything else is thrown on
function attempt(fn) {
  try {
    return { value: fn() };
  } catch (err) {
    if (err instanceof CliError) return { error: err.message };
    throw err;
  }
}

// ---- General ----

function checkNode(r) {
  const version = process.versions.node;
  if (Number(version.split('.')[0]) >= MIN_NODE) r.ok('Node.js ' + version);
  else r.missing('Node.js ' + version + ': Nacre needs Node.js ' + MIN_NODE + ' or later', 'Install it from https://nodejs.org');
}

// The project's config, entry and platform package. Returns { config, manifest }, each null when
// it could not be read
function checkProject(r, projectDir) {
  const read = attempt(() => readConfig(projectDir));
  if (read.error) {
    r.missing('nacre.config.json: ' + read.error);
    return { config: null, manifest: null };
  }
  const config = read.value;
  r.ok('nacre.config.json: ' + PLATFORM_NAMES[config.platform] + ' app ' + JSON.stringify(config.name));
  const entry = attempt(() => findEntry(projectDir, config));
  if (entry.error) r.missing('JS entry: ' + entry.error);
  else r.ok('JS entry ' + entry.value.given);
  const name = '@nacrejs/' + config.platform;
  const pkg = attempt(() => loadPlatformPackage(projectDir, config.platform));
  if (pkg.error) {
    r.missing(name + ': ' + pkg.error);
    return { config, manifest: null };
  }
  const pkgJson = path.join(pkg.value.dir, 'package.json');
  const version = fs.existsSync(pkgJson) ? JSON.parse(fs.readFileSync(pkgJson, 'utf8')).version : null;
  r.ok(name + (version ? ' ' + version : ''));
  return { config, manifest: pkg.value.manifest };
}

// ---- iOS ----

function checkIos(r, config, manifest) {
  if (process.platform !== 'darwin') {
    r.missing('macOS: building and running an iOS app needs a Mac with Xcode');
    return;
  }
  if (isArm64Host()) r.ok('Apple Silicon Mac');
  else r.missing('Apple Silicon Mac: this Mac has an Intel processor, and Nacre\'s iOS simulator builds need Apple Silicon (arm64)');

  const xcodeSelect = findExecutable('xcode-select') || '/usr/bin/xcode-select';
  const developer = run(xcodeSelect, ['-p']).stdout.trim();
  const xcodebuild = findExecutable('xcodebuild') || '/usr/bin/xcodebuild';
  const version = /Xcode (\d+(?:\.\d+)*)/.exec(run(xcodebuild, ['-version']).stdout);
  const useXcode = 'sudo xcode-select -s /Applications/Xcode.app';
  if (version === null) {
    if (/CommandLineTools/.test(developer)) {
      r.missing('Xcode: xcode-select points to the Command Line Tools, not to Xcode',
                'Install Xcode ' + MIN_XCODE + ' or later, then run: ' + useXcode);
    } else {
      r.missing('Xcode: not found', 'Install Xcode ' + MIN_XCODE + ' or later from the App Store, then run: ' + useXcode);
    }
  } else if (Number(version[1].split('.')[0]) < MIN_XCODE) {
    r.missing('Xcode ' + version[1] + ': Nacre needs Xcode ' + MIN_XCODE + ' or later',
              'Install a newer Xcode, then point to it: ' + useXcode);
  } else {
    r.ok('Xcode ' + version[1] + (developer ? ' (' + developer + ')' : ''));
  }

  const xcodegen = findExecutable('xcodegen');
  if (xcodegen === null) {
    r.missing('XcodeGen: not found; it turns ios/project.yml into the Xcode project', 'brew install xcodegen');
  } else {
    const v = /(\d+\.\d+(?:\.\d+)?)/.exec(run(xcodegen, ['--version']).stdout);
    r.ok('XcodeGen' + (v ? ' ' + v[1] : ''));
  }

  const { minimum, lowest } = resolveDeploymentTarget(config, manifest, DEFAULTS.deploymentTarget);
  const sims = iosRun.listSimulators();
  if (sims === null) {
    r.missing('iPhone simulators: cannot list them (xcrun simctl failed)');
    return;
  }
  const usable = sims.filter((sim) => iosRun.canRun(sim, minimum));
  if (usable.length === 0) {
    r.missing('No iPhone simulator with iOS ' + lowest + ' or later',
              'Install the iOS ' + lowest + ' simulator in Xcode > Settings > Components if it is not there,\n' +
              'then add an iPhone in Window > Devices and Simulators');
    return;
  }
  const names = usable.slice(0, 3).map(iosRun.label).join(', ') + (usable.length > 3 ? ' and ' + (usable.length - 3) + ' more' : '');
  r.ok('iPhone simulators with iOS ' + lowest + ' or later: ' + names);
}

// ---- macOS ----

function checkMacos(r, config, manifest) {
  if (process.platform !== 'darwin') {
    r.missing('macOS: building and running a macOS app needs a Mac with Xcode');
    return;
  }
  if (isArm64Host()) r.ok('Apple Silicon Mac');
  else r.missing('Apple Silicon Mac: this Mac has an Intel processor, and Nacre\'s macOS builds need Apple Silicon (arm64)');

  const xcodeSelect = findExecutable('xcode-select') || '/usr/bin/xcode-select';
  const developer = run(xcodeSelect, ['-p']).stdout.trim();
  const xcodebuild = findExecutable('xcodebuild') || '/usr/bin/xcodebuild';
  const version = /Xcode (\d+(?:\.\d+)*)/.exec(run(xcodebuild, ['-version']).stdout);
  const useXcode = 'sudo xcode-select -s /Applications/Xcode.app';
  if (version === null) {
    if (/CommandLineTools/.test(developer)) {
      r.missing('Xcode: xcode-select points to the Command Line Tools, not to Xcode',
                'Install Xcode ' + MIN_XCODE + ' or later, then run: ' + useXcode);
    } else {
      r.missing('Xcode: not found', 'Install Xcode ' + MIN_XCODE + ' or later from the App Store, then run: ' + useXcode);
    }
  } else if (Number(version[1].split('.')[0]) < MIN_XCODE) {
    r.missing('Xcode ' + version[1] + ': Nacre needs Xcode ' + MIN_XCODE + ' or later',
              'Install a newer Xcode, then point to it: ' + useXcode);
  } else {
    r.ok('Xcode ' + version[1] + (developer ? ' (' + developer + ')' : ''));
  }

  const xcodegen = findExecutable('xcodegen');
  if (xcodegen === null) {
    r.missing('XcodeGen: not found; it turns macos/project.yml into the Xcode project', 'brew install xcodegen');
  } else {
    const v = /(\d+\.\d+(?:\.\d+)?)/.exec(run(xcodegen, ['--version']).stdout);
    r.ok('XcodeGen' + (v ? ' ' + v[1] : ''));
  }

  resolveDeploymentTarget(config, manifest, DEFAULTS.macosDeploymentTarget);
}

// ---- Android ----

// The major version of the JDK java belongs to: "17.0.12" -> 17, "1.8.0_392" -> 8
function javaMajor(version) {
  const parts = version.split(/[._-]/).map(Number);
  return parts[0] === 1 ? parts[1] : parts[0];
}

function checkJava(r) {
  const fromHome = process.env.JAVA_HOME ? path.join(process.env.JAVA_HOME, 'bin', 'java') : null;
  const java = fromHome || findExecutable('java');
  const out = java === null ? null : run(java, ['-version']);
  const version = out && out.status === 0 ? /version "([^"]+)"/.exec(out.stderr + out.stdout) : null;
  const where = fromHome ? ' (JAVA_HOME)' : '';
  const hint = 'Install JDK ' + MIN_JDK + ' or later (brew install --cask temurin@' + MIN_JDK + '), or set JAVA_HOME to\n' +
               'the one in Android Studio (/Applications/Android Studio.app/Contents/jbr/Contents/Home)';
  if (version === null) r.missing('JDK: ' + (java === null ? 'java not found' : 'no Java runtime found') + where, hint);
  else if (javaMajor(version[1]) < MIN_JDK) r.missing('JDK ' + version[1] + where + ': Gradle needs JDK ' + MIN_JDK + ' or later', hint);
  else r.ok('JDK ' + version[1] + where);
}

function checkAndroid(r, config, manifest, options) {
  checkJava(r);
  const sdk = androidRun.findSdk();
  if (sdk === null) {
    r.missing('Android SDK: not found; set ANDROID_HOME to where it is installed',
              'Android Studio installs it' + (process.platform === 'darwin' ? ' in ~/Library/Android/sdk' : '') +
              '; without Android Studio, use the command line tools and sdkmanager');
    return;
  }
  if (!sdk.exists) {
    r.missing('Android SDK: ANDROID_HOME is ' + sdk.dir + ', which does not exist');
    return;
  }
  r.ok('Android SDK ' + sdk.dir + ' (' + sdk.from + ')');

  const sdkInfo = (manifest && manifest.sdk) || DEFAULTS.sdk;
  const platform = 'android-' + sdkInfo.compile;
  if (fs.existsSync(path.join(sdk.dir, 'platforms', platform)) || fs.existsSync(path.join(sdk.dir, 'platforms', platform + '.0'))) {
    r.ok('Android SDK Platform ' + platform);
  } else {
    r.missing('Android SDK Platform ' + platform + ': not installed', 'sdkmanager "platforms;' + platform + '.0"');
  }
  if (options.runtime === 'source') {
    const ndk = (manifest && manifest.ndkVersion) || DEFAULTS.ndkVersion;
    if (fs.existsSync(path.join(sdk.dir, 'ndk', ndk))) r.ok('NDK ' + ndk + ' (for --runtime=source)');
    else r.missing('NDK ' + ndk + ': not installed; --runtime=source builds the runtime with it', 'sdkmanager "ndk;' + ndk + '"');
  }
  const exe = process.platform === 'win32' ? '.exe' : '';
  const tools = { dir: sdk.dir, adb: path.join(sdk.dir, 'platform-tools', 'adb' + exe),
                  emulator: path.join(sdk.dir, 'emulator', 'emulator' + exe) };
  if (!fs.existsSync(tools.adb)) {
    r.missing('adb: not in ' + path.join(sdk.dir, 'platform-tools'), 'sdkmanager "platform-tools"');
    return;
  }
  r.ok('adb');

  // The devices and AVDs, marked with whether they can run the app
  const abis = (manifest && manifest.abis) || DEFAULTS.abis;
  const minSdk = config && Number.isInteger(config.minSdk) ? config.minSdk : sdkInfo.min;
  const armHost = isArm64Host();
  const devices = androidRun.listDevices(tools);
  const avds = androidRun.listAvds(tools);
  let usable = 0;
  for (const device of devices) {
    if (device.state !== 'device') {
      r.warn(androidRun.offlineLine(device));
      continue;
    }
    const problem = androidRun.deviceProblem(device, abis, minSdk);
    if (problem === null) usable++;
    if (problem === null) r.ok(androidRun.deviceLabel(device));
    else r.warn(androidRun.deviceLabel(device) + ': cannot run the app (' + problem + ')');
  }
  for (const avd of avds) {
    if (devices.some((device) => device.avd === avd.name)) continue;
    const problem = androidRun.avdProblem(avd, abis, minSdk, armHost);
    if (problem === null) usable++;
    if (problem === null) r.ok('AVD ' + androidRun.avdLabel(avd));
    else r.warn('AVD ' + androidRun.avdLabel(avd) + ': cannot run the app (' + problem + ')');
  }
  if (!fs.existsSync(tools.emulator)) {
    r.warn('Android Emulator: not installed, so only connected phones can be used', 'sdkmanager "emulator"');
  }
  if (usable === 0) {
    r.missing('No device or AVD can run the app (it needs ' + abis.join(', ') + ', API ' + minSdk + ' or later)',
              androidRun.noDeviceHelp(abis, minSdk, armHost));
  }
}

// ---- The command ----

function doctor(projectDir, options) {
  const r = report();
  const hasProject = fs.existsSync(path.join(projectDir, 'nacre.config.json'));
  console.log(hasProject ? 'Checking ' + projectDir
                         : 'No nacre.config.json in ' + projectDir + ': checking what both platforms need');
  r.section('General');
  checkNode(r);
  let project = { config: null, manifest: null };
  if (hasProject) project = checkProject(r, projectDir);
  const platforms = project.config ? [project.config.platform] : ['ios', 'android', 'macos'];
  for (const platform of platforms) {
    r.section(PLATFORM_NAMES[platform]);
    if (platform === 'ios' && !project.config && process.platform !== 'darwin') {
      r.note('iOS: skipped, building for iOS needs macOS');
    } else if (platform === 'ios') {
      checkIos(r, project.config, project.manifest);
    } else if (platform === 'macos' && !project.config && process.platform !== 'darwin') {
      r.note('macOS: skipped, building for macOS needs a Mac');
    } else if (platform === 'macos') {
      checkMacos(r, project.config, project.manifest);
    } else {
      checkAndroid(r, project.config, project.manifest, options);
    }
  }
  r.print();
  console.log('\n' + (r.problems === 0 ? 'No problems found.' : r.problems + (r.problems === 1 ? ' problem' : ' problems') +
              ' found: see the ✗ lines above.'));
  return r.problems === 0 ? 0 : 1;
}

module.exports = { doctor, DEFAULTS };
