import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { after, before, test } from 'node:test';
import { extract, sdkPath } from '../bindgen/extract.mjs';
import { generateNative } from '../bindgen/native.mjs';

let tmpDir;
let headerPath;
let api;

before(async () => {
  tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'nacre-bindgen-enum-test-'));
  headerPath = path.join(tmpDir, 'SampleEnumAvail.h');
  fs.writeFileSync(headerPath, [
    '#import <Foundation/Foundation.h>',
    '',
    'typedef NS_ENUM(NSInteger, LegacyBezelStyle) {',
    '  LegacyBezelStylePush = 1,',
    '  LegacyBezelStyleFlexiblePush = 2,',
    '  LegacyBezelStyleGlass API_AVAILABLE(macos(26.0)) = 16,',
    '};',
    '',
    'typedef NS_ENUM(NSInteger, ModernTrailEnum) {',
    '  ModernTrailEnumBase = 0,',
    '  ModernTrailEnumFuture API_AVAILABLE(macos(26.0)) = 1,',
    '} API_AVAILABLE(macos(15.0));',
    '',
    '@interface SampleEnumTarget : NSObject',
    '@property (nonatomic) LegacyBezelStyle style;',
    '@end',
    '',
  ].join('\n'));

  const sdk = sdkPath();
  api = await extract({
    framework: 'SampleEnumAvail',
    source: headerPath,
    owns: (file) => file === headerPath,
    clangArgs: ['-isysroot', sdk, '-target', 'arm64-apple-macos14.0'],
  });
});

after(() => {
  if (tmpDir) fs.rmSync(tmpDir, { recursive: true, force: true });
});

test('constant API_AVAILABLE inside enum body does not pollute enum.introduced', () => {
  const legacy = api.enums.find((e) => e.name === 'LegacyBezelStyle');
  assert.ok(legacy);
  assert.equal(legacy.introduced, undefined);
  const push = legacy.constants.find((c) => c.name === 'LegacyBezelStylePush');
  const glass = legacy.constants.find((c) => c.name === 'LegacyBezelStyleGlass');
  assert.equal(push.introduced, undefined);
  assert.equal(glass.introduced, '26.0');
});

test('enum-level API_AVAILABLE after closing brace is preserved without being overwritten by body constants', () => {
  const modern = api.enums.find((e) => e.name === 'ModernTrailEnum');
  assert.ok(modern);
  assert.equal(modern.introduced, '15.0');
  const base = modern.constants.find((c) => c.name === 'ModernTrailEnumBase');
  const future = modern.constants.find((c) => c.name === 'ModernTrailEnumFuture');
  assert.equal(base.introduced, undefined);
  assert.equal(future.introduced, '26.0');
});

test('generateNative does not guard legacy enum constants or helpers with macOS 26.0', () => {
  const out = generateNative({
    api,
    domain: 'sample-enum',
    classes: ['SampleEnumTarget'],
    hand: { classes: new Map([['NSObject', {}]]), enums: new Map() },
    deploymentTarget: '14.0',
    sdkMaxVersion: '15.5',
    include: { SampleEnumTarget: ['style'] },
  });
  const mm = out.files['macos/Runtime/Bridge/NacreSampleEnumGen.mm'];
  assert.ok(mm);
  assert.match(mm, /\n    map\[@"push"\] = @\(LegacyBezelStylePush\);/);
  assert.match(mm, /if \(@available\(macOS 26\.0, \*\)\) map\[@"glass"\] = @\(LegacyBezelStyleGlass\);/);
  assert.doesNotMatch(mm, /SampleEnumLegacyBezelStyleFromName\(const std::string& name, LegacyBezelStyle\* out\) API_AVAILABLE\(macos\(26\.0\)\)/);
  assert.doesNotMatch(mm, /if \(@available\(macOS 26\.0, \*\)\) map\[@"push"\]/);
});
