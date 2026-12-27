// Tests for domains/view.json codegen against the extracted Android SDK API.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { createRequire } from 'node:module';
import path from 'node:path';
import { test } from 'node:test';
import { fileURLToPath } from 'node:url';
import { generateNative } from '../native.mjs';
import { reservedNames } from '../../java-names.mjs';

const DIR = path.dirname(fileURLToPath(import.meta.url));
const REPO = path.resolve(DIR, '..', '..', '..', '..');
const API_FILE = path.join(REPO, 'android', 'build', 'bindgen', 'android-37.json');
const MANIFEST_FILE = path.join(REPO, 'android', 'scripts', 'bindgen', 'domains', 'view.json');
const ts = createRequire(path.join(REPO, 'acceptance-android', 'package.json'))('typescript');

test('view domain manifest generates valid C++ and strict TypeScript definitions', (t) => {
  if (!fs.existsSync(API_FILE)) {
    t.skip('android-37.json not extracted in workspace');
    return;
  }
  const api = JSON.parse(fs.readFileSync(API_FILE, 'utf8'));
  const manifest = JSON.parse(fs.readFileSync(MANIFEST_FILE, 'utf8'));
  const out = generateNative({
    api,
    domain: 'view',
    classes: manifest.classes,
    minSdk: 30,
    include: manifest.include,
    ctor: manifest.ctor,
    ownership: manifest.ownership,
    events: manifest.events,
    eventClasses: manifest.eventClasses,
    extraDts: manifest.extraDts,
    reserved: new Set(reservedNames(REPO).keys()),
  });

  const cpp = out.files['android/runtime/src/main/cpp/generated/NacreViewGen.cpp'];
  const dts = out.files['packages/types/android/view.d.ts'];
  assert.ok(cpp && dts);

  // Activity is nonConstructable EventTarget with setContentView + extraDts density + slot ownership
  assert.match(cpp, /d\.name = "Activity";[\s\S]*?d\.constructable = false;/);
  assert.match(cpp, /env->GetMethodID\(cls, "setContentView", "\(Landroid\/view\/View;\)V"\)/);
  assert.match(cpp, /call\.Own\("contentView", call\.Arg\(0\)\)/);
  assert.match(dts, /declare class Activity extends EventTarget[\s\S]*?setContentView\(view: View\): void;[\s\S]*?readonly density: number;/);

  // View requires Activity in constructor and exposes px padding & visibility enum
  assert.match(cpp, /call\.AsNative\(0, "Activity", false, "activity", &act_ptr\)/);
  assert.match(cpp, /env->GetMethodID\(cls, "setPadding", "\(IIII\)V"\)/);
  assert.match(dts, /declare class View extends EventTarget \{\n\s*constructor\(activity: Activity\);/);
  assert.match(dts, /paddingLeft: number;|readonly paddingLeft: number;/);

  // ViewGroup is abstract (protected constructor), merges addView overloads, and manages children ownership
  assert.match(cpp, /d\.methods\.push_back\(\{"addView", View_ViewGroup_addView, nullptr\}\)/);
  assert.doesNotMatch(cpp, /d\.methods\.push_back\(\{"addView"[\s\S]*d\.methods\.push_back\(\{"addView"/);
  assert.match(cpp, /call\.OwnOne\("children", call\.Arg\(0\)\)/);
  assert.match(cpp, /call\.Disown\("children", call\.Arg\(0\)\)/);
  assert.match(cpp, /call\.OwnAll\("children", \{\}\)/);
  assert.match(dts, /declare class ViewGroup extends View \{\n\s*protected constructor\(\);/);

  // TextView inherits View -> EventTarget, pairs writable text & hint via UTF-16
  assert.match(dts, /declare class TextView extends View/);
  assert.match(dts, /\n  text: string;\n/);
  assert.match(dts, /\n  hint: string;\n/);
  assert.match(cpp, /NacreToJString/);
  assert.match(cpp, /NacreFromCharSequence/);

  // LinearLayout inherits ViewGroup
  assert.match(dts, /declare class LinearLayout extends ViewGroup/);

  // Compile generated .d.ts with strict TypeScript
  const opts = { strict: true, noEmit: true, target: ts.ScriptTarget.ESNext, lib: ['lib.esnext.d.ts'], types: [] };
  const fileName = '/virtual/view.d.ts';
  const lib = [
    'interface EventInit { cancelable?: boolean; }',
    'declare class Event { readonly type: string; constructor(type: string, init?: EventInit); preventDefault(): void; }',
    'declare class EventTarget { addEventListener(t: string, cb: ((e: Event) => void) | null, o?: { once?: boolean }): void; removeEventListener(t: string, cb: ((e: Event) => void) | null): void; }',
    'declare class MotionEvent extends Event {}',
    'declare class TouchInterceptEvent extends Event {}',
    dts,
  ].join('\n');
  const host = ts.createCompilerHost(opts);
  const origGetSourceFile = host.getSourceFile.bind(host);
  host.getSourceFile = (name, lang) => (name === fileName ? ts.createSourceFile(name, lib, lang) : origGetSourceFile(name, lang));
  const program = ts.createProgram([fileName], opts, host);
  const diags = ts.getPreEmitDiagnostics(program);
  assert.deepEqual(diags.map((d) => ts.flattenDiagnosticMessageText(d.messageText, '\n')), []);
});
