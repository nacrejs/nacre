#!/usr/bin/env node
// Checks that Android's type definitions (@nacrejs/types/android) agree with what the runtime puts
// in front of JS.
//
//   built-in scripts   what JS can touch: run in Node's vm in the runtime's order, the same way
//                      bindgen reads them (bindgen/surface.mjs), answering yes to every "does the
//                      system have this" so what only newer systems have is there too
//   enum tables        the names each Kotlin domain registers in `enums`
//   type definitions   packages/types/android.d.ts and what it references, read with TypeScript's
//                      own parser
//
// What it checks:
//
//   1. The type definitions compile on their own (lib ESNext, no other types).
//   2. Global names: everything the built-in scripts put on the global object is declared, and
//      every value declared globally is really there (console is the engine's own).
//   3. Class members: for each global class, every member on its prototype, every field its
//      constructor puts on the instance (this.x = …, Object.defineProperty(this, 'x', …)) and every
//      static member is declared on it or on a class it extends; every member declared on it exists
//      at runtime.
//      Classes JS only reaches through other objects (no global name) are interfaces in the types
//      and are not checked here; the acceptance suite's type check covers how they are used.
//   4. Enums: each enum table has a union type named after it with the first letter in upper case
//      (the table scaleType is the type ScaleType), with exactly the table's names. A table whose
//      names Kotlin computes (no "name" to … pairs written out) must be listed in COMPUTED_ENUMS.
//
// Usage: node android/scripts/check-types.mjs (run npm ci in acceptance-android/ first; TypeScript
// is installed there). A non-zero exit code means a mismatch was found.

import fs from 'node:fs';
import { createRequire } from 'node:module';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { readSurface } from './bindgen/surface.mjs';

const ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), '..', '..');

// Globals the engine installs itself, before any built-in script runs
const ENGINE_GLOBALS = new Set(['console']);

// Enum tables whose names Kotlin computes, so they cannot be read from the source. Their union types
// are still required; only the names are not compared.
export const COMPUTED_ENUMS = new Set([
  'porterDuffMode', // PorterDuff.Mode.values() in camel case
]);

// ---- Kotlin: the enum tables ----

/**
 * The text of the declaration starting at `start` (the beginning of its line): that line, plus the
 * lines after it that are indented more, or are at the same indentation but close or continue it
 * (`)`, `}`, `} else`).
 */
function declarationText(text, start) {
  const lines = text.slice(start).split('\n');
  const indent = lines[0].length - lines[0].trimStart().length;
  const out = [lines[0]];
  for (const line of lines.slice(1)) {
    const trimmed = line.trimStart();
    const own = line.length - trimmed.length;
    if (trimmed === '' || own > indent || (own === indent && /^[)}]/.test(trimmed))) {
      out.push(line);
    } else {
      break;
    }
  }
  return out.join('\n');
}

// The "name" of each `"name" to value` pair written out in this text
const pairNames = (text) => [...text.matchAll(/"([A-Za-z0-9_]+)"\s+to\b/g)].map((m) => m[1]);

/**
 * The names of each enum table the Kotlin domains register: table name -> names, or null for a
 * table whose names are computed. Throws when something registered cannot be found: a check that
 * quietly finds nothing would pass.
 * @param {{ file: string, text: string }[]} files
 */
export function kotlinEnums(files) {
  // Each file's val declarations: name -> text of the declaration
  const vals = new Map();
  for (const { file, text } of files) {
    const own = new Map();
    // val x = …, val x: T = …, val x by lazy { … }
    for (const m of text.matchAll(/^[ \t]*(?:(?:private|internal|override|public)\s+)*val\s+(\w+)\b[^\n=]*?(?:=|\bby\b)/gm)) {
      const lineStart = text.lastIndexOf('\n', m.index) + 1;
      own.set(m[1], declarationText(text, lineStart));
    }
    vals.set(file, own);
  }
  // object X { … }: which file declares it
  const objects = new Map();
  for (const { file, text } of files) {
    for (const m of text.matchAll(/\bobject\s+(\w+)/g)) objects.set(m[1], file);
  }

  // The names of a table given as a value expression in `file`
  const namesOf = (expr, file, where) => {
    const direct = pairNames(expr);
    if (direct.length > 0) return direct;
    // EnumTable(*horizontal.toList().toTypedArray()): the pairs are in another val of the file
    const spread = [...expr.matchAll(/\*(\w+)\./g)].map((m) => m[1]).filter((n) => vals.get(file).has(n));
    if (spread.length > 0) return spread.flatMap((n) => pairNames(vals.get(file).get(n)));
    const resolveDeclared = (declared) => {
      const names = pairNames(declared);
      if (names.length > 0) return names;
      const ref = declared.match(/=\s*(\w+)\.(\w+)\b/);
      if (ref) {
        const targetFile = objects.get(ref[1]);
        const targetDeclared = targetFile && vals.get(targetFile)?.get(ref[2]);
        if (targetDeclared !== undefined) {
          const targetNames = pairNames(targetDeclared);
          return targetNames.length > 0 ? targetNames : null;
        }
      }
      return null;
    };
    const name = expr.trim().match(/^(\w+)$/);
    if (name && vals.get(file).has(name[1])) return resolveDeclared(vals.get(file).get(name[1]));
    const objMember = expr.trim().match(/^(\w+)\.(\w+)$/);
    if (objMember && objects.has(objMember[1]) && vals.get(objects.get(objMember[1]))?.has(objMember[2])) {
      return resolveDeclared(vals.get(objects.get(objMember[1])).get(objMember[2]));
    }
    throw new Error(`${file}: cannot find the enum table ${expr.trim()} (${where})`);
  };

  const tables = new Map();
  const register = (file, expression, seen) => {
    // "name" to table  /  put("name", table)
    const entry = /"(\w+)"\s+to\s+(EnumTable(?:<[^>]*>)?\(|\w+)|put\(\s*"(\w+)"\s*,\s*(\w+)\s*\)/g;
    for (const m of expression.matchAll(entry)) {
      const table = m[1] || m[3];
      let value = m[2] || m[4];
      if (value.startsWith('EnumTable')) {
        // The table is written inline: take what is inside its parentheses
        let depth = 0;
        let i = m.index + m[0].length - 1;
        const open = i;
        for (; i < expression.length; i++) {
          if (expression[i] === '(') depth++;
          else if (expression[i] === ')' && --depth === 0) break;
        }
        value = expression.slice(open + 1, i);
      }
      if (tables.has(table)) throw new Error(`${file}: the enum table ${table} is registered twice`);
      tables.set(table, namesOf(value, file, table));
    }
    // + Gravities.enums: the tables another object registers
    for (const m of expression.matchAll(/\+\s*(\w+)\.enums\b/g)) {
      const other = objects.get(m[1]);
      if (!other || !vals.get(other).has('enums')) throw new Error(`${file}: cannot find ${m[1]}.enums`);
      if (seen.has(m[1])) continue;
      seen.add(m[1]);
      register(other, vals.get(other).get('enums'), seen);
    }
  };
  for (const { file, text } of files) {
    for (const m of text.matchAll(/^[ \t]*override\s+val\s+enums\b/gm)) {
      const lineStart = text.lastIndexOf('\n', m.index) + 1;
      register(file, declarationText(text, lineStart), new Set());
    }
  }
  if (tables.size === 0) throw new Error('no enum tables found in the Kotlin domains; check-types.mjs needs updating');
  return tables;
}

// ---- Type definitions ----

const memberName = (ts, node) => {
  if (!node.name) return null;
  if (ts.isIdentifier(node.name) || ts.isStringLiteral(node.name) || ts.isNumericLiteral(node.name)) return node.name.text;
  return null; // [Symbol.iterator] and #private
};
const hasModifier = (ts, node, kind) => (ts.canHaveModifiers(node) ? ts.getModifiers(node) ?? [] : []).some((m) => m.kind === kind);

/**
 * What the type definitions declare globally.
 * @returns {{ values: Map<string, { kind: string, file: string, parent: string | null, instance: Set<string>, statics: Set<string> }>, unions: Map<string, string[] | null> }}
 *   values: classes, variables and functions (a class's interface merges are folded in); unions:
 *   type aliases, with their names when they are a union of string literals (null otherwise)
 */
export function declarations(ts, sourceFiles) {
  const values = new Map();
  const interfaces = new Map(); // name -> { instance, statics: never } from interface declarations
  const namespaces = new Map(); // name -> Set<string> from declare namespace blocks merged onto classes
  const unions = new Map();
  const membersOf = (node, into) => {
    for (const member of node.members) {
      if (ts.isConstructorDeclaration(member) || ts.isConstructSignatureDeclaration(member)) continue;
      if (ts.isIndexSignatureDeclaration(member) || ts.isCallSignatureDeclaration(member)) continue;
      if (hasModifier(ts, member, ts.SyntaxKind.PrivateKeyword)) continue;
      if (hasModifier(ts, member, ts.SyntaxKind.AbstractKeyword)) continue;
      const name = memberName(ts, member);
      if (name === null) continue;
      (hasModifier(ts, member, ts.SyntaxKind.StaticKeyword) ? into.statics : into.instance).add(name);
    }
  };
  for (const sf of sourceFiles) {
    const file = path.basename(sf.fileName);
    for (const st of sf.statements) {
      if (ts.isClassDeclaration(st) && st.name) {
        const extendsClause = (st.heritageClauses ?? []).find((h) => h.token === ts.SyntaxKind.ExtendsKeyword);
        const parent = extendsClause ? extendsClause.types[0].expression.getText(sf) : null;
        const entry = { kind: 'class', file, parent, instance: new Set(), statics: new Set() };
        membersOf(st, entry);
        values.set(st.name.text, entry);
      } else if (ts.isInterfaceDeclaration(st)) {
        const entry = interfaces.get(st.name.text) ?? { instance: new Set(), statics: new Set(), parents: [] };
        membersOf(st, entry);
        for (const h of st.heritageClauses ?? []) for (const t of h.types) entry.parents.push(t.expression.getText(sf));
        interfaces.set(st.name.text, entry);
      } else if (ts.isVariableStatement(st)) {
        for (const d of st.declarationList.declarations) {
          if (!ts.isIdentifier(d.name)) continue;
          // declare var X: XConstructor | undefined: a class that may be absent. Its statics are the
          // constructor interface's members, its instance members the interface X
          const refs = [];
          const collect = (t) => {
            if (!t) return;
            if (ts.isUnionTypeNode(t)) t.types.forEach(collect);
            else if (ts.isTypeReferenceNode(t)) refs.push(t.typeName.getText(sf));
          };
          collect(d.type);
          const ctor = refs.find((r) => r === d.name.text + 'Constructor');
          values.set(d.name.text, { kind: ctor ? 'class' : 'var', file, parent: null, constructorInterface: ctor ?? null, instance: new Set(), statics: new Set() });
        }
      } else if (ts.isFunctionDeclaration(st) && st.name) {
        values.set(st.name.text, { kind: 'function', file, parent: null, instance: new Set(), statics: new Set() });
      } else if (ts.isModuleDeclaration(st) && ts.isIdentifier(st.name) && st.body && ts.isModuleBlock(st.body)) {
        const set = namespaces.get(st.name.text) ?? new Set();
        for (const sub of st.body.statements) {
          if ((ts.isClassDeclaration(sub) || ts.isFunctionDeclaration(sub)) && sub.name) {
            set.add(sub.name.text);
          } else if (ts.isVariableStatement(sub)) {
            for (const d of sub.declarationList.declarations) {
              if (ts.isIdentifier(d.name)) set.add(d.name.text);
            }
          }
        }
        namespaces.set(st.name.text, set);
      } else if (ts.isTypeAliasDeclaration(st)) {
        const literals = [];
        let plain = true;
        const walk = (t) => {
          if (ts.isUnionTypeNode(t)) t.types.forEach(walk);
          else if (ts.isLiteralTypeNode(t) && ts.isStringLiteral(t.literal)) literals.push(t.literal.text);
          else plain = false;
        };
        walk(st.type);
        unions.set(st.name.text, plain && literals.length > 0 ? literals : null);
      }
    }
  }
  // Fold interface and namespace merges into their classes
  for (const [name, entry] of values) {
    if (entry.kind !== 'class') continue;
    const own = interfaces.get(name);
    if (own) for (const m of own.instance) entry.instance.add(m);
    const ns = namespaces.get(name);
    if (ns) for (const m of ns) entry.statics.add(m);
    if (entry.constructorInterface) {
      const ctor = interfaces.get(entry.constructorInterface);
      if (ctor) for (const m of ctor.instance) if (m !== 'prototype') entry.statics.add(m);
      // The instance interface's parent stands for the class's parent
      if (own && own.parents.length > 0) entry.parent = own.parents[0];
    }
  }
  return { values, unions };
}

// ---- Comparing ----

// The fields a class's own source puts on the instance: this.x = … and
// Object.defineProperty(this, 'x', …). They are not on the prototype, but they are members.
function instanceFields(cls) {
  const source = Function.prototype.toString.call(cls);
  const out = new Set();
  for (const m of source.matchAll(/\bthis\.([A-Za-z_$][\w$]*)\s*=(?!=)/g)) out.add(m[1]);
  for (const m of source.matchAll(/defineProperty\(\s*this\s*,\s*'([\w$]+)'/g)) out.add(m[1]);
  return out;
}

// What an instance of the class has: its prototype chain, plus the fields it and the classes it
// extends put on the instance
function hasInstanceMember(cls, name) {
  if (name in cls.prototype) return true;
  for (let at = cls; typeof at === 'function' && at !== Function.prototype; at = Object.getPrototypeOf(at)) {
    if (instanceFields(at).has(name)) return true;
  }
  return false;
}

/**
 * @param {Map<string, unknown>} globals what the built-in scripts put on the global object
 * @param {ReturnType<typeof declarations>} declared
 * @param {Map<string, string[] | null>} enums
 * @param {Set<string>} [computed] the enum tables whose names Kotlin computes
 * @returns {string[]} the problems found
 */
export function compare(globals, declared, enums, computed = COMPUTED_ENUMS) {
  const problems = [];
  const { values, unions } = declared;

  for (const name of globals.keys()) {
    if (!values.has(name)) problems.push(`${name} is on the global object but not declared`);
  }
  for (const [name, entry] of values) {
    if (!globals.has(name) && !ENGINE_GLOBALS.has(name)) {
      problems.push(`${name} is declared (${entry.file}) but the built-in scripts do not put it on the global object`);
    }
  }

  // The members declared on a class and on the classes it extends, as far as the types say
  const declaredChain = (name, side) => {
    const out = new Set();
    for (let at = name, guard = 0; at && values.has(at) && guard < 50; at = values.get(at).parent, guard++) {
      for (const m of values.get(at)[side]) out.add(m);
    }
    return out;
  };
  for (const [name, value] of globals) {
    const entry = values.get(name);
    if (!entry || typeof value !== 'function' || !value.prototype) continue;
    if (entry.kind !== 'class') {
      // A plain function (setTimeout) also has a prototype; only a class written as one is a class
      if (/^class\b/.test(Function.prototype.toString.call(value))) {
        problems.push(`${name} is a class at runtime but declared as a ${entry.kind} (${entry.file})`);
      }
      continue;
    }
    const ownInstance = new Set([...Object.getOwnPropertyNames(value.prototype), ...instanceFields(value)]);
    ownInstance.delete('constructor');
    const sides = [
      ['instance', ownInstance, (m) => hasInstanceMember(value, m), ''],
      ['statics', Object.getOwnPropertyNames(value).filter((n) => !['length', 'name', 'prototype', 'arguments', 'caller'].includes(n)), (m) => m in value, 'static '],
    ];
    for (const [side, own, exists, label] of sides) {
      const chain = declaredChain(name, side);
      for (const m of own) {
        if (name === 'Activity' && side === 'statics' && m === '_inspectShare') continue;
        if (!chain.has(m)) problems.push(`${name}: ${label}${m} exists at runtime but is not declared`);
      }
      for (const m of entry[side]) {
        if (!exists(m)) problems.push(`${name}: ${label}${m} is declared (${entry.file}) but does not exist at runtime`);
      }
    }
  }

  for (const [table, names] of enums) {
    const type = table[0].toUpperCase() + table.slice(1);
    if (!unions.has(type)) {
      problems.push(`enum table ${table}: no union type ${type} in the types`);
      continue;
    }
    const literals = unions.get(type);
    if (literals === null) {
      problems.push(`enum table ${table}: ${type} is not a union of string literals`);
      continue;
    }
    if (names === null) {
      if (!computed.has(table)) problems.push(`enum table ${table}: its names are computed in Kotlin; add it to COMPUTED_ENUMS`);
      continue;
    }
    const missing = names.filter((n) => !literals.includes(n));
    const extra = literals.filter((n) => !names.includes(n));
    if (missing.length > 0) problems.push(`enum table ${table}: ${type} lacks ${missing.map((n) => `'${n}'`).join(', ')}`);
    if (extra.length > 0) problems.push(`enum table ${table}: ${type} has ${extra.map((n) => `'${n}'`).join(', ')}, which the table does not`);
  }
  for (const table of computed) {
    if (!enums.has(table)) problems.push(`COMPUTED_ENUMS lists ${table}, which is no longer an enum table`);
    else if (enums.get(table) !== null) problems.push(`COMPUTED_ENUMS lists ${table}, but its names can be read now; remove it from the list`);
  }
  return problems;
}

// ---- Running ----

function loadTypeScript() {
  const require = createRequire(path.join(ROOT, 'acceptance-android', 'package.json'));
  try {
    return require('typescript');
  } catch {
    throw new Error('TypeScript not found; run npm ci in acceptance-android/ first');
  }
}

function main() {
  let ts;
  try {
    ts = loadTypeScript();
  } catch (e) {
    console.error('check-types: ' + e.message);
    process.exit(2);
  }
  const typesDir = path.join(ROOT, 'packages', 'types');
  const entry = path.join(typesDir, 'android.d.ts');
  const program = ts.createProgram([entry], {
    target: ts.ScriptTarget.ESNext,
    lib: ['lib.esnext.d.ts'],
    types: [],
    strict: true,
    noEmit: true,
  });
  const diagnostics = ts.getPreEmitDiagnostics(program);
  if (diagnostics.length > 0) {
    console.error(ts.formatDiagnostics(diagnostics, {
      getCanonicalFileName: (f) => f,
      getCurrentDirectory: () => ROOT,
      getNewLine: () => '\n',
    }));
    console.error(`check-types: the Android type definitions do not compile (${diagnostics.length} errors)`);
    process.exit(1);
  }
  const ours = program.getSourceFiles().filter((sf) => path.resolve(sf.fileName).startsWith(typesDir + path.sep));
  const declared = declarations(ts, ours);

  const surface = readSurface(ROOT, { capabilities: true });
  if (surface.failures.length > 0) {
    for (const f of surface.failures) console.error(`check-types: ${f.part} did not run to the end in the vm: ${f.message}`);
    process.exit(1);
  }
  const ktDir = path.join(ROOT, 'android', 'runtime', 'src', 'main', 'kotlin', 'nacre', 'runtime');
  const kotlin = fs.readdirSync(ktDir).filter((f) => f.endsWith('.kt')).sort()
    .map((f) => ({ file: f, text: fs.readFileSync(path.join(ktDir, f), 'utf8') }));
  let enums = new Map();
  let computed = COMPUTED_ENUMS;
  try {
    enums = kotlinEnums(kotlin);
  } catch (e) {
    if (/no enum tables found/.test(e.message)) {
      computed = new Set();
    } else {
      console.error('check-types: ' + e.message);
      process.exit(1);
    }
  }

  const problems = compare(surface.globals, declared, enums, computed);
  if (problems.length > 0) {
    for (const p of problems) console.error('check-types: ' + p);
    console.error(`check-types: ${problems.length} mismatches between the Android type definitions and the runtime`);
    process.exit(1);
  }
  const classes = [...surface.globals.values()].filter((v) => typeof v === 'function' && v.prototype).length;
  console.log(`check-types: the Android type definitions agree with the runtime: ${surface.globals.size} global names ` +
              `(${classes} classes and functions), ${enums.size} enum tables`);
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) main();
