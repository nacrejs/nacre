import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { after, before, test } from 'node:test';
import { describeEnum, extract, sdkPath } from '../bindgen/extract.mjs';
import { generateNative } from '../bindgen/native.mjs';

let tmpDir;
let headerPath;
let sourceText;
let clangApi = null;

function syntheticEnum(name, snippet, constants) {
  const begin = Buffer.byteLength(sourceText.slice(0, sourceText.indexOf(snippet)));
  const end = begin + Buffer.byteLength(snippet.slice(0, snippet.lastIndexOf('}') + 1)) - 1;
  return describeEnum({
    name,
    _file: headerPath,
    _begin: begin,
    _end: end,
    fixedUnderlyingType: { qualType: 'NSInteger' },
    inner: constants.map(({ constName, constText, value }) => {
      const cBegin = Buffer.byteLength(sourceText.slice(0, sourceText.indexOf(constText)));
      return {
        kind: 'EnumConstantDecl',
        name: constName,
        _file: headerPath,
        _begin: cBegin,
        inner: [{ kind: 'IntegerLiteral', value: String(value) }],
      };
    }),
  });
}

before(async () => {
  tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'nacre-bindgen-enum-test-'));
  headerPath = path.join(tmpDir, 'SampleEnumAvail.h');
  const legacyBlock = [
    'NS_ENUM(NSInteger, LegacyBezelStyle) {',
    '  LegacyBezelStylePush = 1,',
    '  LegacyBezelStyleFlexiblePush = 2,',
    '  LegacyBezelStyleGlass API_AVAILABLE(macos(26.0)) = 16,',
    '};',
  ].join('\n');
  const modernBlock = [
    'NS_ENUM(NSInteger, ModernTrailEnum) {',
    '  ModernTrailEnumBase = 0,',
    '  ModernTrailEnumFuture API_AVAILABLE(macos(26.0)) = 1,',
    '} API_AVAILABLE(macos(15.0));',
  ].join('\n');
  sourceText = [
    '#import <Foundation/Foundation.h>',
    '',
    'typedef ' + legacyBlock,
    '',
    'typedef ' + modernBlock,
    '',
    '@interface SampleEnumTarget : NSObject',
    '@property (nonatomic) LegacyBezelStyle style;',
    '@end',
    '',
  ].join('\n');
  fs.writeFileSync(headerPath, sourceText);

  if (process.platform === 'darwin') {
    const sdk = sdkPath();
    clangApi = await extract({
      framework: 'SampleEnumAvail',
      source: headerPath,
      owns: (file) => file === headerPath,
      clangArgs: ['-isysroot', sdk, '-target', 'arm64-apple-macos14.0'],
    });
  }
});

after(() => {
  if (tmpDir) fs.rmSync(tmpDir, { recursive: true, force: true });
});

test('describeEnum ignores constant API_AVAILABLE inside body and preserves trailing enum availability', () => {
  const legacy = syntheticEnum('LegacyBezelStyle', 'NS_ENUM(NSInteger, LegacyBezelStyle) {\n  LegacyBezelStylePush = 1,\n  LegacyBezelStyleFlexiblePush = 2,\n  LegacyBezelStyleGlass API_AVAILABLE(macos(26.0)) = 16,\n}', [
    { constName: 'LegacyBezelStylePush', constText: 'LegacyBezelStylePush = 1,', value: 1 },
    { constName: 'LegacyBezelStyleFlexiblePush', constText: 'LegacyBezelStyleFlexiblePush = 2,', value: 2 },
    { constName: 'LegacyBezelStyleGlass', constText: 'LegacyBezelStyleGlass API_AVAILABLE(macos(26.0)) = 16,', value: 16 },
  ]);
  assert.equal(legacy.introduced, undefined);
  assert.equal(legacy.constants.find((c) => c.name === 'LegacyBezelStylePush').introduced, undefined);
  assert.equal(legacy.constants.find((c) => c.name === 'LegacyBezelStyleGlass').introduced, '26.0');

  const modern = syntheticEnum('ModernTrailEnum', 'NS_ENUM(NSInteger, ModernTrailEnum) {\n  ModernTrailEnumBase = 0,\n  ModernTrailEnumFuture API_AVAILABLE(macos(26.0)) = 1,\n}', [
    { constName: 'ModernTrailEnumBase', constText: 'ModernTrailEnumBase = 0,', value: 0 },
    { constName: 'ModernTrailEnumFuture', constText: 'ModernTrailEnumFuture API_AVAILABLE(macos(26.0)) = 1,', value: 1 },
  ]);
  assert.equal(modern.introduced, '15.0');
  assert.equal(modern.constants.find((c) => c.name === 'ModernTrailEnumBase').introduced, undefined);
  assert.equal(modern.constants.find((c) => c.name === 'ModernTrailEnumFuture').introduced, '26.0');

  const out = generateNative({
    api: {
      classes: [{
        name: 'SampleEnumTarget',
        super: 'NSObject',
        protocols: [],
        deprecated: false,
        unavailable: false,
        properties: [{
          name: 'style',
          getter: null,
          type: 'LegacyBezelStyle',
          nullable: null,
          readonly: false,
          ownership: 'assign',
          static: false,
          deprecated: false,
          unavailable: false,
        }],
        methods: [],
      }],
      protocols: [],
      enums: [legacy],
      structs: [],
      typedStrings: [],
      typedefs: { LegacyBezelStyle: 'enum LegacyBezelStyle' },
    },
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

test('real clang extract does not pollute legacy enum constants with macOS 26.0', {
  skip: process.platform !== 'darwin' ? 'requires macOS SDK / xcrun' : false,
}, () => {
  const legacy = clangApi.enums.find((e) => e.name === 'LegacyBezelStyle');
  assert.ok(legacy);
  assert.equal(legacy.introduced, undefined);
  assert.equal(legacy.constants.find((c) => c.name === 'LegacyBezelStylePush').introduced, undefined);
  assert.equal(legacy.constants.find((c) => c.name === 'LegacyBezelStyleGlass').introduced, '26.0');

  const modern = clangApi.enums.find((e) => e.name === 'ModernTrailEnum');
  assert.ok(modern);
  assert.equal(modern.introduced, '15.0');
});
