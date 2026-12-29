// nacre run on a macOS project: check Apple Silicon Mac, ensure macos/ is up to date, build with
// xcodebuild for platform=macOS,arch=arm64, and launch the app executable with its log streamed here.
'use strict';

const fs = require('fs');
const path = require('path');
const {
  fail, loadPlatformPackage, findEntry, copyIfChanged, projectState, staleReasons, stampRuntime,
  findExecutable, run: runTool, isArm64Host, shown,
} = require('./common.js');
const macos = require('./macos.js');

function checkHost() {
  if (process.platform !== 'darwin') fail('macOS app builds require macOS');
  if (!isArm64Host()) fail('Nacre macOS builds require an Apple Silicon Mac (arm64)');
}

function findXcodebuild() {
  const xcodebuild = findExecutable('xcodebuild') || '/usr/bin/xcodebuild';
  if (!fs.existsSync(xcodebuild)) fail('xcodebuild not found; install Xcode');
  return xcodebuild;
}

function run(projectDir, config, options) {
  checkHost();
  if (options && options.target !== undefined) {
    fail('--target is only supported for iOS and Android');
  }
  const { manifest } = loadPlatformPackage(projectDir, 'macos');
  if (!config.name || !config.bundleId) fail('nacre.config.json must have "name" and "bundleId"');
  const macosDir = path.join(projectDir, 'macos');
  const reasons = staleReasons(macosDir, 'macos',
    projectState(projectDir, 'macos', manifest.js.assets, { runtimeMode: stampRuntime(macosDir).runtime }));
  if (reasons.length > 0) {
    console.log('Generating macos/ (' + reasons.join('; ') + ')...');
    macos.generate(projectDir, config, { ...stampRuntime(macosDir), xcodegen: true, next: false });
  } else {
    const entry = findEntry(projectDir, config);
    const outfile = path.join(projectDir, manifest.js.outfile || path.join('macos', manifest.js.directory, 'main.js'));
    const copied = copyIfChanged(entry.file, outfile);
    console.log('macos/ is up to date' + (copied ? ' (updated ' + entry.given + ')' : ''));
  }

  const project = macos.xcodeProject(projectDir, config);
  const derivedData = path.join(macosDir, 'build');
  console.log('Building ' + shown(project) + '...');
  const build = runTool(findXcodebuild(), [
    '-project', project, '-scheme', 'App', '-configuration', 'Debug',
    '-derivedDataPath', derivedData,
    '-destination', 'platform=macOS,arch=arm64',
    'build',
  ], { stdio: 'inherit' });
  if (build.status !== 0) fail('xcodebuild failed (see the error above)');

  const productsDir = path.join(derivedData, 'Build', 'Products', 'Debug');
  let binary = path.join(productsDir, config.name + '.app', 'Contents', 'MacOS', config.name);
  if (!fs.existsSync(binary) && fs.existsSync(productsDir)) {
    const appDir = fs.readdirSync(productsDir).find((entry) => entry.endsWith('.app'));
    if (appDir) {
      const macOsDir = path.join(productsDir, appDir, 'Contents', 'MacOS');
      const exe = fs.existsSync(macOsDir) ? fs.readdirSync(macOsDir)[0] : null;
      if (exe) binary = path.join(macOsDir, exe);
    }
  }
  if (!fs.existsSync(binary)) fail('built app executable not found under ' + productsDir);

  console.log('Running ' + shown(binary) + ' (Ctrl+C to stop)...\n');
  const launched = runTool(binary, [], { stdio: 'inherit' });
  return launched.status === null ? 0 : launched.status;
}

module.exports = { run, checkHost };
