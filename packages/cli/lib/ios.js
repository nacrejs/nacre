// Generate the iOS project: when platform in nacre.config.json is "ios", bin/nacre.js hands off
// here.
//
// The runtime, host shell and manifest are all in the @nacrejs/ios the project installs, found the
// Node way by walking up from the project directory to node_modules/@nacrejs/ios, the same way
// capability packages are found (findPackage in common.js).
//
// The generated ios/ **can be deleted entirely and regenerated** (Expo calls this CNG). So it
// should not be edited by hand and is not in version control.
'use strict';

const fs = require('fs');
const path = require('path');
const {
  fail, isPlainObject, copyDir, loadPlatformPackage, readLanguages, localized, findPackage, relativePath,
  findEntry, copyIfChanged, projectState, writeStamp, removeStamp, resolveDeploymentTarget, findExecutable, run, shown,
} = require('./common.js');
const { ICON_NAME, LAUNCH_STORYBOARD, findIcon, writeIcon, findLaunchScreen, writeLaunchScreen } =
  require('./ios-icon-launch.js');

// Where the @nacrejs/ios the project installed is, and its manifest. Filled in at the start of
// generate; all functions below are called after that
let IOS_PKG = null;
let MANIFEST = null;

// Swift module name: only letters, digits and underscores, not starting with a digit. **Must not be
// the same as the runtime's module name (Nacre)**: then import Nacre in the app would import
// itself, and Swift reports cannot find 'NacreRuntime' in scope.
function moduleNameFor(name) {
  let id = name.replace(/[^A-Za-z0-9_]/g, '');
  if (id === '' || /^[0-9]/.test(id)) id = 'App' + id;
  return id === MANIFEST.moduleName ? id + 'App' : id;
}

// A scalar in a piece of YAML. Values in the manifest are all strings or arrays of strings
function yamlValue(value) {
  if (Array.isArray(value)) {
    return '[' + value.map((item) => JSON.stringify(String(item))).join(', ') + ']';
  }
  return JSON.stringify(String(value));
}

function settingsBlock(settings, indent) {
  return Object.entries(settings)
    .filter(([key]) => key !== '//')
    .map(([key, value]) => indent + key + ': ' + yamlValue(value))
    .join('\n');
}

// Which capability packages the project installed.
//
// **Installing is declaring**: whichever capability package the project's package.json depends on,
// the generated project embeds that framework; for ones not installed, the build has no trace of it
// and the corresponding JS property does not exist. There is no separate "capability list" to write
// again; that would allow the state "installed but forgot to list".
//
// **Only direct dependencies count.** A library that itself depends on a capability package should
// not make the apps using it quietly embed an extra framework: that would be choosing for the user
// (it may bring a privacy declaration, a usage text). To use it, install it yourself, the same
// convention as npm's peerDependencies.
//
// A package is a capability package if the nacre-ios.json at its root has capability.
function findCapabilities(projectDir) {
  const pkgPath = path.join(projectDir, 'package.json');
  if (!fs.existsSync(pkgPath)) return [];
  const pkg = JSON.parse(fs.readFileSync(pkgPath, 'utf8'));
  const names = Object.keys({ ...(pkg.dependencies || {}), ...(pkg.devDependencies || {}) });
  const found = [];
  // Sorted: the order of adding to the project is the same every time, so the generated project.yml
  // is stable
  for (const name of names.sort()) {
    // Walk up the Node way: works when workspaces hoist dependencies to a parent directory
    const dir = findPackage(projectDir, name);
    // Listed as a dependency but not installed: there is no way to know whether it is a capability
    // package. Skipping it would mean "installed but not wired in", with no error, so stop right
    // here
    if (dir === null) fail('dependency ' + name + ' is not installed. Run npm install in the project first');
    const manifestPath = path.join(dir, 'nacre-ios.json');
    if (!fs.existsSync(manifestPath)) continue;
    const manifest = JSON.parse(fs.readFileSync(manifestPath, 'utf8'));
    if (!manifest.capability) continue;
    // The xcframework is required. Only packages in the runtime repository have a target (it is a
    // target name in the runtime project); third-party packages have none, and use their prebuilt
    // framework even when referencing source
    if (typeof manifest.xcframework !== 'string' || manifest.xcframework === '') {
      fail(name + ': nacre-ios.json must have "xcframework", the file name of the prebuilt framework in the package');
    }
    if (manifest.target !== undefined &&
        (typeof manifest.target !== 'string' || manifest.target === '')) {
      fail(name + ': "target" in nacre-ios.json must be a target name in the runtime project; third-party packages leave it out');
    }
    // Capability packages depend on the interface the core gives them (NacreExtension.h and the
    // built-in scripts' ctx). If the two versions drift apart, things only break in odd ways at run
    // time, so block it here
    const need = manifest.requires && manifest.requires.runtimeVersion;
    if (need && need !== MANIFEST.runtimeVersion) {
      fail(name + ' needs runtime ' + need + ', but the installed @nacrejs/ios is ' + MANIFEST.runtimeVersion);
    }
    // What this package needs the project to write: which Info.plist keys (usage text shown to the
    // user), which entitlements. It only says which keys are needed; the content is up to the
    // project: usage text is a sentence for the end user, and the package cannot write it for them
    const requires = manifest.requires || {};
    for (const slot of ['infoPlist', 'entitlements']) {
      const keys = requires[slot];
      if (keys !== undefined &&
          !(Array.isArray(keys) && keys.every((key) => typeof key === 'string' && key !== ''))) {
        fail(name + ': requires.' + slot + ' in nacre-ios.json must be a list of keys');
      }
    }
    const realDir = fs.realpathSync(dir);
    found.push({ package: name, dir: realDir,
                 target: manifest.target, xcframework: manifest.xcframework,
                 infoPlist: requires.infoPlist || [], entitlements: requires.entitlements || [],
                 vendored: readVendoredFrameworks(name, realDir, manifest.vendoredFrameworks),
                 systemFrameworks: readSystemFrameworks(name, manifest.systemFrameworks) });
  }
  // After being copied into ios/ they are all at the same level, so file names must not clash
  const owners = new Map([[MANIFEST.xcframework, '@nacrejs/ios']]);
  for (const cap of found) {
    for (const file of [cap.xcframework, ...cap.vendored.map((v) => v.file)]) {
      if (owners.has(file)) {
        fail(cap.package + ' and ' + owners.get(file) + ' both ship ' + file +
             ': frameworks embedded in the app cannot share a name');
      }
      owners.set(file, cap.package);
    }
  }
  return found;
}

// Third-party prebuilt frameworks a package ships with (vendoredFrameworks in the manifest).
//
// A native module often wraps someone else's SDK, which is itself an .xcframework. It must be
// embedded in the app together with the module's framework: the module's binary records "I need to
// load it", and if the app lacks it it crashes at launch. Written as paths relative to the package
// directory.
//
// **Only dynamic ones are accepted.** A static library is not something to embed in the app: it
// should be linked in when the module's own framework is built, after which the package no longer
// needs to ship it. Embedding a static framework in the app gets it rejected when installing on a
// device
function readVendoredFrameworks(name, dir, list) {
  if (list === undefined) return [];
  const where = name + ': vendoredFrameworks in nacre-ios.json';
  if (!Array.isArray(list) || !list.every((item) => typeof item === 'string' && item !== '')) {
    fail(where + ' must be a list of paths to .xcframework directories inside the package, e.g. ["vendor/RiskSDK.xcframework"]');
  }
  return list.map((item) => {
    if (!item.endsWith('.xcframework')) {
      fail(where + ': ' + item + ' is not an .xcframework. Only .xcframework is accepted' +
           ' (a bare .framework does not say whether it is for devices or the simulator)');
    }
    const full = path.resolve(dir, item);
    if (path.isAbsolute(item) || path.relative(dir, full).startsWith('..')) {
      fail(where + ': ' + item + ' points outside the package. Use a relative path inside the package directory');
    }
    if (!fs.existsSync(full) || !fs.statSync(full).isDirectory()) {
      fail(where + ': ' + item + ' does not exist (or is not a directory): ' + full);
    }
    if (isStaticXcframework(full)) {
      fail(where + ': ' + item + ' contains a static library. Link static libraries into your own ' +
           'framework when you build it; list only dynamic frameworks that must be embedded in the app here');
    }
    return { from: full, file: path.basename(item) };
  });
}

// Whether an xcframework is a static library: a slice contains a .a, or the binary in the
// .framework is an archive (the file starts with !<arch>)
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

// System frameworks and libraries a package needs the app to link (systemFrameworks in the
// manifest).
//
// System frameworks a dynamic framework uses itself are recorded in its binary and need not be
// listed. What needs listing is the kind third-party SDK integration docs describe as "add these
// frameworks to your project": the SDK looks up classes by name at run time (NSClassFromString) or
// weak-links them, and that system framework is only loaded if someone links it
function readSystemFrameworks(name, list) {
  if (list === undefined) return [];
  const where = name + ': systemFrameworks in nacre-ios.json';
  if (!Array.isArray(list) || !list.every((item) => typeof item === 'string')) {
    fail(where + ' must be a list of names, e.g. ["CoreTelephony.framework", "libz.tbd"]');
  }
  for (const item of list) {
    if (item.endsWith('.xcframework')) {
      fail(where + ': ' + item + ' is an .xcframework. Frameworks shipped with the package go in ' +
           'vendoredFrameworks; this list is for system frameworks only');
    }
    // System frameworks are Xxx.framework, system libraries libxxx.tbd. Names only, no paths
    if (!/^[A-Za-z0-9_]+\.framework$/.test(item) && !/^lib[A-Za-z0-9_.+-]+\.tbd$/.test(item)) {
      fail(where + ': ' + JSON.stringify(item) + ' is not recognized. Write system frameworks as Xxx.framework ' +
           'and system libraries as libxxx.tbd: the name only, no path');
    }
  }
  return list;
}

// ---- Project settings: languages, Info.plist, entitlements ----
//
// All of these come from nacre.config.json; nothing in the generated ios/ needs editing by hand.

// A one-line value in YAML. All JSON syntax is valid YAML, but put a space after colons and commas
// (the parser XcodeGen uses does not always accept "a":1 written tightly). plists have no null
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
  fail(where + ' has a value the project file cannot express (' + String(value) +
       '): only strings, numbers, booleans, arrays and objects are allowed');
}

// One line in a .strings file
function stringsLine(key, text) {
  const escaped = text.replace(/\\/g, '\\\\').replace(/"/g, '\\"').replace(/\n/g, '\\n');
  return '"' + key + '" = "' + escaped + '";\n';
}

// These keys each have a dedicated config option; writing them in infoPlist would conflict with it
const RESERVED_INFO_KEYS = {
  CFBundleIdentifier: 'bundleId',
  CFBundleDisplayName: 'displayName',
  CFBundleShortVersionString: 'version',
  CFBundleVersion: 'buildNumber',
  CFBundleURLTypes: 'urlSchemes',
  UISupportedInterfaceOrientations: 'orientations',
  // The splash screen is configured by the generator: which of these two keys is used, when a color
  // or image is given, depends on what was given
  UILaunchScreen: 'launchScreen',
  UILaunchStoryboardName: 'launchScreen',
};

// These schemes belong to the system: declaring them in an app does nothing, the system still hands
// them to its own apps (listed in Apple's documentation "Defining a custom URL scheme for your
// app"). Someone writing https most likely wants universal links, which is a different setup
const SYSTEM_URL_SCHEMES = ['http', 'https', 'mailto', 'tel', 'sms', 'facetime', 'facetime-audio'];

// Which custom schemes the app handles (myapp://…). When another app or a link opens us with one
// of these schemes, JS receives the openurl event on application.
//
// The name syntax is defined by RFC 3986: starts with a letter, followed by letters, digits, +, -,
// .. The system does not complain about a malformed name, that scheme just never opens this app, so
// it is blocked here
function readURLSchemes(config) {
  const list = config.urlSchemes;
  if (list === undefined) return [];
  const usage = 'urlSchemes must be a list of scheme names (without ://), e.g. ["myapp"]';
  if (!Array.isArray(list)) fail(usage);
  const seen = new Set();
  for (const scheme of list) {
    if (typeof scheme !== 'string') {
      fail(usage + '; ' + JSON.stringify(scheme) + ' is not a string');
    }
    if (!/^[A-Za-z][A-Za-z0-9+.-]*$/.test(scheme)) {
      fail('urlSchemes: ' + JSON.stringify(scheme) + ' is not a scheme name. ' +
           'It must start with a letter, followed only by letters, digits, +, - and .' +
           (scheme.includes(':') ? ' (no ://)' : ''));
    }
    // Scheme names are case-insensitive
    const key = scheme.toLowerCase();
    if (SYSTEM_URL_SCHEMES.includes(key)) {
      fail('urlSchemes: ' + scheme + ' is a system scheme; an app that declares it never receives it. ' +
           'To open the app from https links, set up universal links (associated domains), not this');
    }
    if (seen.has(key)) fail('urlSchemes: ' + scheme + ' is listed twice (scheme names are case-insensitive)');
    seen.add(key);
  }
  return list;
}

// Orientations the app allows. Names are the same as a page's supportedInterfaceOrientations in JS,
// including the three combined names; omitted means portrait only. A page's
// supportedInterfaceOrientations narrows further within this range
const ORIENTATIONS = {
  portrait: ['UIInterfaceOrientationPortrait'],
  portraitUpsideDown: ['UIInterfaceOrientationPortraitUpsideDown'],
  landscapeLeft: ['UIInterfaceOrientationLandscapeLeft'],
  landscapeRight: ['UIInterfaceOrientationLandscapeRight'],
  landscape: ['UIInterfaceOrientationLandscapeLeft', 'UIInterfaceOrientationLandscapeRight'],
  all: ['UIInterfaceOrientationPortrait', 'UIInterfaceOrientationPortraitUpsideDown',
        'UIInterfaceOrientationLandscapeLeft', 'UIInterfaceOrientationLandscapeRight'],
  allButUpsideDown: ['UIInterfaceOrientationPortrait', 'UIInterfaceOrientationLandscapeLeft',
                     'UIInterfaceOrientationLandscapeRight'],
};
const ORIENTATION_ORDER = ORIENTATIONS.all;

function readOrientations(config) {
  const list = config.orientations;
  if (list === undefined) return ['UIInterfaceOrientationPortrait'];
  const choices = Object.keys(ORIENTATIONS).join(', ');
  if (!Array.isArray(list)) fail('orientations must be a list of orientation names, e.g. ["portrait", "landscape"]');
  if (list.length === 0) fail('orientations needs at least one orientation; expected some of: ' + choices);
  const chosen = new Set();
  for (const name of list) {
    const values = typeof name === 'string' ? ORIENTATIONS[name] : undefined;
    if (values === undefined) {
      fail('orientations has no value ' + JSON.stringify(name) + '; expected one of: ' + choices);
    }
    for (const value of values) chosen.add(value);
  }
  return ORIENTATION_ORDER.filter((value) => chosen.has(value));
}

// Read the config into what the project generation needs:
//   info         key-values for Info.plist (per-language text takes the default language's;
//                urlSchemes becomes CFBundleURLTypes here)
//   strings      language -> { key: text in that language }, written as each language's InfoPlist.strings
//   entitlements entitlement key-values
//   notes        messages to show during generation
function readProjectConfig(config, capabilities) {
  if (typeof config.name !== 'string' || config.name === '') {
    fail('"name" in nacre.config.json must be a string: it names the project and the product. ' +
         'For the name shown under the icon use displayName, which can be written per language');
  }
  // Why iOS has to declare languages: in practice, for an app declaring no language, text from the
  // system (errors, built-in system buttons) is always English, not following the phone's language;
  // only declared ones follow it. This has nothing to do with whether there is usage text
  const languages = readLanguages(config);
  const info = {};
  const strings = {};
  for (const code of languages) strings[code] = {};
  const notes = [];

  // A text that may be written per language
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
      notes.push(where + ' has no text for ' + missing.join(', ') + '; these languages show the default (' +
                 languages[0] + ') text');
    }
    return true;
  };

  // The name under the icon. Written into every language's file: the system does not recognize a
  // language whose localization directory is empty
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
      fail(where + ': this key is controlled by ' + RESERVED_INFO_KEYS[key] + ' in nacre.config.json; change that instead');
    }
    if (key === 'UIApplicationSceneManifest') {
      fail(where + ': UIApplicationSceneManifest is set by the app shell and cannot be changed here');
    }
    if (value === null || value === undefined) {
      fail(where + ' has no value. Remove the line if you do not want this key');
    }
    if (!addText(key, value, where)) {
      yamlInline(value, where);   // check now, so an error can name the key
      info[key] = value;
    }
  }

  if (config.entitlements !== undefined && !isPlainObject(config.entitlements)) {
    fail('entitlements must be an object: entitlement keys and their values');
  }
  // Custom schemes: one group, identified by the app's bundle id. Role is Editor: these schemes are
  // defined by this app (Viewer means "I can open schemes defined by others")
  info.UISupportedInterfaceOrientations = readOrientations(config);
  const urlSchemes = readURLSchemes(config);
  if (urlSchemes.length > 0) {
    info.CFBundleURLTypes = [{
      CFBundleTypeRole: 'Editor',
      CFBundleURLName: config.bundleId,
      CFBundleURLSchemes: urlSchemes,
    }];
  }

  const entitlements = { ...(config.entitlements || {}) };
  for (const [key, value] of Object.entries(entitlements)) {
    if (value === null || value === undefined) fail('entitlements.' + key + ' has no value');
    yamlInline(value, 'entitlements.' + key);
  }

  // Has the project written what the capability packages need? **Block it here**: an app missing
  // usage text builds and runs fine, and only crashes the first time the user uses that feature, or
  // gets rejected on upload to the App Store
  const problems = [];
  for (const cap of capabilities) {
    for (const key of cap.infoPlist) {
      const value = info[key];
      if (typeof value !== 'string' || value.trim() === '') {
        problems.push(cap.package + ' needs ' + key + ' in Info.plist: a sentence shown to the user ' +
                      'explaining why the app needs this permission. Put it in infoPlist in ' +
                      'nacre.config.json');
      }
    }
    for (const key of cap.entitlements) {
      if (entitlements[key] === undefined) {
        problems.push(cap.package + ' needs the entitlement ' + key +
                      '. Put it in entitlements in nacre.config.json');
      }
    }
  }
  if (problems.length > 0) fail(problems.join('\n          '));

  return { languages, info, strings, entitlements, notes };
}

function projectYaml(config, runtime, capabilities, project, icon, launch) {
  const name = config.name;
  const moduleName = moduleNameFor(name);
  const { languages, info, entitlements } = project;
  // The project's own keys in Info.plist. CFBundleDisplayName is among them
  const infoLines = Object.entries(info)
    .map(([key, value]) => '        ' + key + ': ' + yamlInline(value, key))
    .join('\n');
  const languageOption = languages.length > 0
    ? '\n  developmentLanguage: ' + yamlInline(languages[0])
    : '';
  const localizations = languages.length > 0
    ? '\n        CFBundleLocalizations: ' + yamlInline(languages)
    : '';
  const entitlementBlock = Object.keys(entitlements).length > 0
    ? '    entitlements:\n      path: App/App.entitlements\n      properties:\n' +
      Object.entries(entitlements)
        .map(([key, value]) => '        ' + JSON.stringify(key) + ': ' + yamlInline(value, key))
        .join('\n') + '\n'
    : '';
  const excluded = Object.entries(MANIFEST.excludedArchitectures || {})
    .map(([sdk, archs]) => `    EXCLUDED_ARCHS[sdk=${sdk}*]: ${archs.join(' ')}`)
    .join('\n');

  // Two ways to reference the runtime. source references the project, framework references the
  // build product
  const references = runtime.mode === 'source'
    ? `projectReferences:\n  NacreRuntime:\n    path: ${yamlValue(runtime.projectPath)}\n\n`
    : '';
  // The core, plus every capability package the project installed. Each must be embedded in the app
  // and signed: they are separate frameworks, and capability packages only link the core without
  // embedding it. When a package has no target (third-party packages), its prebuilt framework is
  // used even when referencing source. Third-party frameworks shipped with packages come after,
  // embedded and signed the same way
  const usesTarget = (c) => runtime.mode === 'source' && c.target !== undefined;
  const names = [
    runtime.mode === 'source' ? `target: NacreRuntime/${MANIFEST.moduleName}`
                              : `framework: ${MANIFEST.xcframework}`,
    ...capabilities.map((c) => (usesTarget(c) ? `target: NacreRuntime/${c.target}`
                                              : `framework: ${c.xcframework}`)),
    ...capabilities.flatMap((c) => c.vendored.map((v) => `framework: ${v.file}`)),
  ];
  // System frameworks the packages need the app to link. Listed once even if several packages need
  // the same one; sorted to keep the generated project stable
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
    iOS: ${yamlValue(resolveDeploymentTarget(config, MANIFEST).minimum)}
  createIntermediateGroups: true${languageOption}

${references}targets:
  App:
    type: application
    platform: iOS
    sources:
      - path: App
      # The whole directory goes into the app bundle as a resource (at ${MANIFEST.js.directory}/)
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
        ${launch === null ? 'UILaunchScreen: {}'
                          : 'UILaunchStoryboardName: ' + JSON.stringify(LAUNCH_STORYBOARD)}
        UIApplicationSupportsIndirectInputEvents: true
        UIApplicationSceneManifest:
          UIApplicationSupportsMultipleScenes: false
          UISceneConfigurations:
            UIWindowSceneSessionRoleApplication:
              - UISceneConfigurationName: Default Configuration
                UISceneDelegateClassName: $(PRODUCT_MODULE_NAME).SceneDelegate
${entitlementBlock}    settings:
      base:
        PRODUCT_BUNDLE_IDENTIFIER: ${yamlValue(config.bundleId)}
        PRODUCT_NAME: ${yamlValue(name)}
        # Must differ from the runtime's module name ${MANIFEST.moduleName}; otherwise import ${MANIFEST.moduleName} imports the app itself
        PRODUCT_MODULE_NAME: ${moduleName}
        # The icon name. With no icon it must be set to empty explicitly: XcodeGen defaults an app to
        # AppIcon, and the build fails when the asset catalog exists but has no such icon
        ASSETCATALOG_COMPILER_APPICON_NAME: ${icon === null ? '""' : JSON.stringify(ICON_NAME)}
        SWIFT_VERSION: "5.0"
${settingsBlock(MANIFEST.appSettings, '        ')}

settings:
  base:
    ARCHS: ${(MANIFEST.architectures || ['arm64']).join(' ')}
${excluded}
${settingsBlock(MANIFEST.projectSettings, '    ')}
`;
}

// A bundle ID: two or more parts separated by dots, each letters, digits and hyphens. Checked when
// nacre create writes one; Xcode reports others when building
function isValidBundleId(id) {
  return typeof id === 'string' && /^[A-Za-z0-9-]+(\.[A-Za-z0-9-]+)+$/.test(id);
}

// XcodeGen, which turns ios/project.yml into the Xcode project. Looked up before anything is
// written, so a missing XcodeGen does not leave a half-generated ios/
function findXcodegen() {
  const hint = 'pass --no-xcodegen to only write ios/project.yml';
  if (process.platform !== 'darwin') fail('XcodeGen and Xcode need macOS; on this computer ' + hint);
  const xcodegen = findExecutable('xcodegen');
  if (xcodegen === null) fail('cannot find xcodegen, which turns ios/project.yml into the Xcode project. Install it: brew install xcodegen (or ' + hint + ')');
  return xcodegen;
}

// The Xcode project generate makes (with XcodeGen), named after "name"
function xcodeProject(projectDir, config) {
  return path.join(projectDir, 'ios', config.name + '.xcodeproj');
}

// config is the content of nacre.config.json; platform was already checked by bin/nacre.js.
// options: runtime and runtimePath (the runtime mode), xcodegen (run XcodeGen after writing
// project.yml), next (print what to do next; nacre run turns it off)
function generate(projectDir, config, options) {
  ({ dir: IOS_PKG, manifest: MANIFEST } = loadPlatformPackage(projectDir, 'ios'));
  if (!config.name || !config.bundleId) fail('nacre.config.json must have "name" and "bundleId"');
  // If the config has errors, stop before touching any file
  const capabilities = findCapabilities(projectDir);
  const project = readProjectConfig(config, capabilities);
  resolveDeploymentTarget(config, MANIFEST);
  const icon = findIcon(projectDir);
  const launch = findLaunchScreen(projectDir, config);
  const entry = findEntry(projectDir, config);
  const xcodegen = options.xcodegen === false ? null : findXcodegen();

  const iosDir = path.join(projectDir, 'ios');
  const runtime = { mode: options.runtime };
  if (runtime.mode === 'source') {
    const src = path.resolve(options.runtimePath || path.join(__dirname, '..', '..', '..', 'ios'));
    if (!fs.existsSync(path.join(src, 'project.yml'))) {
      fail('--runtime=source needs the runtime source directory (the one containing project.yml); got ' + src +
           '. Pass --runtime-path=<dir>');
    }
    // XcodeGen's projectReferences use relative paths, relative to the generated ios/
    runtime.projectPath = relativePath(iosDir, path.join(src, MANIFEST.moduleName + '.xcodeproj'));
    runtime.path = src;
  }
  // Until this generation is done, ios/ is not what any stamp says
  if (fs.existsSync(iosDir)) removeStamp(iosDir);

  // Template: the host shell. Laid down fresh every time, overwriting hand edits; this is
  // intentional
  fs.rmSync(path.join(iosDir, 'App'), { recursive: true, force: true });
  copyDir(path.join(IOS_PKG, 'template'), iosDir);

  // The project's own icon and splash screen. If not provided, nothing is written
  writeIcon(icon, path.join(iosDir, 'App'));
  writeLaunchScreen(launch, path.join(iosDir, 'App'));

  // One localization directory per language, holding the app name and usage texts in that language.
  // App/ is laid down fresh every time, so removed languages leave no directory behind
  for (const code of project.languages) {
    const dir = path.join(iosDir, 'App', code + '.lproj');
    fs.mkdirSync(dir, { recursive: true });
    fs.writeFileSync(path.join(dir, 'InfoPlist.strings'),
      Object.entries(project.strings[code]).map(([key, text]) => stringsLine(key, text)).join(''));
  }

  // Prebuilt products: the core is in @nacrejs/ios, each capability in its own package. When
  // referencing source, the core and packages with a target are not copied (the runtime project
  // builds them); packages without a target and third-party frameworks shipped with packages are
  // copied in both modes
  {
    const files = [
      ...(runtime.mode === 'framework' ? [{ src: path.join(IOS_PKG, MANIFEST.xcframework), owner: '@nacrejs/ios' }] : []),
      ...capabilities
        .filter((c) => runtime.mode === 'framework' || c.target === undefined)
        .map((c) => ({ src: path.join(c.dir, c.xcframework), owner: c.package })),
      ...capabilities.flatMap((c) => c.vendored.map((v) => ({ src: v.from, owner: c.package }))),
    ].map((f) => ({ ...f, file: path.basename(f.src) }));
    // Check that everything is there first, then touch what is in ios/
    for (const { src, file, owner } of files) {
      if (!fs.existsSync(src)) {
        fail(owner + ': ' + file + ' is missing from ' + path.dirname(src) +
             '. The package is incomplete; reinstall it');
      }
    }
    // Packages installed at the previous generation but removed this time: their products must not
    // stay in ios/
    for (const entry of fs.readdirSync(iosDir)) {
      if (entry.endsWith('.xcframework') && !files.some((f) => f.file === entry)) {
        fs.rmSync(path.join(iosDir, entry), { recursive: true, force: true });
      }
    }
    for (const { src, file } of files) {
      const to = path.join(iosDir, file);
      fs.rmSync(to, { recursive: true, force: true });
      copyDir(src, to);
    }
  }

  // The project's own assets, and the JS entry next to them
  const assetsFrom = path.join(projectDir, MANIFEST.js.assets);
  const assetsTo = path.join(iosDir, MANIFEST.js.directory, 'assets');
  fs.rmSync(assetsTo, { recursive: true, force: true });
  if (fs.existsSync(assetsFrom)) copyDir(assetsFrom, assetsTo);
  else fs.mkdirSync(path.join(iosDir, MANIFEST.js.directory), { recursive: true });
  const outfile = path.join(projectDir, MANIFEST.js.outfile || path.join('ios', MANIFEST.js.directory, 'main.js'));
  copyIfChanged(entry.file, outfile);

  fs.writeFileSync(path.join(iosDir, 'project.yml'),
                   projectYaml(config, runtime, capabilities, project, icon, launch));
  fs.writeFileSync(path.join(iosDir, '.gitignore'),
    '# This whole directory is generated by nacre. Delete it and generate again any time.\n*\n');
  if (xcodegen !== null) {
    const out = run(xcodegen, ['generate', '--quiet'], { cwd: iosDir, stdio: 'inherit' });
    if (out.status !== 0) fail('xcodegen generate failed in ' + iosDir + '; its output is above');
  }
  writeStamp(iosDir, 'ios', runtime.mode === 'source' ? { mode: 'source', path: runtime.path } : { mode: 'framework' },
             projectState(projectDir, 'ios', MANIFEST.js.assets, { runtimeMode: runtime.mode }));

  console.log('Generated ' + shown(iosDir) + ' (runtime: ' + runtime.mode + ')');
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
      ? 'Next: run xcodegen generate in ' + shown(iosDir) + ', then open ' + config.name + '.xcodeproj in Xcode'
      : 'Next: nacre run, or open ' + shown(xcodeProject(projectDir, config)) + ' in Xcode');
  }
}

module.exports = { generate, isValidBundleId, xcodeProject };
