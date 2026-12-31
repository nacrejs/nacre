// Things shared by all platforms and commands: errors, reading nacre.config.json and its JS entry,
// copying, finding the platform package the project installed, the other platform's keys and files,
// the PNGs and colors icons and splash screens read, the stamp, and running other tools.
//
// A platform package (@nacrejs/ios, @nacrejs/android) contains the runtime, the host shell and a
// manifest (nacre-<platform>.json). The manifest is the contract between the platform package and
// this command, carrying a format version, manifestVersion: when the format changes, bump it; the
// command stops at a version it does not know instead of guessing.
'use strict';

const { spawnSync } = require('child_process');
const crypto = require('crypto');
const fs = require('fs');
const path = require('path');

// Manifest format versions this command understands
const MANIFEST_VERSION = 1;

const CLI_VERSION = JSON.parse(fs.readFileSync(path.join(__dirname, '..', 'package.json'), 'utf8')).version;
const PLATFORMS = ['ios', 'android', 'macos'];
const PLATFORM_NAMES = { ios: 'iOS', android: 'Android', macos: 'macOS' };

// An error to show the user as is: bin/nacre.js prints "nacre: <message>" and exits with 1. Thrown,
// not exited on the spot, so nacre doctor can catch what nacre generate would say and report it as
// one line of its own
class CliError extends Error {}

function fail(message) {
  throw new CliError(message);
}

function isPlainObject(value) {
  return value !== null && typeof value === 'object' && !Array.isArray(value);
}

function copyDir(from, to) {
  fs.mkdirSync(to, { recursive: true });
  for (const entry of fs.readdirSync(from, { withFileTypes: true })) {
    const a = path.join(from, entry.name);
    const b = path.join(to, entry.name);
    if (entry.isSymbolicLink()) fs.symlinkSync(fs.readlinkSync(a), b);
    else if (entry.isDirectory()) copyDir(a, b);
    else fs.copyFileSync(a, b);
  }
}

// The other platform's keys. With platform settings flattened to the top level, the easiest mistake
// is writing the other platform's key (bundleId in an Android project). Recognized ones are errors
// in both directions, saying what it is called on this platform; other unknown keys are still
// ignored
const OTHER_PLATFORM_KEYS = {
  // iOS keys in an Android project
  android: {
    owner: 'an iOS key',
    keys: {
      bundleId: 'the package name is "applicationId"',
      version: 'the version shown to users is "versionName"',
      buildNumber: 'the build number is "versionCode", an integer',
      deploymentTarget: 'the lowest supported system is "minSdk", an API level',
      orientations: 'the orientation is "screenOrientation", one value',
      infoPlist: 'there is no Info.plist; permissions go in "permissions"',
      entitlements: 'there are no entitlements',
    },
  },
  // Android keys in an iOS project
  ios: {
    owner: 'an Android key',
    keys: {
      applicationId: 'the bundle identifier is "bundleId"',
      versionName: 'the version shown to users is "version"',
      versionCode: 'the build number is "buildNumber", a string',
      minSdk: 'the lowest supported system is "deploymentTarget", an iOS version such as "18.0"',
      screenOrientation: 'the allowed orientations are "orientations", a list',
      permissions: 'there is no permission list; usage descriptions for permissions go in "infoPlist"',
      cleartextDomains: 'plain HTTP is allowed per domain with NSAppTransportSecurity in "infoPlist"',
      iconBackground: 'the app icon is one picture, icon.png or icon.icon, with no separate background',
    },
  },
  // iOS/Android-only keys in a macOS project
  macos: {
    owner: 'not used on macOS',
    keys: {
      applicationId: 'the bundle identifier is "bundleId"',
      versionName: 'the version shown to users is "version"',
      versionCode: 'the build number is "buildNumber", a string',
      minSdk: 'the lowest supported system is "deploymentTarget", a macOS version such as "14.0"',
      screenOrientation: 'macOS windows do not use "screenOrientation"',
      orientations: 'macOS windows do not use "orientations"',
      launchScreen: 'macOS apps do not use "launchScreen"',
      permissions: 'there is no permission list; usage descriptions for permissions go in "infoPlist"',
      cleartextDomains: 'plain HTTP is allowed per domain with NSAppTransportSecurity in "infoPlist"',
      iconBackground: 'the app icon is one picture, icon.png or icon.icon, with no separate background',
    },
  },
};
function checkOtherPlatformKeys(config) {
  const { owner, keys } = OTHER_PLATFORM_KEYS[config.platform];
  for (const [key, hint] of Object.entries(keys)) {
    if (config[key] !== undefined) {
      fail('"' + key + '" is ' + owner + '; on ' + PLATFORM_NAMES[config.platform] + ' ' + hint);
    }
  }
}

// The other platform's icon and splash screen files (the ones with conventional names in the
// project root). As with keys, errors in both directions, saying what this platform expects. File
// names are compared exactly (listing the actual names in the directory, since the macOS file
// system is case-insensitive by default), same as when finding the icon
const ANDROID_ICON_HINT = 'the app icon has layers: icon-foreground.png (432×432) and optionally ' +
                          'icon-background.png or "iconBackground"';
const IOS_ICON_HINT = 'the app icon is icon.png (1024×1024) or icon.icon';
const OTHER_PLATFORM_FILES = {
  android: {
    owner: 'an iOS file',
    files: {
      'icon.png': ANDROID_ICON_HINT,
      'icon.icon': ANDROID_ICON_HINT,
      'launch.storyboard': 'the launch screen is "launchScreen" for the background and launch.png ' +
                           '(1152×1152) for the image',
    },
  },
  ios: {
    owner: 'an Android file',
    files: {
      'icon-foreground.png': IOS_ICON_HINT,
      'icon-background.png': IOS_ICON_HINT,
      'icon-monochrome.png': IOS_ICON_HINT,
    },
  },
  macos: {
    owner: 'an iOS/Android file',
    files: {
      'icon-foreground.png': IOS_ICON_HINT,
      'icon-background.png': IOS_ICON_HINT,
      'icon-monochrome.png': IOS_ICON_HINT,
      'launch.png': 'macOS apps do not have a launch screen image',
      'launch.storyboard': 'macOS apps do not have a launch storyboard',
    },
  },
};

function checkOtherPlatformFiles(projectDir, config) {
  const { owner, files } = OTHER_PLATFORM_FILES[config.platform];
  const names = fs.readdirSync(projectDir);
  for (const [file, hint] of Object.entries(files)) {
    if (names.includes(file)) {
      fail(file + ' is ' + owner + '; on ' + PLATFORM_NAMES[config.platform] + ' ' + hint);
    }
  }
}

// ---- Shared by icon and splash screen ----

// Width and height of a PNG, null if not a PNG. A PNG starts with an 8-byte signature, immediately
// followed by the first chunk, which is always IHDR, starting with width and height as two 32-bit
// integers
function pngSize(file) {
  const head = Buffer.alloc(24);
  const fd = fs.openSync(file, 'r');
  const read = fs.readSync(fd, head, 0, 24, 0);
  fs.closeSync(fd);
  const signature = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);
  if (read < 24 || !head.subarray(0, 8).equals(signature) ||
      head.toString('latin1', 12, 16) !== 'IHDR') {
    return null;
  }
  return { width: head.readUInt32BE(16), height: head.readUInt32BE(20) };
}

// A color: # plus 6 or 3 hex digits, case-insensitive. Returns [red, green, blue], 0-255; null if
// unrecognized. Runtime colors also accept 4 or 8 digits (with alpha) and color names; these are
// not accepted here: nothing can show through behind a splash screen or icon background
function parseColor(value) {
  if (typeof value !== 'string' || !/^#([0-9a-f]{3}|[0-9a-f]{6})$/i.test(value)) return null;
  const hex = value.length === 4 ? value.slice(1).replace(/./g, '$&$&') : value.slice(1);
  return [0, 2, 4].map((at) => parseInt(hex.slice(at, at + 2), 16));
}

// The splash screen background color in the config (launchScreen), written the same way on both
// platforms. Returns { light, dark }; dark null means both appearances use the same color; null if
// not written.
//
// Unrecognized values also return null, treated as not written, without error: the wrong result is
// visible on screen (the background is the system default), so generation does not block it. Only
// two forms are recognized: one color, or an object whose light and dark are both colors (extra
// keys are ignored)
function readLaunchColor(config) {
  const value = config.launchScreen;
  if (typeof value === 'string') {
    const light = parseColor(value);
    return light === null ? null : { light, dark: null };
  }
  if (!isPlainObject(value)) return null;
  const light = parseColor(value.light);
  const dark = parseColor(value.dark);
  return light === null || dark === null ? null : { light, dark };
}

// Languages the app supports. The first is the default language. Written the same way on both
// platforms (BCP 47: en, zh-Hans, pt-BR), and each converts it to its own form: localization
// directories on iOS (why iOS has to declare them is explained where ios.js uses it), resource
// qualifiers on Android (android.js)
function readLanguages(config) {
  if (config.languages === undefined) return [];
  const list = config.languages;
  if (!Array.isArray(list) || list.length === 0 || !list.every((item) => typeof item === 'string')) {
    fail('languages must be a list of language codes, the first one being the default, e.g. ["en", "zh-Hans"]');
  }
  for (const code of list) {
    // Language code: like en, zh-Hans, pt-BR. Only the format is checked; whether the language is
    // known is up to the system
    if (!/^[A-Za-z]{2,3}(-[A-Za-z0-9]{2,8})*$/.test(code)) {
      fail('languages: ' + JSON.stringify(code) + ' does not look like a language code (e.g. en, zh-Hans, pt-BR)');
    }
    if (list.indexOf(code) !== list.lastIndexOf(code)) {
      fail('languages: ' + code + ' is listed twice');
    }
  }
  return list;
}

// Whether a value is "text written per language": an object, all values strings, at least one key a
// declared language. An object with no language among its keys is an ordinary dictionary (like
// NSAppTransportSecurity). If so, returns { the default language's text, per-language texts },
// checking three kinds of mistakes along the way
function localized(value, languages, where) {
  if (!isPlainObject(value)) return null;
  const keys = Object.keys(value);
  const allText = keys.length > 0 && keys.every((key) => typeof value[key] === 'string');
  if (!allText) return null;
  if (languages.length === 0) {
    // No language declared. If it looks like per-language text (all keys look like language codes),
    // report an error so it is not silently written into Info.plist as a dictionary
    const looksLocalized = keys.every((key) => /^[a-z]{2,3}(-[A-Za-z0-9]{2,8})*$/.test(key));
    if (looksLocalized) {
      fail(where + ' is written per language, but the app does not declare its languages. Add languages, e.g. ' +
           JSON.stringify(keys));
    }
    return null;
  }
  if (!keys.some((key) => languages.includes(key))) return null;
  const unknown = keys.filter((key) => !languages.includes(key));
  if (unknown.length > 0) {
    fail(where + ': ' + unknown.join(', ') + ' is not in languages (' +
         languages.join(', ') + '). Is the language code misspelled, or missing from languages?');
  }
  const fallback = value[languages[0]];
  if (fallback === undefined || fallback.trim() === '') {
    fail(where + ' has no text for the default language ' + languages[0]);
  }
  return { fallback, byLanguage: value };
}

// Find an installed package the way Node finds modules: walk up from fromDir looking for
// node_modules/<package name>; the nearest wins, null if none. Also works when npm or yarn
// workspaces hoist dependencies to a parent directory. Symlinks are not resolved: the returned path
// is the one in node_modules, which is what the generated project records, so moving the whole
// project does not break it
function findPackage(fromDir, name) {
  let dir = path.resolve(fromDir);
  for (;;) {
    const candidate = path.join(dir, 'node_modules', ...name.split('/'));
    if (fs.existsSync(candidate)) return candidate;
    const parent = path.dirname(dir);
    if (parent === dir) return null;
    dir = parent;
  }
}

// The real location of a path (symlinks resolved). If the path does not exist yet, resolve the part
// that exists and append the rest
function realLocation(p) {
  const rest = [];
  let at = path.resolve(p);
  while (!fs.existsSync(at)) {
    rest.unshift(path.basename(at));
    const parent = path.dirname(at);
    if (parent === at) break;
    at = parent;
  }
  return path.join(fs.realpathSync(at), ...rest);
}

// Relative path (slash-separated) written into the generated project: from fromDir to to. Gradle
// and XcodeGen both resolve it from the real location of fromDir, so when the literally computed
// path resolves to the wrong real location (passing through a symlink, e.g. macOS's /var links to
// /private/var, so counting up literally ends shallower than the real location), compute from both
// real locations instead
function relativePath(fromDir, to) {
  const literal = path.relative(fromDir, to);
  const fromReal = realLocation(fromDir);
  const target = realLocation(to);
  const chosen = realLocation(path.resolve(fromReal, literal)) === target ? literal : path.relative(fromReal, target);
  return chosen.split(path.sep).join('/');
}

// Find the @nacrejs/<platform> the project installed and read its manifest. Read only, writes
// nothing
function loadPlatformPackage(projectDir, platform) {
  const name = '@nacrejs/' + platform;
  const dir = findPackage(projectDir, name) || path.join(projectDir, 'node_modules', '@nacrejs', platform);
  const manifestPath = path.join(dir, 'nacre-' + platform + '.json');
  if (!fs.existsSync(manifestPath)) {
    fail(name + ' is not installed in ' + projectDir +
         '. It holds the runtime and the app shell this command puts into ' + platform + '/. Run: npm install ' + name);
  }
  const manifest = JSON.parse(fs.readFileSync(manifestPath, 'utf8'));
  if (manifest.manifestVersion !== MANIFEST_VERSION) {
    fail('the installed ' + name + ' uses manifest version ' +
         (manifest.manifestVersion === undefined ? '(none)' : JSON.stringify(manifest.manifestVersion)) +
         ', but this @nacrejs/cli reads manifest version ' + MANIFEST_VERSION +
         '. Update @nacrejs/cli and ' + name + ' so that they match');
  }
  return { dir, manifest };
}

// ---- nacre.config.json ----

// Read nacre.config.json and check platform. **Before touching any file**: if the platform is
// wrong, nothing after matters
function readConfig(projectDir) {
  const configPath = path.join(projectDir, 'nacre.config.json');
  if (!fs.existsSync(configPath)) {
    fail('cannot find ' + configPath + '. Is ' + projectDir + ' a Nacre project? nacre create <dir> makes one');
  }
  let config;
  try {
    config = JSON.parse(fs.readFileSync(configPath, 'utf8'));
  } catch (err) {
    fail('nacre.config.json is not valid JSON: ' + err.message);
  }
  if (!isPlainObject(config)) fail('nacre.config.json must be an object');
  // Old form: platform settings wrapped in "ios". Explain how to fix it, naming the keys to move
  const nested = isPlainObject(config.ios) ? Object.keys(config.ios) : [];
  const moveKeys = 'move the keys inside "ios"' + (nested.length > 0 ? ' (' + nested.join(', ') + ')' : '') +
                   ' to the top level';
  if (config.platform === undefined) {
    fail('nacre.config.json needs "platform": "ios", "android", or "macos"; a project targets one platform' +
         (config.ios !== undefined ? '. The "ios" section is gone: add "platform": "ios" and ' + moveKeys : ''));
  }
  if (!PLATFORMS.includes(config.platform)) {
    fail('"platform" in nacre.config.json must be "ios", "android", or "macos"; got ' + JSON.stringify(config.platform));
  }
  if (config.ios !== undefined) {
    fail('"ios" in nacre.config.json is no longer a section: ' + moveKeys + ', next to "platform"');
  }
  checkOtherPlatformKeys(config);
  checkOtherPlatformFiles(projectDir, config);
  return config;
}

// ---- The JS entry ----
//
// The project hands the command one JS file, ready to run: main.js in the project root, or the file
// "entry" in nacre.config.json names (where a bundler writes, such as dist/main.js). It is copied
// into the generated project as is: the command does not bundle and does not look inside it.

const DEFAULT_ENTRY = 'main.js';

// The entry's path as written and its full path. Checks the path itself; findEntry also checks the
// file is there
function readEntry(projectDir, config) {
  const given = config.entry === undefined ? DEFAULT_ENTRY : config.entry;
  if (typeof given !== 'string' || given.trim() === '') {
    fail('"entry" in nacre.config.json must be a non-empty string, the path of your JS file in the project, ' +
         'such as "dist/main.js"; got ' + JSON.stringify(given));
  }
  const normalized = path.posix.normalize(given.replace(/\\/g, '/'));
  if (path.isAbsolute(given) || path.posix.isAbsolute(normalized) || /^[A-Za-z]:/.test(given) ||
      normalized === '..' || normalized.startsWith('../') || normalized === '.') {
    fail('"entry" in nacre.config.json must be inside the project, relative to nacre.config.json; got ' +
         JSON.stringify(given));
  }
  // The generated directory is deleted and generated again at will: a bundle written there would be
  // lost, and would be copied onto itself. The other platform's directory is just a directory here
  const generated = config.platform + '/';
  if ((normalized + '/').toLowerCase().startsWith(generated)) {
    fail('"entry" in nacre.config.json points into ' + generated + ', which nacre generates and may delete; ' +
         'have your bundler write somewhere else in the project, such as dist/main.js; got ' + JSON.stringify(given));
  }
  return { given, file: path.join(projectDir, ...normalized.split('/')) };
}

function findEntry(projectDir, config) {
  const entry = readEntry(projectDir, config);
  if (!fs.existsSync(entry.file) || !fs.statSync(entry.file).isFile()) {
    fail('cannot find JS entry ' + entry.given + ' in ' + projectDir +
         (config.entry === undefined
           ? '. Write your app in main.js, or set "entry" in nacre.config.json to the file your bundler writes'
           : '. Run your bundler first, or fix "entry" in nacre.config.json'));
  }
  return entry;
}

// Copy a file unless the target already has the same bytes. Leaving an unchanged file alone keeps
// its modification time, so Xcode and Gradle see nothing to rebuild. Returns whether it copied
function copyIfChanged(from, to) {
  const content = fs.readFileSync(from);
  if (fs.existsSync(to) && fs.readFileSync(to).equals(content)) return false;
  fs.mkdirSync(path.dirname(to), { recursive: true });
  fs.writeFileSync(to, content);
  return true;
}

// ---- The stamp ----
//
// <platform>/.nacre-stamp.json records what the generated directory was made from, so nacre run
// can tell whether to generate again or only copy the JS entry. Written last by generate (after
// XcodeGen on iOS), and removed before generate starts writing: a generation that fails halfway
// leaves no stamp, and the next run generates again.
//
// What counts is what is installed (the package's own package.json and manifest in node_modules),
// not what the project's package.json asks for. The icon, launch screen and assets/ files count by
// size and modification time; the JS entry does not count at all.

const STAMP = '.nacre-stamp.json';
const sha256 = (data) => crypto.createHash('sha256').update(data).digest('hex');

// The files in the project root that become the icon or the launch screen, on either platform (the
// other platform's are errors when generating, and generating again is how that error shows)
const ICON_LAUNCH_FILES = [
  'icon.png', 'icon.icon', 'launch.png', 'launch.storyboard',
  'icon-foreground.png', 'icon-background.png', 'icon-monochrome.png',
];

// Size and modification time of each file under at, keyed by its path relative to the project
function fileStates(projectDir, at, into) {
  const full = path.join(projectDir, at);
  if (!fs.existsSync(full)) return into;
  const stat = fs.statSync(full);
  if (stat.isDirectory()) {
    for (const name of fs.readdirSync(full).sort()) fileStates(projectDir, at + '/' + name, into);
  } else {
    into[at] = stat.size + ':' + Math.round(stat.mtimeMs);
  }
  return into;
}

function readPackageManifest(realDir, platform) {
  const manifestPath = path.join(realDir, 'nacre-' + platform + '.json');
  if (!fs.existsSync(manifestPath)) return { raw: null, manifest: null };
  const raw = fs.readFileSync(manifestPath);
  try {
    return { raw, manifest: JSON.parse(raw.toString('utf8')) };
  } catch {
    return { raw, manifest: null };
  }
}

function iosArtifactStates(realDir, manifest, includeMain = true) {
  const artifacts = {};
  if (!isPlainObject(manifest)) return artifacts;
  const candidates = [
    ...(includeMain ? [manifest.xcframework] : []),
    ...(Array.isArray(manifest.vendoredFrameworks) ? manifest.vendoredFrameworks : []),
  ];
  for (const rel of candidates.filter((v) => typeof v === 'string' && v !== '').sort()) {
    if (path.isAbsolute(rel)) continue;
    const normalized = path.relative(realDir, path.resolve(realDir, rel));
    if (normalized === '' || normalized === '..' || normalized.startsWith('..' + path.sep)) continue;
    fileStates(realDir, rel, artifacts);
  }
  return artifacts;
}

// An installed package as the stamp records it: its version, manifest hash, and any prebuilt
// native artifact metadata (file sizes and mtimes) so local rebuilds trigger regeneration.
// null when it is listed but not installed
function packageState(dir, platform, { runtimeMode = 'framework', isOwn = false, preloaded } = {}) {
  if (dir === null) return null;
  const realDir = fs.realpathSync(dir);
  const pkgJson = path.join(realDir, 'package.json');
  const { raw, manifest } = preloaded || readPackageManifest(realDir, platform);
  const state = {
    version: fs.existsSync(pkgJson) ? JSON.parse(fs.readFileSync(pkgJson, 'utf8')).version || null : null,
    manifest: raw === null ? null : sha256(raw),
  };
  if (platform === 'ios' || platform === 'macos') {
    const includeMain = runtimeMode !== 'source' || (!isOwn && manifest !== null && manifest.target === undefined);
    state.artifacts = iosArtifactStates(realDir, manifest, includeMain);
  }
  return state;
}

// What the project looks like now, in the stamp's terms
function projectState(projectDir, platform, assetsDir, { runtimeMode = 'framework' } = {}) {
  const packages = {};
  const own = '@nacrejs/' + platform;
  packages[own] = packageState(findPackage(projectDir, own), platform, { runtimeMode, isOwn: true });
  // Capability (native module) packages: the project's direct dependencies whose manifest for this
  // platform says capability
  const pkgPath = path.join(projectDir, 'package.json');
  const pkg = fs.existsSync(pkgPath) ? JSON.parse(fs.readFileSync(pkgPath, 'utf8')) : {};
  for (const name of Object.keys({ ...(pkg.dependencies || {}), ...(pkg.devDependencies || {}) }).sort()) {
    if (name === own) continue;
    const dir = findPackage(projectDir, name);
    if (dir === null) {
      packages[name] = null;
      continue;
    }
    const realDir = fs.realpathSync(dir);
    const preloaded = readPackageManifest(realDir, platform);
    if (preloaded.raw === null) continue;
    if (preloaded.manifest === null || preloaded.manifest.capability !== undefined) {
      packages[name] = packageState(realDir, platform, { runtimeMode, preloaded });
    }
  }
  const files = {};
  for (const name of ICON_LAUNCH_FILES) fileStates(projectDir, name, files);
  fileStates(projectDir, assetsDir, files);
  if (platform === 'android') {
    try {
      const parsed = JSON.parse(fs.readFileSync(path.join(projectDir, 'nacre.config.json'), 'utf8'));
      if (isPlainObject(parsed) && isPlainObject(parsed.appFiles)) {
        for (const srcRel of Object.values(parsed.appFiles)) {
          if (typeof srcRel === 'string' && srcRel.trim() !== '') fileStates(projectDir, srcRel, files);
        }
      }
    } catch {
      // Malformed config will fail readConfig shortly
    }
  }
  return { config: sha256(fs.readFileSync(path.join(projectDir, 'nacre.config.json'))), packages, files };
}

function resolveDeploymentTarget(config, manifest, fallback) {
  if (config && config.deploymentTarget !== undefined) {
    if (typeof config.deploymentTarget !== 'string' || !/^\d+(?:\.\d+)*$/.test(config.deploymentTarget)) {
      fail('"deploymentTarget" in nacre.config.json must be a version string such as "18.0"; got ' +
           JSON.stringify(config.deploymentTarget));
    }
  }
  const minimum = (config && config.deploymentTarget) || (manifest && manifest.deploymentTarget) || fallback;
  return { minimum, lowest: minimum.replace(/\.0$/, '') };
}

function writeStamp(generatedDir, platform, runtime, state) {
  const stamp = { platform, cli: CLI_VERSION, runtime, ...state };
  fs.writeFileSync(path.join(generatedDir, STAMP), JSON.stringify(stamp, null, 2) + '\n');
}

function removeStamp(generatedDir) {
  fs.rmSync(path.join(generatedDir, STAMP), { force: true });
}

// The stamp in the generated directory, null if there is none or it cannot be read
function readStamp(generatedDir) {
  try {
    const stamp = JSON.parse(fs.readFileSync(path.join(generatedDir, STAMP), 'utf8'));
    return isPlainObject(stamp) ? stamp : null;
  } catch {
    return null;
  }
}

// Why the generated directory has to be generated again: an empty list when it is up to date
function staleReasons(generatedDir, platform, state) {
  if (!fs.existsSync(generatedDir)) return ['not generated yet'];
  const stamp = readStamp(generatedDir);
  if (stamp === null) {
    return [fs.existsSync(path.join(generatedDir, STAMP)) ? STAMP + ' cannot be read' : 'no ' + STAMP];
  }
  if (stamp.platform !== platform) return ['generated for another platform'];
  const reasons = [];
  if (stamp.cli !== CLI_VERSION) reasons.push('generated by @nacrejs/cli ' + stamp.cli);
  if (stamp.config !== state.config) reasons.push('nacre.config.json changed');
  const before = isPlainObject(stamp.packages) ? stamp.packages : {};
  for (const name of new Set([...Object.keys(before), ...Object.keys(state.packages)])) {
    if (!(name in state.packages)) reasons.push(name + ' removed');
    else if (!(name in before)) reasons.push(name + ' added');
    else if (JSON.stringify(before[name]) !== JSON.stringify(state.packages[name])) reasons.push(name + ' changed');
  }
  const filesBefore = isPlainObject(stamp.files) ? stamp.files : {};
  const changed = new Set();
  for (const file of new Set([...Object.keys(filesBefore), ...Object.keys(state.files)])) {
    if (filesBefore[file] !== state.files[file]) changed.add(file.split('/')[0]);
  }
  for (const top of changed) {
    reasons.push(ICON_LAUNCH_FILES.includes(top) ? top + ' changed' : top + '/ changed');
  }
  return reasons;
}

// The runtime mode the last generation used, to generate again the same way; framework when unknown
function stampRuntime(generatedDir) {
  const stamp = readStamp(generatedDir);
  const runtime = stamp && isPlainObject(stamp.runtime) ? stamp.runtime : {};
  return runtime.mode === 'source'
    ? { runtime: 'source', runtimePath: typeof runtime.path === 'string' ? runtime.path : null }
    : { runtime: 'framework', runtimePath: null };
}

// ---- Running other tools ----

// The full path of an executable on PATH, null if there is none
function findExecutable(name) {
  const exts = process.platform === 'win32' ? ['.exe', '.cmd', '.bat', ''] : [''];
  for (const dir of (process.env.PATH || '').split(path.delimiter)) {
    if (!dir) continue;
    for (const ext of exts) {
      const file = path.join(dir, name + ext);
      try {
        if (fs.statSync(file).isFile()) {
          fs.accessSync(file, fs.constants.X_OK);
          return file;
        }
      } catch {
        // Not here
      }
    }
  }
  return null;
}

// Run a tool and wait for it. stdio 'inherit' shows its output as it comes; the default captures it.
// Returns { status, stdout, stderr }, status null when it could not be started
function run(command, args, options = {}) {
  const out = spawnSync(command, args, { encoding: 'utf8', maxBuffer: 64 * 1024 * 1024, ...options });
  return { status: out.error ? null : out.status, stdout: out.stdout || '', stderr: out.stderr || '' };
}

// Whether the computer is arm64. Node may itself run as x64 under Rosetta on an Apple Silicon Mac,
// so on a Mac sysctl says what the hardware is
function isArm64Host() {
  if (process.arch === 'arm64') return true;
  if (process.platform !== 'darwin') return false;
  const sysctl = findExecutable('sysctl') || '/usr/sbin/sysctl';
  return run(sysctl, ['-n', 'hw.optional.arm64']).stdout.trim() === '1';
}

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

// Whether someone is at a terminal to answer a question
const interactive = () => Boolean(process.stdin.isTTY && process.stdout.isTTY);

// Ask to pick one of items (strings) by number; the first is the default. Only when interactive()
async function choose(question, items) {
  const readline = require('readline');
  console.log(question);
  items.forEach((item, index) => console.log('  ' + (index + 1) + ') ' + item));
  const rl = readline.createInterface({ input: process.stdin, output: process.stdout });
  try {
    for (;;) {
      const answer = (await new Promise((resolve) => rl.question('Pick a number [1]: ', resolve))).trim();
      if (answer === '') return 0;
      const n = Number(answer);
      if (Number.isInteger(n) && n >= 1 && n <= items.length) return n - 1;
    }
  } finally {
    rl.close();
  }
}

// A path to show the user: relative to the current directory when that reads better
function shown(p) {
  const relative = path.relative(process.cwd(), p);
  return relative === '' ? '.' : relative.startsWith('..') ? p : relative;
}

module.exports = {
  MANIFEST_VERSION, CLI_VERSION, PLATFORMS, PLATFORM_NAMES, CliError, fail, isPlainObject, copyDir,
  checkOtherPlatformKeys, checkOtherPlatformFiles, loadPlatformPackage, pngSize, parseColor, readLaunchColor,
  readLanguages, localized, findPackage, relativePath, readConfig, readEntry, findEntry, copyIfChanged,
  iosArtifactStates, projectState, writeStamp, removeStamp, readStamp, staleReasons, stampRuntime,
  resolveDeploymentTarget, findExecutable, run, isArm64Host, sleep,
  interactive, choose, shown,
};
