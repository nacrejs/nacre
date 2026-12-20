// The hand-written side: what JS has right now.
//
// iOS reads the hand-written type definitions; Android has no types yet (@nacrejs/types/android),
// so the built-in scripts are read directly: the parts are run in Node's vm in the runtime's order
// with stubbed native entry points, and afterwards we look at which classes defineNativeClass
// registered and which members each class's prototype has. The ways state is registered
// (defineViewState) and members are attached to prototypes vary widely, so running them is more
// accurate than guessing from the source.
//
// The stubs only need to get the parts to run to the end: reads return null, constructing an object
// returns an id, and the enum name tables accept any name. Any part that cannot run to the end is
// recorded in failures, and report prints it - what needs fixing then is the stubs here.
//
// Which Java class a JS class name corresponds to comes from what each domain registers in classes
// on the Kotlin side (with imports used to resolve fully qualified names).
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';

const ENUM_MARK = '"@nacre-bindgen-enums"';

/**
 * @param {string} repo repository root directory
 * @param {{ capabilities?: boolean }} [options] capabilities: answer yes when a part asks native
 *   whether the system has a capability (`has…`, such as hasRenderEffect), so what only newer
 *   systems have is defined too. By default the answer is null, as for any other read.
 */
export function readSurface(repo, { capabilities = false } = {}) {
  const ownDir = path.join(repo, 'android', 'runtime', 'src', 'main', 'builtin', 'parts');
  const coreDir = path.join(repo, 'core', 'builtin', 'parts');
  const gradle = fs.readFileSync(path.join(repo, 'android', 'runtime', 'build.gradle.kts'), 'utf8');
  const listed = gradle.match(/val corePartsInUse = listOf\(([\s\S]*?)\)/);
  if (!listed) throw new Error('android/runtime/build.gradle.kts: corePartsInUse not found');
  const core = [...listed[1].matchAll(/"([\w.-]+\.js)"/g)].map((m) => [m[1], path.join(coreDir, m[1])]);
  const own = fs.readdirSync(ownDir).filter((f) => f.endsWith('.js')).map((f) => [f, path.join(ownDir, f)]);
  const parts = [...core, ...own].sort((a, b) => (a[0] < b[0] ? -1 : a[0] > b[0] ? 1 : 0));

  let ctx = null;
  let nextHandle = 1;
  const answers = {
    // The mapping between names and values lives on the native side: return a marker, replaced
    // below by an object that "has every table"
    classCallValue: (cls, name) => (cls === '@bridge' && name === 'enumNames' ? ENUM_MARK
      : capabilities && /^has[A-Z]/.test(name) ? 'true' : 'null'),
    // Class-level objects (Typeface.DEFAULT, the animation clock): return an empty object that
    // listeners can be attached to
    classObjProp: () => new ctx.EventTarget(),
    construct: () => nextHandle++,
    timeOrigin: () => 0,
    now: () => 0,
    eventListenerTypes: () => [],
    hasEventListener: () => false,
  };
  const native = new Proxy({}, {
    get: (_, key) => (...args) => (answers[key] ? answers[key](...args) : undefined),
  });
  const sandbox = { __nacre_native: native, console: { log() {}, info() {}, warn() {}, error() {}, debug() {} } };
  vm.createContext(sandbox);
  vm.runInContext(
    '{ const parse = JSON.parse;' +
    '  JSON.parse = (t, r) => t === ' + JSON.stringify(ENUM_MARK) +
    '    ? new Proxy({}, { get: (_, k) => typeof k === "string" ? ["a", "b"] : undefined }) : parse(t, r); }',
    sandbox);
  ctx = vm.runInContext('({})', sandbox);

  const before = new Set(vm.runInContext('Object.getOwnPropertyNames(globalThis)', sandbox));
  // Native Event and EventTarget are installed by C++ Engine before 00-core.js runs.
  vm.runInContext(
    'globalThis.Event = class Event {' +
    '  constructor(type, options) { this.type = String(type); this.cancelable = Boolean(options && options.cancelable); }' +
    '  get target() { return null; } get currentTarget() { return null; } get defaultPrevented() { return false; }' +
    '  preventDefault() {} stopPropagation() {} stopImmediatePropagation() {}' +
    '};' +
    'globalThis.EventTarget = class EventTarget {' +
    '  addEventListener() {} removeEventListener() {} dispatchEvent() { return true; }' +
    '};',
    sandbox);
  const registered = new Map(); // JS class name -> class
  const failures = [];
  for (const [name, file] of parts) {
    try {
      const fn = vm.runInContext(fs.readFileSync(file, 'utf8'), sandbox, { filename: name });
      fn(ctx);
    } catch (e) {
      failures.push({ part: name, message: String(e && e.message).split('\n')[0] });
    }
    // Once 01-bridge.js has put defineNativeClass on ctx, replace it with one that records
    // registrations
    if (typeof ctx.defineNativeClass === 'function' && !ctx.defineNativeClass.recording) {
      const original = ctx.defineNativeClass;
      const recording = (jsName, cls) => { registered.set(jsName, cls); return original(jsName, cls); };
      recording.recording = true;
      ctx.defineNativeClass = recording;
    }
  }

  const nameOf = new Map([...registered].map(([n, c]) => [c, n]));
  const classes = new Map();
  for (const [jsName, cls] of registered) {
    const members = new Set(Object.getOwnPropertyNames(cls.prototype).filter((n) => n !== 'constructor'));
    const statics = new Set(Object.getOwnPropertyNames(cls).filter((n) => !['length', 'name', 'prototype'].includes(n)));
    classes.set(jsName, { native: true, parent: nameOf.get(Object.getPrototypeOf(cls)) || null, members, statics });
  }

  const ktDir = path.join(repo, 'android', 'runtime', 'src', 'main', 'kotlin', 'nacre', 'runtime');
  const kotlin = fs.readdirSync(ktDir).filter((f) => f.endsWith('.kt'))
    .map((f) => ({ file: f, text: fs.readFileSync(path.join(ktDir, f), 'utf8') }));
  // What the parts put on the global object (the engine's own console is not among them)
  const global = vm.runInContext('globalThis', sandbox);
  const globals = new Map(Object.getOwnPropertyNames(global).filter((n) => !before.has(n)).sort()
    .map((n) => [n, global[n]]));
  return { classes, globals, java: kotlinClassMaps(kotlin), failures };
}

/**
 * The Kotlin classes registrations: JS class name -> fully qualified Java class name. Our own
 * subclasses (NacreWebView) count as the class they inherit from.
 * @param {{ file: string, text: string }[]} files
 */
export function kotlinClassMaps(files) {
  const importsOf = (text) => new Map([...text.matchAll(/^import ([\w.]+)$/gm)].map((m) => [m[1].slice(m[1].lastIndexOf('.') + 1), m[1]]));
  // Classes we declare ourselves: name -> what it inherits from (resolved by the imports of the
  // file declaring it)
  const declared = new Map();
  for (const { text } of files) {
    const imports = importsOf(text);
    for (const m of text.matchAll(/\bclass (\w+)(?:\s*\((?:[^()]|\([^()]*\))*\))?\s*:\s*([\w.]+)/g)) {
      declared.set(m[1], imports.get(m[2]) || m[2]);
    }
  }
  const resolve = (simple, imports) => {
    if (imports.has(simple)) return imports.get(simple);
    if (declared.has(simple)) {
      const parent = declared.get(simple);
      return parent.includes('.') ? parent : 'nacre.runtime.' + simple;
    }
    return 'nacre.runtime.' + simple;
  };
  const out = new Map();
  for (const { text } of files) {
    const imports = importsOf(text);
    // Both the mapOf(X::class.java to "X") and buildMap { put(X::class.java, "X") } forms
    for (const m of text.matchAll(/(\w+)::class\.java(?: to |, )"(\w+)"/g)) {
      if (!out.has(m[2])) out.set(m[2], resolve(m[1], imports));
    }
  }
  return out;
}
