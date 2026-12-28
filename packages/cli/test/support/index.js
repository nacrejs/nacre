// Shared by the cases for create, run, doctor, entry and the stamp: temporary projects, fake
// platform packages, and stand-ins for the tools the command runs.
//
// The command runs as a child process, the way users run it. Its PATH holds only the stub
// directory, so it can't reach a real xcrun, adb or Gradle, and a tool left out of the stub
// directory is "not installed". HOME is a temporary directory, so nothing in the real home (an
// Android SDK, AVDs) is found either.
'use strict';

const { spawnSync } = require('node:child_process');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');

const CLI_DIR = path.resolve(__dirname, '..', '..');
const CLI = path.join(CLI_DIR, 'bin', 'nacre.js');
const CLI_VERSION = JSON.parse(fs.readFileSync(path.join(CLI_DIR, 'package.json'), 'utf8')).version;
const REPO = path.resolve(CLI_DIR, '..', '..');
const IOS_PKG = path.join(REPO, 'packages', 'ios');
const ANDROID_PKG = path.join(REPO, 'packages', 'android');
const MACOS_PKG = path.join(REPO, 'packages', 'macos');
const FAKE_HOST = path.join(__dirname, 'fake-host.js');
const STUB_TOOL = path.join(__dirname, 'stub-tool.js');

const tmp = (prefix) => fs.realpathSync(fs.mkdtempSync(path.join(os.tmpdir(), prefix)));

function write(file, content) {
  fs.mkdirSync(path.dirname(file), { recursive: true });
  fs.writeFileSync(file, content);
}

/** A shell script at file that runs the stub tool as tool */
function writeStub(file, tool) {
  write(file, '#!/bin/sh\nexec ' + JSON.stringify(process.execPath) + ' ' + JSON.stringify(STUB_TOOL) +
              ' ' + tool + ' "$@"\n');
  fs.chmodSync(file, 0o755);
}

/**
 * A fake @nacrejs/ios: the real manifest (with overrides) and host shell, an empty prebuilt
 * runtime, and a package.json with the given version. Copied, not linked, so a case can change it.
 */
function fakeIosPackage({ version = '1.0.0', manifest = {} } = {}) {
  const dir = tmp('nacre-cli-ios-pkg-');
  const real = JSON.parse(fs.readFileSync(path.join(IOS_PKG, 'nacre-ios.json'), 'utf8'));
  write(path.join(dir, 'nacre-ios.json'), JSON.stringify({ ...real, ...manifest }, null, 2));
  write(path.join(dir, 'package.json'), JSON.stringify({ name: '@nacrejs/ios', version }));
  fs.cpSync(path.join(IOS_PKG, 'template'), path.join(dir, 'template'), { recursive: true });
  write(path.join(dir, 'Nacre.xcframework', 'Info.plist'), '<plist/>\n');
  return dir;
}

function fakeMacosPackage({ version = '1.0.0', manifest = {} } = {}) {
  const dir = tmp('nacre-cli-macos-pkg-');
  const real = JSON.parse(fs.readFileSync(path.join(MACOS_PKG, 'nacre-macos.json'), 'utf8'));
  write(path.join(dir, 'nacre-macos.json'), JSON.stringify({ ...real, ...manifest }, null, 2));
  write(path.join(dir, 'package.json'), JSON.stringify({ name: '@nacrejs/macos', version }));
  fs.cpSync(path.join(MACOS_PKG, 'template'), path.join(dir, 'template'), { recursive: true });
  write(path.join(dir, 'Nacre.xcframework', 'Info.plist'), '<plist/>\n');
  return dir;
}

/**
 * A fake @nacrejs/android: the real manifest (with overrides) and template, except that gradlew is
 * the stub, plus an empty prebuilt runtime in maven/ at the manifest's version.
 */
function fakeAndroidPackage({ version = '1.0.0', manifest = {} } = {}) {
  const dir = tmp('nacre-cli-android-pkg-');
  const real = JSON.parse(fs.readFileSync(path.join(ANDROID_PKG, 'nacre-android.json'), 'utf8'));
  const merged = { ...real, ...manifest };
  write(path.join(dir, 'nacre-android.json'), JSON.stringify(merged, null, 2));
  write(path.join(dir, 'package.json'), JSON.stringify({ name: '@nacrejs/android', version }));
  fs.cpSync(path.join(ANDROID_PKG, 'template'), path.join(dir, 'template'), { recursive: true });
  writeStub(path.join(dir, 'template', 'gradlew'), 'gradlew');
  const runtime = path.join(dir, 'maven', 'nacre', 'runtime', merged.runtimeVersion);
  for (const ext of ['aar', 'pom', 'module']) write(path.join(runtime, 'runtime-' + merged.runtimeVersion + '.' + ext), ext);
  return dir;
}

/**
 * A fake capability package (iOS) or native module package (Android), copied into the project's
 * node_modules. Returns its directory.
 */
function fakeCapability(projectDir, name, { platform = 'ios', version = '1.0.0', runtimeVersion } = {}) {
  const dir = path.join(projectDir, 'node_modules', ...name.split('/'));
  write(path.join(dir, 'package.json'), JSON.stringify({ name, version }));
  if (platform === 'ios' || platform === 'macos') {
    write(path.join(dir, 'nacre-' + platform + '.json'), JSON.stringify({
      capability: 'fake', xcframework: 'NacreFake.xcframework',
      requires: { runtimeVersion: runtimeVersion || '0.1.0' },
    }));
    write(path.join(dir, 'NacreFake.xcframework', 'Info.plist'), '<plist/>\n');
  } else {
    write(path.join(dir, 'nacre-android.json'), JSON.stringify({
      capability: 'fake', dependency: 'com.example:fake:' + version,
      requires: { runtimeVersion },
    }));
  }
  const pkgPath = path.join(projectDir, 'package.json');
  const pkg = JSON.parse(fs.readFileSync(pkgPath, 'utf8'));
  pkg.dependencies = { ...(pkg.dependencies || {}), [name]: version };
  fs.writeFileSync(pkgPath, JSON.stringify(pkg));
  return dir;
}

const IOS_CONFIG = { platform: 'ios', name: 'Shop', bundleId: 'com.example.shop' };
const ANDROID_CONFIG = { platform: 'android', name: 'Shop', applicationId: 'com.example.shop' };
const MACOS_CONFIG = { platform: 'macos', name: 'Shop', bundleId: 'com.example.shop' };

/**
 * A project in a new temporary directory.
 * @param {object} options
 * @param {'ios' | 'android' | 'macos'} options.platform
 * @param {object} [options.config] laid over the minimal config of that platform
 * @param {Record<string, string | Buffer>} [options.files] extra files (relative path -> content);
 *   main.js is written unless given here (null leaves it out)
 * @param {string} [options.pkg] the platform package to install (linked); defaults to a new fake one
 */
function makeProject({ platform, config = {}, files = {}, pkg } = {}) {
  const dir = tmp('nacre-cli-project-');
  const base = platform === 'ios' ? IOS_CONFIG : platform === 'macos' ? MACOS_CONFIG : ANDROID_CONFIG;
  write(path.join(dir, 'nacre.config.json'), JSON.stringify({ ...base, ...config }));
  write(path.join(dir, 'package.json'), JSON.stringify({ name: 'shop', private: true }));
  const all = { 'main.js': "console.log('hello');\n", ...files };
  for (const [file, content] of Object.entries(all)) {
    if (content !== null) write(path.join(dir, file), content);
  }
  const at = path.join(dir, 'node_modules', '@nacrejs', platform);
  fs.mkdirSync(path.dirname(at), { recursive: true });
  const target = pkg || (platform === 'ios' ? fakeIosPackage() : platform === 'macos' ? fakeMacosPackage() : fakeAndroidPackage());
  fs.symlinkSync(target, at, 'dir');
  return dir;
}

const IOS_TOOLS = ['xcrun', 'xcodebuild', 'xcodegen', 'xcode-select', 'sysctl', 'open'];

/**
 * A stub directory for one case.
 * @param {object} state what the tools answer (see stub-tool.js)
 * @param {object} [options]
 * @param {string[]} [options.tools] tools on PATH (default: the iOS ones)
 * @param {boolean | { platforms?: string[], ndk?: string[], adb?: boolean, emulator?: boolean }} [options.sdk]
 *   create a fake Android SDK (ANDROID_HOME) with adb and emulator in it
 */
function stubs(state = {}, { tools = IOS_TOOLS, sdk = false } = {}) {
  const dir = tmp('nacre-cli-stubs-');
  const bin = path.join(dir, 'bin');
  fs.mkdirSync(bin);
  for (const tool of tools) writeStub(path.join(bin, tool), tool);
  write(path.join(dir, 'state.json'), JSON.stringify(state));
  write(path.join(dir, 'log.jsonl'), '');
  const home = path.join(dir, 'home');
  fs.mkdirSync(home);
  const env = { PATH: bin, HOME: home, NACRE_STUB_DIR: dir, ANDROID_AVD_HOME: path.join(dir, 'avd') };
  fs.mkdirSync(env.ANDROID_AVD_HOME);
  if (sdk) {
    const options = sdk === true ? {} : sdk;
    const root = path.join(dir, 'sdk');
    if (options.adb !== false) writeStub(path.join(root, 'platform-tools', 'adb'), 'adb');
    if (options.emulator !== false) writeStub(path.join(root, 'emulator', 'emulator'), 'emulator');
    for (const platform of options.platforms || ['android-37.0']) fs.mkdirSync(path.join(root, 'platforms', platform), { recursive: true });
    for (const ndk of options.ndk || []) fs.mkdirSync(path.join(root, 'ndk', ndk), { recursive: true });
    fs.mkdirSync(root, { recursive: true });
    env.ANDROID_HOME = root;
  }
  // AVDs in the fixture also exist as files, the way the emulator keeps them
  for (const avd of state.avds || []) {
    const avdDir = path.join(env.ANDROID_AVD_HOME, avd.name + '.avd');
    write(path.join(env.ANDROID_AVD_HOME, avd.name + '.ini'),
          'avd.ini.encoding=UTF-8\npath=' + avdDir + '\ntarget=android-' + avd.sdk + '\n');
    write(path.join(avdDir, 'config.ini'),
          'abi.type=' + (avd.abi || 'arm64-v8a') + '\nhw.cpu.arch=' + ((avd.abi || 'arm64-v8a') === 'x86_64' ? 'x86_64' : 'arm64') +
          '\nimage.sysdir.1=system-images/android-' + avd.sdk + '/google_apis/' + (avd.abi || 'arm64-v8a') + '/\n');
  }
  return {
    dir,
    env,
    /** Every call, in order: { tool, args, cwd } */
    log: () => fs.readFileSync(path.join(dir, 'log.jsonl'), 'utf8').split('\n').filter(Boolean).map((line) => JSON.parse(line)),
    /** Calls of one tool, each as its arguments joined by spaces */
    calls: (tool) => fs.readFileSync(path.join(dir, 'log.jsonl'), 'utf8').split('\n').filter(Boolean)
      .map((line) => JSON.parse(line)).filter((call) => call.tool === tool).map((call) => call.args.join(' ')),
    state: () => JSON.parse(fs.readFileSync(path.join(dir, 'state.json'), 'utf8')),
  };
}

/**
 * Run the command.
 * @param {string[]} args
 * @param {{ cwd?: string, env?: object, host?: { platform?: string, arch?: string, node?: string } }} [options]
 *   env replaces the environment (PATH included), except that what a stub directory needs is
 *   passed through; host fakes the machine
 */
function nacre(args, { cwd, env, host } = {}) {
  const childEnv = env ? { ...env } : { ...process.env };
  const nodeArgs = [];
  if (host) {
    nodeArgs.push('-r', FAKE_HOST);
    if (host.platform) childEnv.NACRE_FAKE_PLATFORM = host.platform;
    if (host.arch) childEnv.NACRE_FAKE_ARCH = host.arch;
    if (host.node) childEnv.NACRE_FAKE_NODE = host.node;
  }
  const out = spawnSync(process.execPath, [...nodeArgs, CLI, ...args],
                        { cwd: cwd || process.cwd(), env: childEnv, encoding: 'utf8', timeout: 60000 });
  return { status: out.status, stdout: out.stdout || '', stderr: out.stderr || '' };
}

/** A minimal valid PNG of the given size (only the header: the command only reads the size) */
function pngHeader(width, height) {
  const buf = Buffer.alloc(33);
  Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]).copy(buf, 0);
  buf.writeUInt32BE(13, 8);
  buf.write('IHDR', 12, 'latin1');
  buf.writeUInt32BE(width, 16);
  buf.writeUInt32BE(height, 20);
  return buf;
}

module.exports = {
  CLI, CLI_DIR, CLI_VERSION, REPO, IOS_PKG, ANDROID_PKG, MACOS_PKG, IOS_CONFIG, ANDROID_CONFIG, MACOS_CONFIG,
  tmp, write, fakeIosPackage, fakeMacosPackage, fakeAndroidPackage, fakeCapability, makeProject, stubs, nacre, pngHeader,
};
