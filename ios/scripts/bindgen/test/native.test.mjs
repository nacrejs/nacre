import assert from 'node:assert/strict';
import fs from 'node:fs';
import { createRequire } from 'node:module';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { before, test } from 'node:test';
import { extract } from '../extract.mjs';
import { generateNative, validateEventsSpec } from '../native.mjs';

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

test('events and eventClasses generate Event subclasses, EventMap JSDoc, and listeners', () => {
  const res = generateNative({
    api,
    domain: 'native-events',
    classes: ['LegacyBox'],
    hand: HAND,
    deploymentTarget: '18.0',
    sdkMaxVersion: '26.6',
    include: { LegacyBox: ['isHidden'] },
    eventClasses: {
      LegacyBoxBaseEvent: {
        fields: { detail: 'string' },
      },
      LegacyBoxBeforeInputEvent: {
        extends: 'LegacyBoxBaseEvent',
        fields: { range: 'NSRange' },
      },
      LegacyBoxRequiredEvent: {
        requiredInit: true,
        fields: { position: "'start' | 'end'" },
      },
    },
    events: {
      LegacyBox: {
        typeAlias: 'LegacyBoxEventType',
        typeAliasOmit: ['change'],
        types: {
          change: { dispatch: 'async' },
          layout: { dispatch: 'sync-now' },
          beforeinput: {
            event: 'LegacyBoxBeforeInputEvent',
            dispatch: 'sync-cancel',
            delegate: 'LegacyBoxDelegate#boxShouldChange:',
            onPrevent: 'returnFalse',
          },
          linkclick: {
            event: 'LegacyBoxRequiredEvent',
            dispatch: 'sync-cancel',
            delegate: 'LegacyBoxDelegate#boxActionForLink:',
            onPrevent: 'returnNil',
          },
          beforedragend: {
            dispatch: 'sync-answer',
            delegate: 'LegacyBoxDelegate#boxWillEndDragging:',
            answerField: 'targetOffset',
          },
        },
      },
    },
  });

  const dts = res.files['packages/types/ios/native-events.d.ts'];
  assert.match(dts, /declare class LegacyBoxBaseEvent extends Event \{\s*constructor\(type: string, init\?: EventInit & Partial<Pick<LegacyBoxBaseEvent, 'detail'>>\);\s*readonly detail: string;\s*\}/);
  assert.match(dts, /declare class LegacyBoxBeforeInputEvent extends LegacyBoxBaseEvent \{\s*constructor\(type: string, init\?: EventInit & Partial<Pick<LegacyBoxBeforeInputEvent, 'detail' \| 'range'>>\);\s*readonly range: NSRange;\s*\}/);
  assert.match(dts, /declare class LegacyBoxRequiredEvent extends Event \{\s*constructor\(type: string, init: EventInit & \{ position: 'start' \| 'end' \}\);\s*readonly position: 'start' \| 'end';\s*\}/);
  assert.match(dts, /type LegacyBoxEventType = 'layout' \| 'beforeinput' \| 'linkclick' \| 'beforedragend';/);
  assert.match(dts, /interface LegacyBoxEventMap \{/);
  assert.match(dts, /Cancelable via `preventDefault\(\)` \(`LegacyBoxDelegate#boxShouldChange:` -> `returnFalse`\)/);
  assert.match(dts, /'beforeinput': LegacyBoxBeforeInputEvent;/);
  assert.match(dts, /Cancelable via `preventDefault\(\)` \(`LegacyBoxDelegate#boxActionForLink:` -> `returnNil`\)/);
  assert.match(dts, /Synchronous field answer \(`targetOffset` on `LegacyBoxDelegate#boxWillEndDragging:`\)/);
  assert.match(dts, /Synchronous frame-level notification; not cancelable\./);
  assert.match(dts, /addEventListener<K extends keyof LegacyBoxEventMap>\(type: K, callback: \(\(event: LegacyBoxEventMap\[K\]\) => void\) \| null, options\?: AddEventListenerOptions\): void;/);
  assert.match(dts, /addEventListener\(type: string, callback: EventListener \| null, options\?: AddEventListenerOptions\): void;/);
  assert.match(dts, /removeEventListener<K extends keyof LegacyBoxEventMap>\(type: K, callback: \(\(event: LegacyBoxEventMap\[K\]\) => void\) \| null\): void;/);
});

test('events schema validates dispatch, onPrevent, answerField, and externalMap contracts', () => {
  const baseArgs = {
    api,
    domain: 'native-events-check',
    classes: ['LegacyBox'],
    hand: HAND,
    include: { LegacyBox: ['isHidden'] },
  };
  assert.throws(() => generateNative({
    ...baseArgs,
    events: {
      LegacyBox: {
        types: { bad: { dispatch: 'unknown' } },
      },
    },
  }), /dispatch/);
  assert.throws(() => generateNative({
    ...baseArgs,
    events: {
      LegacyBox: {
        types: {
          beforebegin: { dispatch: 'sync-cancel', delegate: 'BoxDelegate#shouldBegin:' },
        },
      },
    },
  }), /onPrevent/);
  assert.throws(() => generateNative({
    ...baseArgs,
    events: {
      LegacyBox: {
        types: {
          beforebegin: {
            dispatch: 'sync-cancel',
            delegate: 'BoxDelegate#shouldBegin:',
            onPrevent: 'invalidPolicy',
          },
        },
      },
    },
  }), /onPrevent/);
  assert.throws(() => generateNative({
    ...baseArgs,
    events: {
      LegacyBox: {
        types: {
          beforedragend: {
            dispatch: 'sync-answer',
            delegate: 'BoxDelegate#willEndDragging:',
          },
        },
      },
    },
  }), /answerField/);
  assert.throws(() => generateNative({
    ...baseArgs,
    events: {
      UnknownClass: {
        types: { click: { dispatch: 'async' } },
      },
    },
  }), /UnknownClass/);
  assert.throws(() => generateNative({
    ...baseArgs,
    events: {
      LegacyBox: {
        types: {
          click: { dispatch: 'async', onPrevent: 'returnFalse' },
        },
      },
    },
  }), /onPrevent/);
});

test('all domain manifests pass events schema validation and support externalMap / untypedOverload', () => {
  const res = generateNative({
    api,
    domain: 'native-events-ext',
    classes: ['LegacyBox', 'UIColor'],
    hand: HAND,
    include: { LegacyBox: ['isHidden'], UIColor: ['redColor'] },
    events: {
      LegacyBox: { externalMap: true },
      UIColor: {
        untypedOverload: false,
        types: { change: { dispatch: 'async' } },
      },
    },
  });
  const dts = res.files['packages/types/ios/native-events-ext.d.ts'];
  assert.doesNotMatch(dts, /interface LegacyBoxEventMap/);
  assert.match(dts, /addEventListener<K extends keyof LegacyBoxEventMap>/);
  const colorBlock = dts.slice(dts.indexOf('declare class UIColor'));
  assert.match(colorBlock, /addEventListener<K extends keyof UIColorEventMap>/);
  assert.doesNotMatch(colorBlock, /addEventListener\(type: string, callback: EventListener/);

  const domainsDir = path.join(DIR, '..', 'domains');
  const domainFiles = fs.readdirSync(domainsDir).filter((f) => f.endsWith('.json')).sort();
  assert.ok(domainFiles.length > 0);
  let totalEvents = 0;
  let syncCancelCount = 0;
  for (const file of domainFiles) {
    const manifest = JSON.parse(fs.readFileSync(path.join(domainsDir, file), 'utf8'));
    const validated = validateEventsSpec(
      manifest.classes || [],
      manifest.events || {},
      manifest.eventClasses || {},
    );
    for (const evGroup of validated.events.values()) {
      for (const ev of evGroup.types.values()) {
        totalEvents++;
        if (ev.dispatch === 'sync-cancel') syncCancelCount++;
      }
    }
  }
  assert.ok(totalEvents > 0);
  assert.equal(syncCancelCount, 11);
});
