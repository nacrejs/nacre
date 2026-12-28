// Generating macos/ with nacre generate: project.yml, entitlements, icons, assets, URL schemes,
// infoPlist, languages, and both runtime modes (framework / source).
//
//   node --test packages/cli/test/
'use strict';

const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { test } = require('node:test');
const { makeProject, nacre, pngHeader, write, REPO } = require('./support');

function generate(opts = {}) {
  const dir = makeProject({ platform: 'macos', ...opts });
  const out = nacre(['generate', dir, ...(opts.args || ['--no-xcodegen'])]);
  const read = (file) => fs.readFileSync(path.join(dir, file), 'utf8');
  return { ...out, dir, read, exists: (file) => fs.existsSync(path.join(dir, file)) };
}

test('framework mode generates macos/project.yml embedding Nacre.xcframework', () => {
  const out = generate();
  assert.equal(out.status, 0, out.stderr);
  const yml = out.read('macos/project.yml');
  assert.match(yml, /platform: macOS/);
  assert.match(yml, /framework: Nacre\.xcframework/);
  assert.match(yml, /macOS: "14\.0"/);
  assert.match(yml, /com\.apple\.security\.cs\.allow-jit/);
  assert.equal(out.exists('macos/Nacre.xcframework/Info.plist'), true);
  assert.equal(out.exists('macos/App/AppDelegate.swift'), true);
});

test('framework copy restores macOS Versions/Current and top-level symlinks when unpacked from tarball', () => {
  const pkg = require('./support').fakeMacosPackage();
  const fw = path.join(pkg, 'Nacre.xcframework', 'macos-arm64', 'Nacre.framework', 'Versions', 'A');
  require('./support').write(path.join(fw, 'Nacre'), 'binary');
  require('./support').write(path.join(fw, 'Headers', 'Nacre.h'), '// h');
  const out = generate({ pkg });
  assert.equal(out.status, 0, out.stderr);
  const copied = path.join(out.dir, 'macos', 'Nacre.xcframework', 'macos-arm64', 'Nacre.framework');
  assert.equal(fs.readlinkSync(path.join(copied, 'Versions', 'Current')), 'A');
  assert.equal(fs.readlinkSync(path.join(copied, 'Nacre')), path.join('Versions', 'Current', 'Nacre'));
  assert.equal(fs.readlinkSync(path.join(copied, 'Headers')), path.join('Versions', 'Current', 'Headers'));
});

test('source mode references repo macos/project.yml and NacreRuntime/Nacre target', () => {
  const out = generate({ args: ['--runtime=source', '--no-xcodegen'] });
  assert.equal(out.status, 0, out.stderr);
  const yml = out.read('macos/project.yml');
  assert.match(yml, /projectReferences:/);
  assert.match(yml, /target: NacreRuntime\/Nacre/);
  assert.equal(out.exists('macos/Nacre.xcframework'), false);
  const bad = nacre(['generate', out.dir, '--runtime=source', '--runtime-path=' + REPO, '--no-xcodegen']);
  assert.equal(bad.status, 1);
  assert.match(bad.stderr, /project\.yml/);
});

test('icon.png (1024x1024) generates macOS AppIcon.appiconset; wrong size fails', () => {
  const ok = generate({ files: { 'icon.png': pngHeader(1024, 1024) } });
  assert.equal(ok.status, 0, ok.stderr);
  const contents = JSON.parse(ok.read('macos/App/Assets.xcassets/AppIcon.appiconset/Contents.json'));
  assert.equal(contents.images[0].idiom, 'mac');
  assert.equal(contents.images[0].size, '512x512');
  assert.equal(contents.images[0].scale, '2x');
  assert.match(ok.read('macos/project.yml'), /ASSETCATALOG_COMPILER_APPICON_NAME: "AppIcon"/);

  const bad = generate({ files: { 'icon.png': pngHeader(512, 512) } });
  assert.equal(bad.status, 1);
  assert.match(bad.stderr, /icon\.png/);
});

test('urlSchemes, deploymentTarget, languages, and entitlements are emitted in macos/project.yml', () => {
  const out = generate({
    config: {
      deploymentTarget: '15.0',
      languages: ['en', 'zh-Hans'],
      displayName: { en: 'Shop', 'zh-Hans': '商店' },
      urlSchemes: ['myshop'],
      entitlements: { 'com.apple.security.network.client': true },
    },
    files: { 'assets/data.txt': 'ok' },
  });
  assert.equal(out.status, 0, out.stderr);
  const yml = out.read('macos/project.yml');
  assert.match(yml, /macOS: "15\.0"/);
  assert.match(yml, /"CFBundleURLSchemes": \["myshop"\]/);
  assert.match(yml, /"com\.apple\.security\.network\.client": true/);
  assert.match(yml, /"com\.apple\.security\.cs\.allow-jit": true/);
  assert.equal(out.exists('macos/JS/assets/data.txt'), true);
  assert.equal(out.exists('macos/App/en.lproj/InfoPlist.strings'), true);
  assert.equal(out.exists('macos/App/zh-Hans.lproj/InfoPlist.strings'), true);
});
