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

function stripCppComments(src) {
  let out = '';
  for (let i = 0; i < src.length; i++) {
    const ch = src[i];
    if (ch === '"') {
      out += ch;
      for (i++; i < src.length; i++) {
        out += src[i];
        if (src[i] === '\\' && i + 1 < src.length) out += src[++i];
        else if (src[i] === '"') break;
      }
    } else if (ch === '/' && src[i + 1] === '/') {
      while (i < src.length && src[i] !== '\n') i++;
      if (i < src.length) out += '\n';
    } else if (ch === '/' && src[i + 1] === '*') {
      i += 2;
      while (i < src.length && !(src[i] === '*' && src[i + 1] === '/')) {
        if (src[i] === '\n') out += '\n';
        i++;
      }
      i++;
    } else {
      out += ch;
    }
  }
  return out;
}

function readBalanced(src, openIdx, openChar, closeChar) {
  let depth = 0;
  for (let i = openIdx; i < src.length; i++) {
    const ch = src[i];
    if (ch === '"') {
      for (i++; i < src.length; i++) {
        if (src[i] === '\\') i++;
        else if (src[i] === '"') break;
      }
    } else if (ch === openChar) {
      depth++;
    } else if (ch === closeChar && --depth === 0) {
      return i;
    }
  }
  return -1;
}

function splitTopLevelArgs(src) {
  const args = [];
  let start = 0;
  let brace = 0;
  let paren = 0;
  for (let i = 0; i < src.length; i++) {
    const ch = src[i];
    if (ch === '"') {
      for (i++; i < src.length; i++) {
        if (src[i] === '\\') i++;
        else if (src[i] === '"') break;
      }
    } else if (ch === '{') brace++;
    else if (ch === '}') brace--;
    else if (ch === '(') paren++;
    else if (ch === ')') paren--;
    else if (ch === ',' && brace === 0 && paren === 0) {
      args.push(src.slice(start, i).trim());
      start = i + 1;
    }
  }
  const tail = src.slice(start).trim();
  if (tail) args.push(tail);
  return args;
}

function parseEntryList(expr, locals, isProp) {
  const trimmed = expr.trim();
  const moveMatch = /^(?:std::move\(\s*)?([A-Za-z_]\w*)\s*\)?$/.exec(trimmed);
  if (moveMatch && locals.has(moveMatch[1])) return locals.get(moveMatch[1]);
  const open = trimmed.indexOf('{');
  if (open < 0) return [];
  const close = readBalanced(trimmed, open, '{', '}');
  if (close < 0) return [];
  const inner = trimmed.slice(open + 1, close);
  const items = [];
  for (let i = 0; i < inner.length; i++) {
    if (inner[i] === '"') {
      for (i++; i < inner.length; i++) {
        if (inner[i] === '\\') i++;
        else if (inner[i] === '"') break;
      }
    } else if (inner[i] === '{') {
      const end = readBalanced(inner, i, '{', '}');
      if (end < 0) break;
      const fields = splitTopLevelArgs(inner.slice(i + 1, end));
      const str = /^"([^"]+)"/.exec(fields[0] || '');
      if (str) {
        items.push(isProp ? { name: str[1], writable: fields[2] && fields[2] !== 'nullptr' } : str[1]);
      }
      i = end;
    }
  }
  return items;
}

function cppNativeSurface(repo) {
  const cppRoot = path.join(repo, 'android', 'runtime', 'src', 'main', 'cpp');
  const files = [];
  const walk = (dir) => {
    for (const ent of fs.readdirSync(dir, { withFileTypes: true })) {
      const p = path.join(dir, ent.name);
      if (ent.isDirectory()) walk(p);
      else if (ent.name.endsWith('.cpp')) files.push(p);
    }
  };
  walk(cppRoot);
  files.sort();

  const classes = new Map();
  const ensure = (name) => {
    let c = classes.get(name);
    if (!c) {
      c = { name, superName: null, props: [], methods: [], staticProps: [], staticMethods: [] };
      classes.set(name, c);
    }
    return c;
  };

  for (const file of files) {
    const src = stripCppComments(fs.readFileSync(file, 'utf8'));
    // Track per-file constexpr struct tables (e.g. kTvIntProps[]) and vector locals
    const tables = new Map();
    for (const m of src.matchAll(/\bconstexpr\s+\w+\s+(\w+)\s*\[\s*\]\s*=\s*\{/g)) {
      const end = readBalanced(src, m.index + m[0].length - 1, '{', '}');
      if (end > 0) tables.set(m[1], parseEntryList(src.slice(m.index + m[0].length - 1, end + 1), new Map(), true));
    }
    const locals = new Map(); // var -> entries
    for (const m of src.matchAll(/\bstd::vector<nacre::(Native(?:Property|Method)Def)>\s+(\w+)\s*=\s*\{/g)) {
      const isProp = m[1] === 'NativePropertyDef';
      const end = readBalanced(src, m.index + m[0].length - 1, '{', '}');
      if (end > 0) locals.set(m[2], parseEntryList(src.slice(m.index + m[0].length - 1, end + 1), locals, isProp));
    }
    for (const m of src.matchAll(/\b(\w+)\.push_back\s*\(\s*\{/g)) {
      if (!locals.has(m[1])) continue;
      const open = m.index + m[0].length - 1;
      const end = readBalanced(src, open, '{', '}');
      if (end < 0) continue;
      const fields = splitTopLevelArgs(src.slice(open + 1, end));
      const str = /^"([^"]+)"/.exec(fields[0] || '');
      if (str) {
        const list = locals.get(m[1]);
        const looksProp = fields.length >= 4;
        list.push(looksProp ? { name: str[1], writable: fields[2] && fields[2] !== 'nullptr' } : str[1]);
      }
    }
    for (const m of src.matchAll(/\bfor\s*\(\s*const\s+auto\s*&\s*\w+\s*:\s*(\w+)\s*\)\s*\{([^}]*)\}/g)) {
      if (!tables.has(m[1])) continue;
      const push = /\b(\w+)\.push_back\s*\(/.exec(m[2]);
      if (push && locals.has(push[1])) locals.get(push[1]).push(...tables.get(m[1]));
    }

    // NativeClassDef declarations
    const defs = [...src.matchAll(/\bnacre::NativeClassDef\s+(\w+)\s*;/g)];
    for (let i = 0; i < defs.length; i++) {
      const varName = defs[i][1];
      const start = defs[i].index;
      const nextDef = i + 1 < defs.length ? defs[i + 1].index : src.length;
      const regRe = new RegExp(`RegisterClass\\(\\s*std::move\\(\\s*${varName}\\s*\\)\\s*\\)`);
      const regMatch = regRe.exec(src.slice(start, nextDef));
      const end = regMatch ? start + regMatch.index + regMatch[0].length : nextDef;
      const block = src.slice(start, end);

      const nm = new RegExp(`\\b${varName}\\.name\\s*=\\s*"([^"]+)"`).exec(block);
      if (!nm) continue;
      const c = ensure(nm[1]);
      const sup = new RegExp(`\\b${varName}\\.super_name\\s*=\\s*"([^"]+)"`).exec(block);
      if (sup) c.superName = sup[1];

      const collectField = (field, target, isProp) => {
        const assignRe = new RegExp(`\\b${varName}\\.${field}\\s*=\\s*`, 'g');
        for (const am of block.matchAll(assignRe)) {
          const rest = block.slice(am.index + am[0].length);
          const semi = rest.startsWith('{') ? readBalanced(rest, 0, '{', '}') + 1 : rest.indexOf(';');
          if (semi > 0) target.push(...parseEntryList(rest.slice(0, semi), locals, isProp));
        }
        const pushRe = new RegExp(`\\b${varName}\\.${field}\\.push_back\\s*\\(`, 'g');
        for (const pm of block.matchAll(pushRe)) {
          const open = pm.index + pm[0].length - 1;
          const endP = readBalanced(block, open, '(', ')');
          if (endP > open) {
            const inner = block.slice(open + 1, endP).trim();
            target.push(...parseEntryList('{' + inner + '}', locals, isProp));
          }
        }
        const forCharRe = /\bfor\s*\(\s*const\s+char\s*\*\s*\w+\s*:\s*\{/g;
        for (const fm of block.matchAll(forCharRe)) {
          const listOpen = fm.index + fm[0].length - 1;
          const listEnd = readBalanced(block, listOpen, '{', '}');
          if (listEnd < 0) continue;
          const after = block.slice(listEnd + 1);
          const bodyOpen = after.indexOf('{');
          const bodyEnd = bodyOpen >= 0 ? readBalanced(after, bodyOpen, '{', '}') : -1;
          const body = bodyEnd > bodyOpen ? after.slice(bodyOpen + 1, bodyEnd) : '';
          const pushCallRe = new RegExp(`\\b${varName}\\.${field}\\.push_back\\s*\\(\\s*\\{([^}]*)\\}`);
          const pm = pushCallRe.exec(body);
          if (!pm) continue;
          const pFields = splitTopLevelArgs(pm[1]);
          const writable = isProp && pFields[2] && pFields[2] !== 'nullptr';
          for (const sm of block.slice(listOpen + 1, listEnd).matchAll(/"([^"]+)"/g)) {
            target.push(isProp ? { name: sm[1], writable } : sm[1]);
          }
        }
      };
      collectField('properties', c.props, true);
      collectField('methods', c.methods, false);
      collectField('static_properties', c.staticProps, true);
      collectField('static_methods', c.staticMethods, false);
    }

    // reg_interp("ClassName", ...) helper in NacreAnimationHelpers.cpp
    for (const m of src.matchAll(/\breg_interp\(\s*"([^"]+)"/g)) {
      const c = ensure(m[1]);
      c.superName = 'BaseInterpolator';
    }

    // engine->ExtendClass(...) calls
    for (const m of src.matchAll(/ExtendClass\s*\(/g)) {
      const open = m.index + m[0].length - 1;
      const close = readBalanced(src, open, '(', ')');
      if (close < 0) continue;
      const args = splitTopLevelArgs(src.slice(open + 1, close));
      const nm = /^"([^"]+)"/.exec(args[0] || '');
      if (!nm) continue;
      const c = ensure(nm[1]);
      if (args[1]) c.props.push(...parseEntryList(args[1], locals, true));
      if (args[2]) c.methods.push(...parseEntryList(args[2], locals, false));
      if (args[3]) c.staticProps.push(...parseEntryList(args[3], locals, true));
      if (args[4]) c.staticMethods.push(...parseEntryList(args[4], locals, false));
    }
  }
  return classes;
}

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

  // Native classes registered by C++ Engine::RegisterClass / ExtendClass before parts run.
  const cppClasses = cppNativeSurface(repo);
  const installed = new Set(['Event', 'EventTarget']);
  const installCppClass = (name) => {
    if (installed.has(name)) return;
    installed.add(name);
    const info = cppClasses.get(name);
    if (!info) return;
    if (info.superName) installCppClass(info.superName);
    const superExpr = info.superName ? `globalThis[${JSON.stringify(info.superName)}]` : 'Object';
    const cls = vm.runInContext(
      `(() => { const P = ${superExpr}; return { [${JSON.stringify(name)}]: class extends P {} }[${JSON.stringify(name)}]; })()`,
      sandbox,
    );
    for (const p of info.props) {
      vm.runInContext(
        `Object.defineProperty(${JSON.stringify(name)} in globalThis ? globalThis[${JSON.stringify(name)}].prototype : {}, ${JSON.stringify(p.name)}, ` +
        `{ get() {}, ${p.writable ? 'set(_) {}, ' : ''}enumerable: true, configurable: true })`,
        sandbox,
      );
      Object.defineProperty(cls.prototype, p.name, {
        get() {},
        ...(p.writable ? { set() {} } : {}),
        enumerable: true,
        configurable: true,
      });
    }
    for (const m of info.methods) cls.prototype[m] = function () {};
    for (const p of info.staticProps) {
      Object.defineProperty(cls, p.name, {
        get() {},
        ...(p.writable ? { set() {} } : {}),
        enumerable: true,
        configurable: true,
      });
    }
    for (const m of info.staticMethods) {
      if (name === 'Build' && m === '_snapshot') {
        cls[m] = () => ({ build: {}, version: { SDK_INT: 37 }, fingerprintedPartitions: [] });
      } else {
        cls[m] = function () {};
      }
    }
    sandbox[name] = cls;
    registered.set(name, cls);
  };
  for (const name of cppClasses.keys()) installCppClass(name);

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
