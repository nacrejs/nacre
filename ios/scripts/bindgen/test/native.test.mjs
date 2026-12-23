import assert from 'node:assert/strict';
import fs from 'node:fs';
import { createRequire } from 'node:module';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { before, test } from 'node:test';
import { extract } from '../extract.mjs';
import { generateNative } from '../native.mjs';

const DIR = path.dirname(fileURLToPath(import.meta.url));
const REPO = path.resolve(DIR, '..', '..', '..', '..');
const HEADER = path.join(DIR, 'fixtures', 'NativeSample.h');
const ts = createRequire(path.join(REPO, 'acceptance', 'package.json'))('typescript');

const HAND = {
  classes: new Map([
    ['NSObject', {}],
    ['UIColor', {}],
  ]),
  enums: new Map(),
};

let api;
let out;

before(async () => {
  api = await extract({ framework: 'NativeSample', source: HEADER, owns: (f) => f === HEADER });
  out = generateNative({
    api,
    domain: 'native-box',
    classes: ['UIColor', 'LegacyBox', 'ModernGlass'],
    hand: HAND,
    deploymentTarget: '18.0',
    sdkMaxVersion: '26.6',
    include: {
      UIColor: ['redColor', 'glassTintColor', 'colorWithRed'],
      LegacyBox: ['isHidden', 'alpha', 'backgroundColor', 'borderColor', 'mode',
                  'child', 'parent', 'addChild', 'removeChild', 'futureMethod',
                  'modernLabel', 'applyModernReset'],
      // ModernGlass has no whitelist entry: all clean modern members are included
    },
    overrides: {
      nonConstructable: ['UIColor', 'ModernGlass'],
    },
  });
});

test('extract captures availability on categories and enum constants', () => {
  const box = api.classes.find((c) => c.name === 'LegacyBox');
  const modernLabel = box.properties.find((p) => p.name === 'modernLabel');
  const applyModern = box.methods.find((m) => m.selector === 'applyModernReset');
  assert.equal(modernLabel.introduced, '26.0');
  assert.equal(applyModern.introduced, '26.0');

  const modeEnum = api.enums.find((e) => e.name === 'BoxMode');
  const glassConst = modeEnum.constants.find((c) => c.name === 'BoxModeGlass');
  assert.equal(glassConst.introduced, '26.0');

  const glassCls = api.classes.find((c) => c.name === 'ModernGlass');
  assert.equal(glassCls.introduced, '26.0');
});

test('native codegen emits only *Gen.mm and .d.ts (no JS wrapper part)', () => {
  assert.deepEqual(Object.keys(out.files).sort(), [
    'ios/Runtime/Bridge/NacreNativeBoxGen.mm',
    'packages/types/ios/native-box.d.ts',
  ]);
  const mm = out.files['ios/Runtime/Bridge/NacreNativeBoxGen.mm'];
  assert.doesNotMatch(mm, /colorArg|colorString|ColorValue/);
  assert.match(mm, /NacreRegisterNativeClass\(/);
});

test('include whitelist prunes unrequested legacy members', () => {
  const mm = out.files['ios/Runtime/Bridge/NacreNativeBoxGen.mm'];
  const dts = out.files['packages/types/ios/native-box.d.ts'];
  assert.doesNotMatch(mm, /legacyFocusFlag/);
  assert.doesNotMatch(dts, /legacyFocusFlag/);
  assert.doesNotMatch(mm, /layoutSubviews/);
  assert.match(mm, /"backgroundColor"/);
  assert.match(mm, /"borderColor"/);
});

test('colors map to UIColor and CGColorRef bridges cleanly as UIColor', () => {
  const mm = out.files['ios/Runtime/Bridge/NacreNativeBoxGen.mm'];
  const dts = out.files['packages/types/ios/native-box.d.ts'];
  assert.match(mm, /AsNative(?:Setter)?\(0, "UIColor", true/);
  assert.match(mm, /\[UIColor colorWithCGColor:/);
  assert.match(mm, /\[\(__bridge UIColor\*\)val_ptr CGColor\]/);
  assert.match(dts, /backgroundColor: UIColor \| null;/);
  assert.match(dts, /borderColor: UIColor \| null;/);
});

test('static properties and static factory methods (instancetype) are generated', () => {
  const mm = out.files['ios/Runtime/Bridge/NacreNativeBoxGen.mm'];
  const dts = out.files['packages/types/ios/native-box.d.ts'];
  assert.match(mm, /"redColor"/);
  assert.match(mm, /\[UIColor colorWithRed:a0 green:a1 blue:a2 alpha:a3\]/);
  assert.match(mm, /ReturnNative\(\{NacreKeep\(\[ModernGlass effectWithStyle:a0\]\), "ModernGlass"\}\)/);
  assert.match(dts, /static readonly redColor: UIColor;/);
  assert.match(dts, /static colorWithRed\(/);
  assert.match(dts, /static effectWithStyle\(style: BoxMode\): _?ModernGlass;/);
});

test('@available guards classes and members with #if for SDK > sdkMaxVersion', () => {
  const mm = out.files['ios/Runtime/Bridge/NacreNativeBoxGen.mm'];
  // 26.0 member on 18.0 base: runtime @available(iOS 26.0, *), no 27.0 #if needed
  assert.match(mm, /if \(@available\(iOS 26\.0, \*\)\)/);
  // 27.0 member (> sdkMaxVersion 26.6): both #if >= 270000 and @available(iOS 27.0, *)
  assert.match(mm, /#if defined\(__IPHONE_OS_VERSION_MAX_ALLOWED\) && __IPHONE_OS_VERSION_MAX_ALLOWED >= 270000/);
  assert.match(mm, /if \(@available\(iOS 27\.0, \*\)\)/);
  // Enum constant introduced at 26.0 guarded dynamically in enum table
  assert.match(mm, /if \(@available\(iOS 26\.0, \*\)\) map\[@"glass"\] = @\(BoxModeGlass\);/);
  // constructable = false
  assert.match(mm, /d\.constructable = false;/);
  // owned vs weak getter
  assert.match(mm, /ReturnOwnedNative\("child"/);
  assert.match(mm, /ReturnNative\(\{NacreKeep\(o\.parent\), "LegacyBox"\}\)/);
});

test('generated .d.ts enforces undefined checking via tsc for members/classes newer than 18.0', () => {
  const dts = out.files['packages/types/ios/native-box.d.ts'];
  assert.match(dts, /declare var ModernGlass: \(typeof _ModernGlass\) \| undefined;/);
  assert.match(dts, /get modernLabel\(\): string \| null \| undefined;/);
  assert.match(dts, /set modernLabel\(value: string \| null\);/);
  assert.match(dts, /futureMethod\?\(\): void;/);
  assert.match(dts, /static readonly glassTintColor\?: UIColor;/);

  // Compile check with real TypeScript under strictNullChecks
  const preamble = `
    declare class EventTarget {
      addEventListener(type: string, cb: any): void;
      removeEventListener(type: string, cb: any): void;
      dispatchEvent(ev: any): boolean;
    }
    declare class NSObject extends EventTarget {}
  `;
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'nacre-native-ts-'));
  try {
    const checkErrors = (usage) => {
      const file = path.join(dir, 'test.ts');
      fs.writeFileSync(file, preamble + '\n' + dts + '\n' + usage);
      const program = ts.createProgram([file], {
        strict: true,
        noEmit: true,
        target: ts.ScriptTarget.ES2022,
        lib: ['lib.es2022.d.ts'],
      });
      return ts.getPreEmitDiagnostics(program).filter((d) => d.file && d.file.fileName === file);
    };

    // Valid narrowed usage must produce 0 diagnostics
    const okDiags = checkErrors(`
      const c = UIColor.colorWithRed(1, { green: 0, blue: 0, alpha: 1 });
      const b = new LegacyBox();
      b.backgroundColor = c;
      b.borderColor = UIColor.redColor;
      if (b.modernLabel !== undefined) {
        const s: string | null = b.modernLabel;
        void s;
      }
      b.futureMethod?.();
      if (typeof ModernGlass !== 'undefined') {
        const g: ModernGlass = ModernGlass.effectWithStyle('plain');
        g.spacing = 4;
        if (g.prefersAdaptive !== undefined) {
          const p: boolean = g.prefersAdaptive;
          void p;
        }
      }
    `);
    assert.deepEqual(okDiags.map((d) => d.messageText), []);

    // Unchecked 26+ class/member access MUST produce TypeScript errors
    const badDiags = checkErrors(`
      const g = ModernGlass.effectWithStyle('plain');
      const b = new LegacyBox();
      const sBad: string | null = b.modernLabel;
      b.futureMethod();
      void g; void sBad;
    `);
    assert.ok(badDiags.length >= 3, 'Expected TS errors when accessing unguarded 26+/27+ APIs');
  } finally {
    fs.rmSync(dir, { recursive: true, force: true });
  }
});
