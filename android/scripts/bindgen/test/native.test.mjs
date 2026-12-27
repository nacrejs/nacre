// Direct C++ JNI + TypeScript native codegen tests for android/scripts/bindgen/native.mjs.
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import path from 'node:path';
import { test } from 'node:test';
import { fileURLToPath } from 'node:url';
import { extractAndroid } from '../extract.mjs';
import { generateNative, validateEventsSpec } from '../native.mjs';
import { fixture } from './fixture.mjs';

const DIR = path.dirname(fileURLToPath(import.meta.url));
const REPO = path.resolve(DIR, '..', '..', '..', '..');
const ts = createRequire(path.join(REPO, 'acceptance-android', 'package.json'))('typescript');

const api = extractAndroid({
  jar: fixture().jar,
  annotations: fixture().annotations,
  apiVersions: fixture().apiVersions,
  packages: ['android.fixture.', 'android.view.'],
});

const run = (override = {}) => generateNative({
  api,
  domain: 'gadget-native',
  classes: ['android.fixture.Base', 'android.fixture.Gadget', 'android.fixture.Knob'],
  minSdk: 30,
  include: {
    'android.fixture.Base': ['visible'],
    'android.fixture.Gadget': [
      'orientation', 'isEnabled', 'label', 'progress', 'tint', 'alpha',
      'edges', 'overScrollMode', 'urlString', 'child', 'mode', 'fallback',
      'strict', 'duration', 'fresh', 'reset', 'canScroll', 'create',
      'scrollTo(int,int)',
    ],
    'android.fixture.Knob': ['style', 'turns', 'title', 'ringColor', 'isSpinning', 'spin', 'lean', 'mode'],
  },
  ctor: {
    'android.fixture.Base': 'nonConstructable',
    'android.fixture.Gadget': 'default',
    'android.fixture.Knob': 'default',
  },
  hostClass: {
    'android.fixture.Knob': 'nacre/runtime/NacreKnob',
  },
  constants: {
    'android.fixture.Gadget': ['HORIZONTAL', 'VERTICAL', 'NAME'],
  },
  eventClasses: {
    GadgetTapEvent: {
      fields: {
        x: 'number',
        y: 'number',
      },
    },
  },
  events: {
    'android.fixture.Gadget': {
      types: {
        tap: { dispatch: 'async', listener: 'Gadget.OnTapListener#onTap' },
        beforetap: {
          event: 'GadgetTapEvent',
          dispatch: 'sync-cancel',
          listener: 'Gadget.OnTapListener#onTap',
          onPrevent: 'returnTrue',
        },
        scroll: { dispatch: 'sync-now', listener: 'View.OnScrollChangeListener#onScrollChange' },
      },
    },
  },
  knownTypes: new Set(['Activity', 'View']),
  ...override,
});

function compileDts(dtsText, extraPrelude = '') {
  const lib = [
    'interface EventInit { cancelable?: boolean; }',
    'declare class EventTarget {',
    '  addEventListener(type: string, cb: ((ev: Event) => void) | null, options?: { once?: boolean }): void;',
    '  removeEventListener(type: string, cb: ((ev: Event) => void) | null): void;',
    '}',
    'declare class Event {',
    '  readonly type: string;',
    '  constructor(type: string, init?: { cancelable?: boolean });',
    '  preventDefault(): void;',
    '}',
    'declare class Activity extends EventTarget { private constructor(); }',
    'declare class View extends EventTarget { constructor(activity: Activity); }',
    extraPrelude,
    dtsText,
  ].join('\n');
  const opts = { strict: true, noEmit: true, target: ts.ScriptTarget.ESNext, lib: ['lib.esnext.d.ts'], types: [] };
  const fileName = '/virtual/gadget-native.d.ts';
  const host = ts.createCompilerHost(opts);
  const origGetSourceFile = host.getSourceFile.bind(host);
  host.getSourceFile = (name, lang) => {
    if (name === fileName) return ts.createSourceFile(name, lib, lang);
    return origGetSourceFile(name, lang);
  };
  const program = ts.createProgram([fileName], opts, host);
  const diags = ts.getPreEmitDiagnostics(program);
  assert.deepEqual(diags.map((d) => ts.flattenDiagnosticMessageText(d.messageText, '\n')), []);
}

test('native codegen emits only *Gen.cpp and .d.ts (no Kotlin domain or JS wrapper)', () => {
  const out = run();
  assert.deepEqual(Object.keys(out.files).sort(), [
    'android/runtime/src/main/cpp/generated/NacreGadgetNativeGen.cpp',
    'packages/types/android/gadget-native.d.ts',
  ]);
  const cpp = out.files['android/runtime/src/main/cpp/generated/NacreGadgetNativeGen.cpp'];
  assert.match(cpp, /#include "NacreAndroidBinding\.h"/);
  assert.match(cpp, /void RegisterGadgetNativeGen\(nacre::Engine\* engine, int sdk_int\)/);
  assert.match(cpp, /engine->RegisterClass\(std::move\(d\)\)/);
});

test('include whitelist and exact overload signatures work without guessing', () => {
  const out = run();
  const cpp = out.files['android/runtime/src/main/cpp/generated/NacreGadgetNativeGen.cpp'];
  const dts = out.files['packages/types/android/gadget-native.d.ts'];

  // Excluded / deprecated / callback methods are omitted
  assert.doesNotMatch(cpp, /setOld|onAttached|dispatchPoke|onDraw|addChangeListener/);
  assert.doesNotMatch(dts, /\bold\b|onAttached|dispatchPoke|addChangeListener/);

  // Exact overload scrollTo(int,int) is included as a 2-arg method, while 3-arg is ignored
  assert.match(cpp, /Gadget_scrollTo/);
  assert.match(cpp, /env->GetMethodID\(cls, "scrollTo", "\(II\)V"\)/);
  assert.doesNotMatch(cpp, /\(IIZ\)V/);
  assert.match(dts, /scrollTo\(x: number, y: number\): void;/);
});

test('properties, ranges, colors, longs, strings, and object ownership edges generate cleanly', () => {
  const out = run();
  const cpp = out.files['android/runtime/src/main/cpp/generated/NacreGadgetNativeGen.cpp'];
  const dts = out.files['packages/types/android/gadget-native.d.ts'];

  // Range check for @FloatRange(0.0, 1.0)
  assert.match(cpp, /RangeError/);
  // @ColorInt maps to native integer ARGB
  assert.match(cpp, /Gadget_tint_Get/);
  assert.match(cpp, /Gadget_tint_Set/);
  assert.match(dts, /tint: number;/);
  // long uses AsInt64 / ReturnInt
  assert.match(cpp, /AsInt64\(/);
  assert.match(cpp, /CallLongMethod/);
  assert.match(cpp, /ReturnInt\(/);
  // Nullable string setter & getter use UTF-16 helpers
  assert.match(cpp, /AsUtf16OrNull\(/);
  assert.match(cpp, /ReturnUtf16\(/);
  // Object property ownership edge
  assert.match(cpp, /AsNativeSetter\(0, "Base", true/);
  assert.match(cpp, /call\.Own\("child", call\.Arg\(0\)\)/);
  assert.match(cpp, /ReturnNative\(/);
  assert.match(dts, /child: Base \| null;/);
  assert.match(dts, /readonly progress: number;/);
  assert.match(dts, /isEnabled: boolean;/);
  assert.match(dts, /urlString: string;/);
});

test('IntDef enums, bitmasks, and Java enums generate C++ mapping tables and union types', () => {
  const out = run();
  const cpp = out.files['android/runtime/src/main/cpp/generated/NacreGadgetNativeGen.cpp'];
  const dts = out.files['packages/types/android/gadget-native.d.ts'];

  // IntDef single enum
  assert.match(cpp, /"horizontal"/);
  assert.match(cpp, /"vertical"/);
  // IntDef bitmask flag -> string[]
  assert.match(cpp, /"top"/);
  assert.match(cpp, /"bottom"/);
  assert.match(cpp, /AsStringArray\(/);
  assert.match(cpp, /ReturnStringArray\(/);
  assert.match(dts, /edges: \(?'top' \| 'bottom'\)?\[\];|edges: GadgetEdges\[\];/);
  // Java enum (including nullable return check)
  assert.match(cpp, /"fitCenter"/);
  assert.match(cpp, /"FIT_CENTER"/);
  assert.match(cpp, /if \(!res\) \{ call\.ReturnNull\(\); return; \}/);
  assert.match(dts, /fallback: GadgetMode \| null;/);
  assert.match(dts, /get strict\(\): GadgetMode \| null;/);
  assert.match(dts, /set strict\(value: GadgetMode\);/);
});

test('constructors, hostClass subclasses, static factories, constants, and since guards emit accurately', () => {
  const out = run();
  const cpp = out.files['android/runtime/src/main/cpp/generated/NacreGadgetNativeGen.cpp'];
  const dts = out.files['packages/types/android/gadget-native.d.ts'];

  // Base nonConstructable (inherits EventTarget since subclass Gadget emits events; protected ctor allows subclassing)
  assert.match(cpp, /d\.name = "Base";\n\s*d\.super_name = "EventTarget";\n\s*d\.constructable = false;/);
  assert.match(dts, /declare class Base extends EventTarget[\s\S]*?protected constructor\(\);/);

  // Knob inherits View (since super is android.view.View) and uses hostClass NacreKnob
  assert.match(cpp, /d\.name = "Knob";\n\s*d\.super_name = "View";/);
  assert.match(cpp, /nacre\/runtime\/NacreKnob/);
  assert.match(dts, /declare class Knob extends View/);

  // Static factory and static constants
  assert.match(cpp, /d\.static_methods\.push_back\(\{"create", GadgetNative_Gadget_static_create, nullptr\}\)/);
  assert.match(cpp, /CallStaticObjectMethod/);
  assert.match(dts, /static create\(size: number\): Gadget;/);
  assert.match(dts, /static readonly HORIZONTAL: number;/);
  assert.match(dts, /static readonly NAME: string;/);

  // Version check (fresh is since 33 > minSdk 30)
  assert.match(cpp, /if \(sdk_int >= 33\) d\.properties\.push_back\(\{"fresh"/);
});

test('View context ctor requires Activity and binds owned native instance', () => {
  const viewOut = generateNative({
    api,
    domain: 'view-sample',
    classes: ['android.view.View'],
    minSdk: 30,
    include: { 'android.view.View': ['alpha'] },
    ctor: { 'android.view.View': 'context' },
    knownTypes: new Set(['Activity']),
  });
  const cpp = viewOut.files['android/runtime/src/main/cpp/generated/NacreViewSampleGen.cpp'];
  const dts = viewOut.files['packages/types/android/view-sample.d.ts'];
  assert.match(cpp, /call\.AsNative\(0, "Activity", false, "activity", &act_ptr\)/);
  assert.match(cpp, /d\.super_name = "EventTarget";/);
  assert.match(dts, /declare class View extends EventTarget \{\n\s*constructor\(activity: Activity\);/);
});

test('events manifest validates dispatch rules and emits typed EventMap + Event classes in .d.ts', () => {
  const out = run();
  const dts = out.files['packages/types/android/gadget-native.d.ts'];
  const cpp = out.files['android/runtime/src/main/cpp/generated/NacreGadgetNativeGen.cpp'];

  assert.match(cpp, /d\.super_name = "EventTarget";/);
  assert.match(dts, /declare class GadgetTapEvent extends Event/);
  assert.match(dts, /interface GadgetEventMap \{/);
  assert.doesNotMatch(dts, /interface GadgetEventMap extends /);
  assert.match(dts, /'beforetap': GadgetTapEvent;/);
  assert.match(dts, /Cancelable via `preventDefault\(\)`/);
  assert.match(dts, /Synchronous frame-level notification/);
  assert.match(dts, /addEventListener<K extends keyof GadgetEventMap>/);
  compileDts(dts);
});

test('validateEventsSpec rejects missing onPrevent on sync-cancel and invalid dispatch', () => {
  assert.throws(() => validateEventsSpec({
    'android.fixture.Gadget': {
      types: {
        tap: { dispatch: 'sync-cancel', listener: 'Gadget.OnTapListener#onTap' },
      },
    },
  }), /onPrevent/);

  assert.throws(() => validateEventsSpec({
    'android.fixture.Gadget': {
      types: {
        tap: { dispatch: 'invalid' },
      },
    },
  }), /dispatch/);
});

test('non-void setters preserve JNI return descriptor and extraEnums emit union types', () => {
  const miniApi = {
    classes: [
      {
        name: 'android.fixture.LevelBox',
        simpleName: 'LevelBox',
        outer: null,
        super: null,
        interfaces: [],
        kind: 'class',
        abstract: false,
        since: 1,
        constructors: [],
        fields: [],
        methods: [
          {
            name: 'getLevel',
            static: false,
            deprecated: null,
            since: 1,
            params: [],
            returns: { type: 'int' },
          },
          {
            name: 'setLevel',
            static: false,
            deprecated: null,
            since: 1,
            params: [{ name: 'level', type: 'int' }],
            returns: { type: 'boolean' },
          },
        ],
      },
      {
        name: 'android.fixture.CompressFormat',
        simpleName: 'CompressFormat',
        outer: null,
        super: 'java.lang.Enum',
        interfaces: [],
        kind: 'enum',
        abstract: false,
        since: 1,
        enumConstants: ['JPEG', 'PNG'],
        constructors: [],
        fields: [],
        methods: [],
      },
    ],
  };
  const out = generateNative({
    api: miniApi,
    domain: 'drawable-check',
    classes: ['android.fixture.LevelBox'],
    minSdk: 30,
    include: { 'android.fixture.LevelBox': ['level'] },
    ctor: { 'android.fixture.LevelBox': 'abstract' },
    extraEnums: ['android.fixture.CompressFormat'],
  });
  const cpp = out.files['android/runtime/src/main/cpp/generated/NacreDrawableCheckGen.cpp'];
  const dts = out.files['packages/types/android/drawable-check.d.ts'];
  assert.match(cpp, /GetMethodID\(cls, "setLevel", "\(I\)Z"\)/);
  assert.match(cpp, /CallBooleanMethod\(self, mid, arg0\)/);
  assert.match(dts, /type CompressFormat = 'jpeg' \| 'png';/);
});

test('classNames overrides nested class simple names without collisions', () => {
  const miniApi = {
    classes: [
      {
        name: 'android.view.ViewGroup.LayoutParams',
        simpleName: 'LayoutParams',
        outer: 'android.view.ViewGroup',
        super: null,
        interfaces: [],
        kind: 'class',
        abstract: false,
        since: 1,
        constructors: [],
        fields: [{ name: 'MATCH_PARENT', type: 'int', static: true, final: true, value: -1, deprecated: null, since: 1 }],
        methods: [],
      },
      {
        name: 'android.widget.LinearLayout.LayoutParams',
        simpleName: 'LayoutParams',
        outer: 'android.widget.LinearLayout',
        super: 'android.view.ViewGroup.LayoutParams',
        interfaces: [],
        kind: 'class',
        abstract: false,
        since: 1,
        constructors: [],
        fields: [],
        methods: [],
      },
    ],
  };
  const out = generateNative({
    api: miniApi,
    domain: 'lp-check',
    classes: ['android.view.ViewGroup.LayoutParams', 'android.widget.LinearLayout.LayoutParams'],
    classNames: {
      'android.view.ViewGroup.LayoutParams': 'LayoutParams',
      'android.widget.LinearLayout.LayoutParams': 'LinearLayoutParams',
    },
    constants: { 'android.view.ViewGroup.LayoutParams': ['MATCH_PARENT'] },
  });
  const dts = out.files['packages/types/android/lp-check.d.ts'];
  assert.match(dts, /declare class LayoutParams \{\n/);
  assert.match(dts, /declare class LinearLayoutParams extends LayoutParams \{/);
});

test('empty IntDef falls back to integer and newer IntDef constants emit sdk_int guards', () => {
  const miniApi = {
    classes: [
      {
        name: 'android.fixture.NetCaps',
        simpleName: 'NetCaps',
        outer: null,
        super: null,
        interfaces: [],
        kind: 'class',
        abstract: false,
        since: 21,
        constructors: [],
        fields: [
          { name: 'CAP_OLD', type: 'int', static: true, final: true, value: 1, deprecated: null, since: 21 },
          { name: 'CAP_NEW', type: 'int', static: true, final: true, value: 2, deprecated: null, since: 35 },
        ],
        methods: [
          {
            name: 'hasCap',
            static: false,
            deprecated: null,
            since: 21,
            params: [{
              name: 'cap',
              type: 'int',
              intDef: {
                values: ['android.fixture.NetCaps.CAP_OLD', 'android.fixture.NetCaps.CAP_NEW'],
                flag: false,
              },
            }],
            returns: { type: 'boolean' },
          },
          {
            name: 'maskFn',
            static: false,
            deprecated: null,
            since: 30,
            params: [{
              name: 'mask',
              type: 'int',
              intDef: { values: [], flag: true },
            }],
            returns: { type: 'void' },
          },
        ],
      },
    ],
  };
  const out = generateNative({
    api: miniApi,
    domain: 'net-check',
    classes: ['android.fixture.NetCaps'],
    minSdk: 30,
    include: { 'android.fixture.NetCaps': ['hasCap', 'maskFn'] },
  });
  const cpp = out.files['android/runtime/src/main/cpp/generated/NacreNetCheckGen.cpp'];
  const dts = out.files['packages/types/android/net-check.d.ts'];
  assert.match(cpp, /if \(g_sdk_int >= 35\) list\.push_back\(\{"new"/);
  assert.doesNotMatch(cpp, /if \(g_sdk_int >= 21\) list\.push_back\(\{"old"/);
  assert.match(dts, /maskFn\(mask: number\): void;/);
  compileDts(dts);
});
