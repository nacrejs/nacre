// Generate the macOS project: when platform in nacre.config.json is "macos", bin/nacre.js hands off
// here. The generated macos/ directory can be deleted and regenerated at any time.
'use strict';

const fs = require('fs');
const path = require('path');
const {
  fail, isPlainObject, copyDir, loadPlatformPackage, readLanguages, localized, findPackage, relativePath,
  findEntry, copyIfChanged, projectState, writeStamp, removeStamp, resolveDeploymentTarget, findExecutable, run, shown,
} = require('./common.js');
const { isValidBundleId } = require('./ios.js');
const { ICON_NAME, findIcon, writeIcon } = require('./macos-icon.js');

let MACOS_PKG = null;
let MANIFEST = null;

function moduleNameFor(name) {
  let id = name.replace(/[^A-Za-z0-9_]/g, '');
  if (id === '' || /^[0-9]/.test(id)) id = 'App' + id;
  return id === MANIFEST.moduleName ? id + 'App' : id;
}

function yamlValue(value) {
  if (Array.isArray(value)) {
    return '[' + value.map((item) => JSON.stringify(String(item))).join(', ') + ']';
  }
  return JSON.stringify(String(value));
}

function settingsBlock(settings, indent) {
  return Object.entries(settings || {})
    .filter(([key]) => key !== '//')
    .map(([key, value]) => indent + key + ': ' + yamlValue(value))
    .join('\n');
}

function isStaticXcframework(dir) {
  for (const slice of fs.readdirSync(dir, { withFileTypes: true })) {
    if (!slice.isDirectory()) continue;
    for (const entry of fs.readdirSync(path.join(dir, slice.name), { withFileTypes: true })) {
      if (entry.name.endsWith('.a')) return true;
      if (!entry.isDirectory() || !entry.name.endsWith('.framework')) continue;
      const binary = path.join(dir, slice.name, entry.name, path.basename(entry.name, '.framework'));
      if (!fs.existsSync(binary) || !fs.statSync(binary).isFile()) continue;
      const head = Buffer.alloc(8);
      const fd = fs.openSync(binary, 'r');
      fs.readSync(fd, head, 0, 8, 0);
      fs.closeSync(fd);
      if (head.toString('latin1') === '!<arch>\n') return true;
    }
  }
  return false;
}

function readVendoredFrameworks(name, dir, list) {
  if (list === undefined) return [];
  const where = name + ': vendoredFrameworks in nacre-macos.json';
  if (!Array.isArray(list) || !list.every((item) => typeof item === 'string' && item !== '')) {
    fail(where + ' must be a list of paths to .xcframework directories inside the package');
  }
  return list.map((item) => {
    if (!item.endsWith('.xcframework')) {
      fail(where + ': ' + item + ' is not an .xcframework');
    }
    const full = path.resolve(dir, item);
    if (path.isAbsolute(item) || path.relative(dir, full).startsWith('..')) {
      fail(where + ': ' + item + ' points outside the package');
    }
    if (!fs.existsSync(full) || !fs.statSync(full).isDirectory()) {
      fail(where + ': ' + item + ' does not exist: ' + full);
    }
    if (isStaticXcframework(full)) {
      fail(where + ': ' + item + ' contains a static library');
    }
    return { from: full, file: path.basename(item) };
  });
}

function readSystemFrameworks(name, list) {
  if (list === undefined) return [];
  const where = name + ': systemFrameworks in nacre-macos.json';
  if (!Array.isArray(list) || !list.every((item) => typeof item === 'string')) {
    fail(where + ' must be a list of names, e.g. ["AppKit.framework"]');
  }
  for (const item of list) {
    if (item.endsWith('.xcframework')) {
      fail(where + ': ' + item + ' is an .xcframework; list it in vendoredFrameworks');
    }
    if (!/^[A-Za-z0-9_]+\.framework$/.test(item) && !/^lib[A-Za-z0-9_.+-]+\.tbd$/.test(item)) {
      fail(where + ': ' + JSON.stringify(item) + ' is not recognized');
    }
  }
  return list;
}

function findCapabilities(projectDir) {
  const pkgPath = path.join(projectDir, 'package.json');
  if (!fs.existsSync(pkgPath)) return [];
  const pkg = JSON.parse(fs.readFileSync(pkgPath, 'utf8'));
  const names = Object.keys({ ...(pkg.dependencies || {}), ...(pkg.devDependencies || {}) });
  const found = [];
  for (const name of names.sort()) {
    const dir = findPackage(projectDir, name);
    if (dir === null) fail('dependency ' + name + ' is not installed. Run npm install in the project first');
    const manifestPath = path.join(dir, 'nacre-macos.json');
    if (!fs.existsSync(manifestPath)) continue;
    const manifest = JSON.parse(fs.readFileSync(manifestPath, 'utf8'));
    if (!manifest.capability) continue;
    if (typeof manifest.xcframework !== 'string' || manifest.xcframework === '') {
      fail(name + ': nacre-macos.json must have "xcframework"');
    }
    if (manifest.target !== undefined && (typeof manifest.target !== 'string' || manifest.target === '')) {
      fail(name + ': "target" in nacre-macos.json must be a target name in the runtime project');
    }
    const need = manifest.requires && manifest.requires.runtimeVersion;
    if (need && need !== MANIFEST.runtimeVersion) {
      fail(name + ' needs runtime ' + need + ', but the installed @nacrejs/macos is ' + MANIFEST.runtimeVersion);
    }
    const requires = manifest.requires || {};
    for (const slot of ['infoPlist', 'entitlements']) {
      const keys = requires[slot];
      if (keys !== undefined && !(Array.isArray(keys) && keys.every((k) => typeof k === 'string' && k !== ''))) {
        fail(name + ': requires.' + slot + ' in nacre-macos.json must be a list of keys');
      }
    }
    const realDir = fs.realpathSync(dir);
    found.push({
      package: name,
      dir: realDir,
      target: manifest.target,
      xcframework: manifest.xcframework,
      infoPlist: requires.infoPlist || [],
      entitlements: requires.entitlements || [],
      vendored: readVendoredFrameworks(name, realDir, manifest.vendoredFrameworks),
      systemFrameworks: readSystemFrameworks(name, manifest.systemFrameworks),
    });
  }
  const owners = new Map([[MANIFEST.xcframework, '@nacrejs/macos']]);
  for (const cap of found) {
    for (const file of [cap.xcframework, ...cap.vendored.map((v) => v.file)]) {
      if (owners.has(file)) {
        fail(cap.package + ' and ' + owners.get(file) + ' both ship ' + file);
      }
      owners.set(file, cap.package);
    }
  }
  return found;
}

function yamlInline(value, where) {
  if (typeof value === 'string') return JSON.stringify(value);
  if (typeof value === 'boolean') return String(value);
  if (typeof value === 'number' && Number.isFinite(value)) return String(value);
  if (Array.isArray(value)) {
    return '[' + value.map((item) => yamlInline(item, where)).join(', ') + ']';
  }
  if (isPlainObject(value)) {
    return '{' + Object.entries(value)
      .map(([key, item]) => JSON.stringify(key) + ': ' + yamlInline(item, where))
      .join(', ') + '}';
  }
  fail(where + ' has a value the project file cannot express (' + String(value) + ')');
}

function stringsLine(key, text) {
  const escaped = text.replace(/\\/g, '\\\\').replace(/"/g, '\\"').replace(/\n/g, '\\n');
  return '"' + key + '" = "' + escaped + '";\n';
}

const RESERVED_INFO_KEYS = {
  CFBundleIdentifier: 'bundleId',
  CFBundleDisplayName: 'displayName',
  CFBundleShortVersionString: 'version',
  CFBundleVersion: 'buildNumber',
  CFBundleURLTypes: 'urlSchemes',
};

const SYSTEM_URL_SCHEMES = ['http', 'https', 'mailto', 'tel', 'sms', 'facetime', 'facetime-audio'];

function readURLSchemes(config) {
  const list = config.urlSchemes;
  if (list === undefined) return [];
  const usage = 'urlSchemes must be a list of scheme names (without ://), e.g. ["myapp"]';
  if (!Array.isArray(list)) fail(usage);
  const seen = new Set();
  for (const scheme of list) {
    if (typeof scheme !== 'string') fail(usage + '; ' + JSON.stringify(scheme) + ' is not a string');
    if (!/^[A-Za-z][A-Za-z0-9+.-]*$/.test(scheme)) {
      fail('urlSchemes: ' + JSON.stringify(scheme) + ' is not a valid scheme name');
    }
    const key = scheme.toLowerCase();
    if (SYSTEM_URL_SCHEMES.includes(key)) {
      fail('urlSchemes: ' + scheme + ' is a system scheme');
    }
    if (seen.has(key)) fail('urlSchemes: ' + scheme + ' is listed twice');
    seen.add(key);
  }
  return list;
}

function readProjectConfig(config, capabilities) {
  if (typeof config.name !== 'string' || config.name === '') {
    fail('"name" in nacre.config.json must be a non-empty string');
  }
  const languages = readLanguages(config);
  const info = {};
  const strings = {};
  for (const code of languages) strings[code] = {};
  const notes = [];

  const addText = (key, value, where) => {
    const texts = localized(value, languages, where);
    if (texts === null) return false;
    info[key] = texts.fallback;
    const missing = [];
    for (const code of languages) {
      if (typeof texts.byLanguage[code] === 'string' && texts.byLanguage[code].trim() !== '') {
        strings[code][key] = texts.byLanguage[code];
      } else {
        missing.push(code);
      }
    }
    if (missing.length > 0) {
      notes.push(where + ' has no text for ' + missing.join(', ') + '; using ' + languages[0]);
    }
    return true;
  };

  const displayName = config.displayName === undefined ? config.name : config.displayName;
  if (!addText('CFBundleDisplayName', displayName, 'displayName')) {
    if (typeof displayName !== 'string' || displayName === '') {
      fail('displayName must be a string, or an object written per language');
    }
    info.CFBundleDisplayName = displayName;
  }
  for (const code of languages) {
    if (strings[code].CFBundleDisplayName === undefined) {
      strings[code].CFBundleDisplayName = info.CFBundleDisplayName;
    }
  }

  if (config.infoPlist !== undefined && !isPlainObject(config.infoPlist)) {
    fail('infoPlist must be an object: Info.plist keys and their values');
  }
  for (const [key, value] of Object.entries(config.infoPlist || {})) {
    const where = 'infoPlist.' + key;
    if (RESERVED_INFO_KEYS[key] !== undefined) {
      fail(where + ': this key is controlled by ' + RESERVED_INFO_KEYS[key] + ' in nacre.config.json');
    }
    if (value === null || value === undefined) {
      fail(where + ' has no value');
    }
    if (!addText(key, value, where)) {
      yamlInline(value, where);
      info[key] = value;
    }
  }

  if (config.entitlements !== undefined && !isPlainObject(config.entitlements)) {
    fail('entitlements must be an object: entitlement keys and their values');
  }
  const urlSchemes = readURLSchemes(config);
  if (urlSchemes.length > 0) {
    info.CFBundleURLTypes = [{
      CFBundleTypeRole: 'Editor',
      CFBundleURLName: config.bundleId,
      CFBundleURLSchemes: urlSchemes,
    }];
  }

  const entitlements = {
    'com.apple.security.cs.allow-jit': true,
    ...(config.entitlements || {}),
  };
  for (const [key, value] of Object.entries(entitlements)) {
    if (value === null || value === undefined) fail('entitlements.' + key + ' has no value');
    yamlInline(value, 'entitlements.' + key);
  }

  const problems = [];
  for (const cap of capabilities) {
    for (const key of cap.infoPlist) {
      const value = info[key];
      if (typeof value !== 'string' || value.trim() === '') {
        problems.push(cap.package + ' needs ' + key + ' in infoPlist in nacre.config.json');
      }
    }
    for (const key of cap.entitlements) {
      if (entitlements[key] === undefined) {
        problems.push(cap.package + ' needs the entitlement ' + key + ' in entitlements in nacre.config.json');
      }
    }
  }
  if (problems.length > 0) fail(problems.join('\n          '));

  return { languages, info, strings, entitlements, notes };
}

function projectYaml(config, runtime, capabilities, project, icon) {
  const name = config.name;
  const moduleName = moduleNameFor(name);
  const { languages, info, entitlements } = project;
  const infoLines = Object.entries(info)
    .map(([key, value]) => '        ' + key + ': ' + yamlInline(value, key))
    .join('\n');
  const languageOption = languages.length > 0
    ? '\n  developmentLanguage: ' + yamlInline(languages[0])
    : '';
  const localizations = languages.length > 0
    ? '\n        CFBundleLocalizations: ' + yamlInline(languages)
    : '';
  const entitlementLines = Object.entries(entitlements)
    .map(([key, value]) => '        ' + JSON.stringify(key) + ': ' + yamlInline(value, key))
    .join('\n');

  const references = runtime.mode === 'source'
    ? `projectReferences:\n  NacreRuntime:\n    path: ${yamlValue(runtime.projectPath)}\n\n`
    : '';
  const usesTarget = (c) => runtime.mode === 'source' && c.target !== undefined;
  const names = [
    runtime.mode === 'source' ? `target: NacreRuntime/${MANIFEST.moduleName}`
                              : `framework: ${MANIFEST.xcframework}`,
    ...capabilities.map((c) => (usesTarget(c) ? `target: NacreRuntime/${c.target}`
                                              : `framework: ${c.xcframework}`)),
    ...capabilities.flatMap((c) => c.vendored.map((v) => `framework: ${v.file}`)),
  ];
  const sdks = [...new Set(capabilities.flatMap((c) => c.systemFrameworks))].sort();
  const dependency = [
    ...names.map((line) => `      - ${line}\n        embed: true\n        codeSign: true`),
    ...sdks.map((sdk) => `      - sdk: ${sdk}`),
  ].join('\n');

  return `# Generated by nacre. Do not edit: the next generate overwrites it.
# To change something, edit nacre.config.json in the project root.
name: ${yamlValue(name)}

options:
  bundleIdPrefix: ${yamlValue(config.bundleId.split('.').slice(0, -1).join('.') || 'app')}
  deploymentTarget:
    macOS: ${yamlValue(resolveDeploymentTarget(config, MANIFEST).minimum)}
  createIntermediateGroups: true${languageOption}

${references}targets:
  App:
    type: application
    platform: macOS
    sources:
      - path: App
      - path: ${MANIFEST.js.directory}
        type: folder
        buildPhase: resources
    dependencies:
${dependency}
    info:
      path: App/Info.plist
      properties:
${infoLines}${localizations}
        CFBundleShortVersionString: ${yamlValue(config.version || '0.1.0')}
        CFBundleVersion: ${yamlValue(config.buildNumber || '1')}
        NSPrincipalClass: NSApplication
    entitlements:
      path: App/App.entitlements
      properties:
${entitlementLines}
    settings:
      base:
        PRODUCT_BUNDLE_IDENTIFIER: ${yamlValue(config.bundleId)}
        PRODUCT_NAME: ${yamlValue(name)}
        PRODUCT_MODULE_NAME: ${moduleName}
        ASSETCATALOG_COMPILER_APPICON_NAME: ${icon === null ? '""' : JSON.stringify(ICON_NAME)}
        SWIFT_VERSION: "5.0"
${settingsBlock(MANIFEST.appSettings, '        ')}

settings:
  base:
    ARCHS: ${(MANIFEST.architectures || ['arm64']).join(' ')}
${settingsBlock(MANIFEST.projectSettings, '    ')}
`;
}

function findXcodegen() {
  const hint = 'pass --no-xcodegen to only write macos/project.yml';
  if (process.platform !== 'darwin') fail('XcodeGen and Xcode need macOS; on this computer ' + hint);
  const xcodegen = findExecutable('xcodegen');
  if (xcodegen === null) fail('cannot find xcodegen, which turns macos/project.yml into the Xcode project. Install it: brew install xcodegen (or ' + hint + ')');
  return xcodegen;
}

function xcodeProject(projectDir, config) {
  return path.join(projectDir, 'macos', config.name + '.xcodeproj');
}

function runXcodegen(xcodegen, dir) {
  const out = run(xcodegen, ['generate', '--quiet'], { cwd: dir, stdio: 'inherit' });
  if (out.status !== 0) fail('xcodegen generate failed in ' + dir + '; its output is above');
}

function generate(projectDir, config, options) {
  ({ dir: MACOS_PKG, manifest: MANIFEST } = loadPlatformPackage(projectDir, 'macos'));
  if (!config.name || !config.bundleId) fail('nacre.config.json must have "name" and "bundleId"');
  const capabilities = findCapabilities(projectDir);
  const project = readProjectConfig(config, capabilities);
  resolveDeploymentTarget(config, MANIFEST);
  const icon = findIcon(projectDir);
  const entry = findEntry(projectDir, config);
  const xcodegen = options.xcodegen === false ? null : findXcodegen();

  const macosDir = path.join(projectDir, 'macos');
  const runtime = { mode: options.runtime };
  if (runtime.mode === 'source') {
    const src = path.resolve(options.runtimePath || path.join(__dirname, '..', '..', '..', 'macos'));
    if (!fs.existsSync(path.join(src, 'project.yml'))) {
      fail('--runtime=source needs the runtime source directory (the one containing project.yml); got ' + src +
           '. Pass --runtime-path=<dir>');
    }
    if (xcodegen !== null) runXcodegen(xcodegen, src);
    runtime.projectPath = relativePath(macosDir, path.join(src, MANIFEST.moduleName + '.xcodeproj'));
    runtime.path = src;
  }

  if (fs.existsSync(macosDir)) removeStamp(macosDir);

  fs.rmSync(path.join(macosDir, 'App'), { recursive: true, force: true });
  copyDir(path.join(MACOS_PKG, 'template'), macosDir);
  writeIcon(icon, path.join(macosDir, 'App'));

  for (const code of project.languages) {
    const dir = path.join(macosDir, 'App', code + '.lproj');
    fs.mkdirSync(dir, { recursive: true });
    fs.writeFileSync(path.join(dir, 'InfoPlist.strings'),
      Object.entries(project.strings[code]).map(([key, text]) => stringsLine(key, text)).join(''));
  }

  {
    const files = [
      ...(runtime.mode === 'framework' ? [{ src: path.join(MACOS_PKG, MANIFEST.xcframework), owner: '@nacrejs/macos' }] : []),
      ...capabilities
        .filter((c) => runtime.mode === 'framework' || c.target === undefined)
        .map((c) => ({ src: path.join(c.dir, c.xcframework), owner: c.package })),
      ...capabilities.flatMap((c) => c.vendored.map((v) => ({ src: v.from, owner: c.package }))),
    ].map((f) => ({ ...f, file: path.basename(f.src) }));
    for (const { src, file, owner } of files) {
      if (!fs.existsSync(src)) {
        fail(owner + ': ' + file + ' is missing from ' + path.dirname(src) + '. Reinstall the package');
      }
    }
    for (const entryName of fs.readdirSync(macosDir)) {
      if (entryName.endsWith('.xcframework') && !files.some((f) => f.file === entryName)) {
        fs.rmSync(path.join(macosDir, entryName), { recursive: true, force: true });
      }
    }
    for (const { src, file } of files) {
      const to = path.join(macosDir, file);
      fs.rmSync(to, { recursive: true, force: true });
      copyDir(src, to);
      restoreFrameworkSymlinks(to);
    }
  }

  const assetsFrom = path.join(projectDir, MANIFEST.js.assets);
  const assetsTo = path.join(macosDir, MANIFEST.js.directory, 'assets');
  fs.rmSync(assetsTo, { recursive: true, force: true });
  if (fs.existsSync(assetsFrom)) copyDir(assetsFrom, assetsTo);
  else fs.mkdirSync(path.join(macosDir, MANIFEST.js.directory), { recursive: true });
  const outfile = path.join(projectDir, MANIFEST.js.outfile || path.join('macos', MANIFEST.js.directory, 'main.js'));
  copyIfChanged(entry.file, outfile);

  fs.writeFileSync(path.join(macosDir, 'project.yml'),
                   projectYaml(config, runtime, capabilities, project, icon));
  fs.writeFileSync(path.join(macosDir, '.gitignore'),
    '# This whole directory is generated by nacre. Delete it and generate again any time.\n*\n');
  if (xcodegen !== null) {
    runXcodegen(xcodegen, macosDir);
  }
  writeStamp(macosDir, 'macos', runtime.mode === 'source' ? { mode: 'source', path: runtime.path } : { mode: 'framework' },
             projectState(projectDir, 'macos', MANIFEST.js.assets, { runtimeMode: runtime.mode }));

  console.log('Generated ' + shown(macosDir) + ' (runtime: ' + runtime.mode + ')');
  console.log('Capability packages: ' + (capabilities.length
    ? capabilities.map((c) => c.package).join(', ')
    : 'none (core only)'));
  if (project.languages.length > 0) {
    console.log('Languages: ' + project.languages.join(', ') + ' (default ' + project.languages[0] + ')');
  }
  for (const note of project.notes) console.log('Note: ' + note);
  console.log('JS entry: ' + entry.given + ' -> ' + shown(outfile));
  if (options.next !== false) {
    console.log(xcodegen === null
      ? 'Next: run xcodegen generate in ' + shown(macosDir) + ', then open ' + config.name + '.xcodeproj in Xcode'
      : 'Next: nacre run, or open ' + shown(xcodeProject(projectDir, config)) + ' in Xcode');
  }
}

// Recreate macOS versioned framework symlinks stripped by `npm pack` when unpacking tarballs.
function restoreFrameworkSymlinks(xcframeworkDir) {
  if (!fs.existsSync(xcframeworkDir) || !fs.statSync(xcframeworkDir).isDirectory()) return;
  for (const slice of fs.readdirSync(xcframeworkDir, { withFileTypes: true })) {
    if (!slice.isDirectory()) continue;
    const sliceDir = path.join(xcframeworkDir, slice.name);
    for (const fw of fs.readdirSync(sliceDir, { withFileTypes: true })) {
      if (!fw.isDirectory() || !fw.name.endsWith('.framework')) continue;
      const fwDir = path.join(sliceDir, fw.name);
      const versionA = path.join(fwDir, 'Versions', 'A');
      if (!fs.existsSync(versionA) || !fs.statSync(versionA).isDirectory()) continue;
      const currentLink = path.join(fwDir, 'Versions', 'Current');
      if (!fs.existsSync(currentLink)) fs.symlinkSync('A', currentLink);
      for (const entry of fs.readdirSync(versionA)) {
        const top = path.join(fwDir, entry);
        if (!fs.existsSync(top)) fs.symlinkSync(path.join('Versions', 'Current', entry), top);
      }
    }
  }
}

module.exports = { generate, xcodeProject };
