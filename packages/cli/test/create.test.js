// nacre create <dir>: a new project with everything needed to run it.
//
//   node --test packages/cli/test/
//
// The command writes package.json, nacre.config.json, tsconfig.json, main.js, the default icon and
// .gitignore, then runs npm install in the new directory (npm is a stub here). The @nacrejs
// packages in package.json are pinned to exactly the version of the @nacrejs/cli that created the
// project: all @nacrejs packages are released together at one version.
'use strict';

const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { test } = require('node:test');
const {
  CLI_VERSION, IOS_PKG, ANDROID_PKG, MACOS_PKG, tmp, write, stubs, nacre,
} = require('./support');
const { pngSize } = require('../lib/common.js');

const TEMPLATES = path.resolve(__dirname, '..', 'templates');

/** Run nacre create inside a new temporary directory, with npm stubbed */
function create(args, { state = {}, cwd } = {}) {
  const at = cwd || tmp('nacre-cli-create-');
  const stub = stubs(state, { tools: ['npm'] });
  const out = nacre(['create', ...args], { cwd: at, env: stub.env });
  const read = (file) => fs.readFileSync(path.join(at, file), 'utf8');
  const json = (file) => JSON.parse(read(file));
  return { ...out, cwd: at, stub, read, json, exists: (file) => fs.existsSync(path.join(at, file)) };
}

// ---- --platform ----

test('no --platform and no terminal to ask in: error, nothing is written', () => {
  const out = create(['my-app']);
  assert.equal(out.status, 1);
  assert.equal(out.stderr.trim(), 'nacre: --platform must be "ios", "android", or "macos"');
  assert.equal(out.exists('my-app'), false);
});

test('--platform with another value: the same error', () => {
  const out = create(['my-app', '--platform', 'web']);
  assert.equal(out.status, 1);
  assert.match(out.stderr, /^nacre: --platform must be "ios", "android", or "macos"/);
  assert.equal(out.exists('my-app'), false);
});

test('--platform=ios and --platform ios are the same', () => {
  const a = create(['app', '--platform=ios', '--no-install']);
  const b = create(['app', '--platform', 'ios', '--no-install']);
  assert.equal(a.status, 0, a.stderr);
  assert.equal(b.status, 0, b.stderr);
  assert.equal(a.read('app/nacre.config.json'), b.read('app/nacre.config.json'));
});

test('no directory: error with usage', () => {
  const out = create(['--platform', 'ios']);
  assert.equal(out.status, 1);
  assert.match(out.stderr, /^nacre: create needs a directory/);
});

// ---- The directory ----

test('a directory that already has files: error, the files are untouched', () => {
  const cwd = tmp('nacre-cli-create-');
  write(path.join(cwd, 'app', 'notes.txt'), 'mine');
  const out = create(['app', '--platform', 'ios', '--no-install'], { cwd });
  assert.equal(out.status, 1);
  assert.match(out.stderr, /^nacre: .*app is not empty/);
  assert.deepEqual(fs.readdirSync(path.join(cwd, 'app')), ['notes.txt']);
});

test('a directory with only .git: allowed', () => {
  const cwd = tmp('nacre-cli-create-');
  fs.mkdirSync(path.join(cwd, 'app', '.git'), { recursive: true });
  const out = create(['app', '--platform', 'ios', '--no-install'], { cwd });
  assert.equal(out.status, 0, out.stderr);
  assert.equal(out.exists('app/main.js'), true);
});

test('a file where the directory should be: error', () => {
  const cwd = tmp('nacre-cli-create-');
  write(path.join(cwd, 'app'), 'a file');
  const out = create(['app', '--platform', 'ios', '--no-install'], { cwd });
  assert.equal(out.status, 1);
  assert.match(out.stderr, /^nacre: /);
});

test('. creates the project in the current directory when it is empty', () => {
  const cwd = path.join(tmp('nacre-cli-create-'), 'flower-shop');
  fs.mkdirSync(cwd);
  const out = create(['.', '--platform', 'ios', '--no-install'], { cwd });
  assert.equal(out.status, 0, out.stderr);
  assert.equal(out.exists('main.js'), true);
  assert.equal(out.json('nacre.config.json').name, 'FlowerShop');
});

test('. in a directory that is not empty: error', () => {
  const cwd = tmp('nacre-cli-create-');
  write(path.join(cwd, 'index.html'), '');
  const out = create(['.', '--platform', 'ios', '--no-install'], { cwd });
  assert.equal(out.status, 1);
  assert.match(out.stderr, /is not empty/);
});

// ---- Name and ID ----

test('the name comes from the directory name, made of letters and digits; the ID from the name', () => {
  const cases = [
    ['my-shop', 'MyShop', 'com.example.myshop'],
    ['hello_world 2', 'HelloWorld2', 'com.example.helloworld2'],
    ['2048', 'App2048', 'com.example.app2048'],
    ['我的应用', 'App', 'com.example.app'],
  ];
  for (const [dir, name, id] of cases) {
    const ios = create([dir, '--platform', 'ios', '--no-install']);
    assert.equal(ios.status, 0, ios.stderr);
    const config = ios.json(dir + '/nacre.config.json');
    assert.equal(config.name, name, dir);
    assert.equal(config.bundleId, id, dir);
    const android = create([dir, '--platform', 'android', '--no-install']);
    assert.equal(android.status, 0, android.stderr);
    assert.equal(android.json(dir + '/nacre.config.json').applicationId, id, dir);
    const macos = create([dir, '--platform', 'macos', '--no-install']);
    assert.equal(macos.status, 0, macos.stderr);
    assert.equal(macos.json(dir + '/nacre.config.json').bundleId, id, dir);
  }
});

test('--name and --id are used as given', () => {
  const out = create(['app', '--platform', 'android', '--name', 'Flower Shop', '--id', 'com.acme.flowers', '--no-install']);
  assert.equal(out.status, 0, out.stderr);
  const config = out.json('app/nacre.config.json');
  assert.equal(config.name, 'Flower Shop');
  assert.equal(config.applicationId, 'com.acme.flowers');
});

test('--id that is not a valid bundle ID or package name: error, nothing is written', () => {
  for (const [platform, id] of [['ios', 'shop'], ['ios', 'com..shop'], ['ios', 'com.example.shop_1'],
                                ['android', 'com.1shop'], ['android', 'shop'], ['android', 'com.example.my-shop']]) {
    const out = create(['app', '--platform', platform, '--id', id, '--no-install']);
    assert.equal(out.status, 1, platform + ' ' + id);
    assert.match(out.stderr, /^nacre: /);
    assert.ok(out.stderr.includes(JSON.stringify(id)), out.stderr);
    assert.equal(out.exists('app'), false);
  }
});

test('--name with characters a project name cannot have: error', () => {
  const out = create(['app', '--platform', 'ios', '--name', 'a/b', '--no-install']);
  assert.equal(out.status, 1);
  assert.match(out.stderr, /^nacre: --name/);
});

// ---- What is written ----

test('iOS: the files written', () => {
  const out = create(['shop', '--platform', 'ios', '--no-install']);
  assert.equal(out.status, 0, out.stderr);
  assert.deepEqual(fs.readdirSync(path.join(out.cwd, 'shop')).sort(),
                   ['.gitignore', 'icon.png', 'main.js', 'nacre.config.json', 'package.json', 'tsconfig.json']);
  assert.deepEqual(out.read('shop/.gitignore').split('\n').filter(Boolean), ['node_modules/', 'ios/']);
  assert.equal(out.read('shop/main.js'), fs.readFileSync(path.join(TEMPLATES, 'ios', 'main.js'), 'utf8'));
  assert.equal(out.read('shop/tsconfig.json'), fs.readFileSync(path.join(TEMPLATES, 'ios', 'tsconfig.json'), 'utf8'));
  assert.deepEqual(pngSize(path.join(out.cwd, 'shop', 'icon.png')), { width: 1024, height: 1024 });
});

test('Android: the files written', () => {
  const out = create(['shop', '--platform', 'android', '--no-install']);
  assert.equal(out.status, 0, out.stderr);
  assert.deepEqual(fs.readdirSync(path.join(out.cwd, 'shop')).sort(),
                   ['.gitignore', 'icon-foreground.png', 'main.js', 'nacre.config.json', 'package.json', 'tsconfig.json']);
  assert.deepEqual(out.read('shop/.gitignore').split('\n').filter(Boolean), ['node_modules/', 'android/']);
  assert.equal(out.read('shop/main.js'), fs.readFileSync(path.join(TEMPLATES, 'android', 'main.js'), 'utf8'));
  assert.deepEqual(pngSize(path.join(out.cwd, 'shop', 'icon-foreground.png')), { width: 432, height: 432 });
});

test('macOS: the files written', () => {
  const out = create(['shop', '--platform', 'macos', '--no-install']);
  assert.equal(out.status, 0, out.stderr);
  assert.deepEqual(fs.readdirSync(path.join(out.cwd, 'shop')).sort(),
                   ['.gitignore', 'icon.png', 'main.js', 'nacre.config.json', 'package.json', 'tsconfig.json']);
  assert.deepEqual(out.read('shop/.gitignore').split('\n').filter(Boolean), ['node_modules/', 'macos/']);
  assert.equal(out.read('shop/main.js'), fs.readFileSync(path.join(TEMPLATES, 'macos', 'main.js'), 'utf8'));
  assert.equal(out.read('shop/tsconfig.json'), fs.readFileSync(path.join(TEMPLATES, 'macos', 'tsconfig.json'), 'utf8'));
  assert.deepEqual(pngSize(path.join(out.cwd, 'shop', 'icon.png')), { width: 1024, height: 1024 });
});

test('nacre.config.json: platform, name, ID, a light and dark launch screen background on iOS/Android, iconBackground on Android', () => {
  const ios = create(['shop', '--platform', 'ios', '--no-install']).json('shop/nacre.config.json');
  assert.deepEqual(ios, {
    platform: 'ios', name: 'Shop', bundleId: 'com.example.shop',
    launchScreen: { light: '#ffffff', dark: '#101826' },
  });
  const android = create(['shop', '--platform', 'android', '--no-install']).json('shop/nacre.config.json');
  assert.deepEqual(android, {
    platform: 'android', name: 'Shop', applicationId: 'com.example.shop',
    launchScreen: { light: '#ffffff', dark: '#101826' }, iconBackground: '#ffffff',
  });
  const macos = create(['shop', '--platform', 'macos', '--no-install']).json('shop/nacre.config.json');
  assert.deepEqual(macos, {
    platform: 'macos', name: 'Shop', bundleId: 'com.example.shop',
  });
});

test('package.json: the @nacrejs packages pinned to exactly this version, typescript, check and start', () => {
  for (const platform of ['ios', 'android', 'macos']) {
    const pkg = create(['flower-shop', '--platform', platform, '--no-install']).json('flower-shop/package.json');
    assert.equal(pkg.name, 'flower-shop');
    assert.equal(pkg.private, true);
    assert.deepEqual(pkg.scripts, { check: 'tsc --noEmit', start: 'nacre run' });
    assert.deepEqual(pkg.devDependencies, {
      '@nacrejs/cli': CLI_VERSION,
      ['@nacrejs/' + platform]: CLI_VERSION,
      '@nacrejs/types': CLI_VERSION,
      typescript: '^5.9.0',
    });
    assert.equal(pkg.dependencies, undefined);
  }
});

test('package.json name: lowercase, made safe for npm', () => {
  const out = create(['My Shop!', '--platform', 'ios', '--no-install']);
  assert.equal(out.status, 0, out.stderr);
  assert.equal(out.json('My Shop!/package.json').name, 'my-shop');
});

test('main.js references the types of its platform and has no import or export', () => {
  const ios = fs.readFileSync(path.join(TEMPLATES, 'ios', 'main.js'), 'utf8');
  const android = fs.readFileSync(path.join(TEMPLATES, 'android', 'main.js'), 'utf8');
  const macos = fs.readFileSync(path.join(TEMPLATES, 'macos', 'main.js'), 'utf8');
  assert.match(ios.split('\n')[0], /^\/\/\/ <reference types="@nacrejs\/types" \/>$/);
  assert.match(android.split('\n')[0], /^\/\/\/ <reference types="@nacrejs\/types\/android" \/>$/);
  assert.match(macos.split('\n')[0], /^\/\/\/ <reference types="@nacrejs\/types\/macos" \/>$/);
  for (const text of [ios, android, macos]) assert.doesNotMatch(text, /^\s*(import|export)\b/m);
  assert.match(ios, /sceneconnect/);
  assert.match(android, /activitycreate/);
  assert.match(macos, /applicationdidfinishlaunching/);
});

// ---- npm install ----

test('without --no-install: npm install runs in the new directory', () => {
  const out = create(['shop', '--platform', 'ios']);
  assert.equal(out.status, 0, out.stderr);
  const calls = out.stub.log().filter((call) => call.tool === 'npm');
  assert.equal(calls.length, 1);
  assert.deepEqual(calls[0].args, ['install']);
  assert.equal(calls[0].cwd, path.join(out.cwd, 'shop'));
});

test('--no-install: npm is not run', () => {
  const out = create(['shop', '--platform', 'ios', '--no-install']);
  assert.equal(out.status, 0, out.stderr);
  assert.deepEqual(out.stub.calls('npm'), []);
});

test('npm install fails: the files stay, the error says to run it again', () => {
  const out = create(['shop', '--platform', 'android'], { state: { npmStatus: 1 } });
  assert.equal(out.status, 1);
  assert.match(out.stderr, /^nacre: npm install failed/m);
  assert.match(out.stderr, /npm install/);
  assert.equal(out.exists('shop/main.js'), true);
  assert.equal(out.exists('shop/package.json'), true);
});

test('what to do next: cd into the project and npm start', () => {
  const out = create(['shop', '--platform', 'ios']);
  assert.match(out.stdout, /cd shop && npm start/);
  const here = path.join(tmp('nacre-cli-create-'), 'shop');
  fs.mkdirSync(here);
  const dot = create(['.', '--platform', 'ios', '--no-install'], { cwd: here });
  assert.match(dot.stdout, /npm install && npm start/);
  assert.doesNotMatch(dot.stdout, /cd /);
});

// ---- The project created is one generate accepts ----

test('the created project generates as is (icon, launch screen and icon background accepted)', () => {
  for (const [platform, pkg] of [['ios', IOS_PKG], ['android', ANDROID_PKG], ['macos', MACOS_PKG]]) {
    const out = create(['shop', '--platform', platform, '--no-install']);
    assert.equal(out.status, 0, out.stderr);
    const dir = path.join(out.cwd, 'shop');
    // What npm install would put there: the platform package, and the other devDependencies
    for (const name of Object.keys(out.json('shop/package.json').devDependencies)) {
      const at = path.join(dir, 'node_modules', ...name.split('/'));
      fs.mkdirSync(path.dirname(at), { recursive: true });
      if (name === '@nacrejs/' + platform) fs.symlinkSync(pkg, at, 'dir');
      else write(path.join(at, 'package.json'), JSON.stringify({ name, version: '1.0.0' }));
    }
    const generated = nacre(['generate', dir, '--runtime=source', '--no-xcodegen']);
    assert.equal(generated.status, 0, platform + ': ' + generated.stderr);
  }
});
