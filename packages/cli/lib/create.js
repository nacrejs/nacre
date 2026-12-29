// nacre create <dir>: a new project, ready for npm start.
//
// Writes package.json, nacre.config.json, tsconfig.json, main.js, the default icon and .gitignore
// from templates/<platform>/, then runs npm install. Everything is checked before the first file is
// written.
//
// The @nacrejs packages are pinned to exactly the version of this @nacrejs/cli: all of them are
// released together at one version, and the command, the runtime and the types of one version are
// what was tested together.
'use strict';

const fs = require('fs');
const path = require('path');
const { CLI_VERSION, PLATFORMS, PLATFORM_NAMES, CliError, fail, findExecutable, run, interactive, choose, shown } =
  require('./common.js');
const { isValidBundleId } = require('./ios.js');
const { readApplicationId, GRADLE_NAME_FORBIDDEN } = require('./android.js');

const TEMPLATES = path.join(__dirname, '..', 'templates');
const TYPESCRIPT = '^5.9.0';
const LAUNCH_SCREEN = { light: '#ffffff', dark: '#101826' };
const ICON = { ios: 'icon.png', android: 'icon-foreground.png', macos: 'icon.png' };

// "my-shop" -> "MyShop": the words of the directory name, capitalized and joined; App when nothing
// is left or it starts with a digit
function nameFrom(dirName) {
  const words = dirName.split(/[^A-Za-z0-9]+/).filter(Boolean);
  const name = words.map((word) => word[0].toUpperCase() + word.slice(1)).join('');
  return name === '' || /^[0-9]/.test(name) ? 'App' + name : name;
}

// The last part of the default ID: the name in lowercase letters and digits, starting with a letter
function idPart(name) {
  const part = name.toLowerCase().replace(/[^a-z0-9]/g, '');
  return part === '' || /^[0-9]/.test(part) ? 'app' + part : part;
}

// A package name npm accepts: lowercase, URL-safe
function npmName(dirName, name) {
  const cleaned = dirName.toLowerCase().replace(/[^a-z0-9._-]+/g, '-').replace(/-+/g, '-').replace(/^[-._]+|[-._]+$/g, '');
  return cleaned === '' ? idPart(name) : cleaned;
}

function checkId(platform, id) {
  if (platform === 'ios' || platform === 'macos') {
    if (!isValidBundleId(id)) {
      fail('--id ' + JSON.stringify(id) + ' is not a valid bundle ID: it needs two or more parts separated by dots, ' +
           'each made of letters, digits and -, e.g. "com.example.shop"');
    }
    return;
  }
  try {
    readApplicationId({ applicationId: id });
  } catch (err) {
    if (err instanceof CliError) fail('--id: ' + err.message);
    throw err;
  }
}

// The directory must be new, or empty apart from .git
function checkDirectory(dir) {
  if (!fs.existsSync(dir)) return;
  if (!fs.statSync(dir).isDirectory()) fail(dir + ' exists and is not a directory');
  if (fs.readdirSync(dir).some((entry) => entry !== '.git')) {
    fail(dir + ' is not empty; nacre create needs a new or empty directory');
  }
}

const quoted = (text) => (/^[A-Za-z0-9._/~-]+$/.test(text) ? text : JSON.stringify(text));
const json = (value) => JSON.stringify(value, null, 2) + '\n';

async function create(dirArg, options) {
  let platform = options.platform;
  if (platform === undefined && interactive()) {
    platform = PLATFORMS[await choose('Which platform is the app for?', PLATFORMS.map((p) => PLATFORM_NAMES[p]))];
  }
  if (!PLATFORMS.includes(platform)) fail('--platform must be "ios", "android", or "macos"');

  const dir = path.resolve(dirArg);
  const dirName = path.basename(dir);
  const name = options.name === undefined ? nameFrom(dirName) : options.name;
  if (name.trim() === '' || GRADLE_NAME_FORBIDDEN.test(name)) {
    fail('--name ' + JSON.stringify(name) + ' cannot be used: it names the native project, so it cannot be empty or ' +
         'contain / \\ : < > " ? * | or control characters');
  }
  const id = options.id === undefined ? 'com.example.' + idPart(name) : options.id;
  checkId(platform, id);
  checkDirectory(dir);

  // Everything is checked; write
  const config = {
    platform,
    name,
    [platform === 'android' ? 'applicationId' : 'bundleId']: id,
    ...(platform === 'macos' ? {} : { launchScreen: LAUNCH_SCREEN }),
    ...(platform === 'android' ? { iconBackground: '#ffffff' } : {}),
  };
  const pkg = {
    name: npmName(dirName, name),
    private: true,
    scripts: { check: 'tsc --noEmit', start: 'nacre run' },
    devDependencies: {
      '@nacrejs/cli': CLI_VERSION,
      ['@nacrejs/' + platform]: CLI_VERSION,
      '@nacrejs/types': CLI_VERSION,
      typescript: TYPESCRIPT,
    },
  };
  fs.mkdirSync(dir, { recursive: true });
  fs.writeFileSync(path.join(dir, 'package.json'), json(pkg));
  fs.writeFileSync(path.join(dir, 'nacre.config.json'), json(config));
  for (const file of ['main.js', 'tsconfig.json', ICON[platform]]) {
    fs.copyFileSync(path.join(TEMPLATES, platform, file), path.join(dir, file));
  }
  fs.writeFileSync(path.join(dir, '.gitignore'), 'node_modules/\n' + platform + '/\n');
  console.log('Created ' + shown(dir) + ': ' + PLATFORM_NAMES[platform] + ' app ' + JSON.stringify(name) + ', ' + id);

  const here = path.resolve(dirArg) === process.cwd();
  const cd = here ? [] : ['cd ' + quoted(dirArg)];
  if (options.install) {
    console.log('Running npm install...');
    const npm = findExecutable('npm');
    const out = npm === null ? { status: null }
                             : run(npm, ['install'], { cwd: dir, stdio: 'inherit', shell: process.platform === 'win32' });
    if (out.status !== 0) {
      fail('npm install failed in ' + shown(dir) + '. The project files are there; run ' +
           [...cd, 'npm install', 'npm start'].join(' && ') + ' to try again');
    }
  }
  const where = platform === 'ios'
    ? 'the iOS simulator'
    : platform === 'macos'
      ? 'a macOS app window'
      : 'an Android emulator or phone';
  console.log('\nNext:\n  ' + [...cd, ...(options.install ? [] : ['npm install']), 'npm start'].join(' && ') +
              '\n\nnpm start runs nacre run: it builds the app, runs it in ' + where + ' and shows its log here.' +
              '\nEdit main.js and run it again.');
  return 0;
}

module.exports = { create };
