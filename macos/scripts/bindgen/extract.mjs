// bindgen's first stage: headers -> a neutral API description.
//
// It has clang dump the syntax tree as JSON (-Xclang -ast-dump=json) and picks out the declarations
// belonging to a framework: classes, categories, protocols, enums, structs, C functions, string
// constants. This only cares about "what the headers say", not what JS it should become; that is
// the job of rules.mjs.
//
// Why clang instead of scanning headers ourselves: macros (NS_ENUM, API_AVAILABLE), nullability
// annotations, strong / copy / weak on properties and getter aliases are all already resolved by
// clang.
import { spawn, execFileSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import readline from 'node:readline';

// ---------------------------------------------------------------- calling clang, reading one
// declaration at a time

// clang's dump is one huge JSON document (273 MB for UIKit), with the top-level declarations in the
// root node's inner array. Its indentation is fixed: each top-level declaration starts on its own
// line with "four spaces and {" and ends with "four spaces and }". Splitting on that parses one
// declaration at a time without reading the whole thing into memory.
async function* topLevelDecls(source, clangArgs) {
  const args = ['clang', '-x', 'objective-c', '-fsyntax-only', '-Xclang', '-ast-dump=json',
                ...clangArgs, source];
  const child = spawn('xcrun', args, { stdio: ['ignore', 'pipe', 'pipe'] });
  let stderr = '';
  child.stderr.on('data', (chunk) => { stderr += chunk; });
  const exited = new Promise((resolve) => child.on('close', resolve));

  let lines = null;
  let count = 0;
  for await (const line of readline.createInterface({ input: child.stdout, crlfDelay: Infinity })) {
    if (lines === null) {
      if (line === '    {') lines = ['{'];
    } else if (line === '    }' || line === '    },') {
      lines.push('}');
      count += 1;
      yield JSON.parse(lines.join('\n'));
      lines = null;
    } else {
      lines.push(line);
    }
  }
  const code = await exited;
  if (/\berror:/.test(stderr)) {
    throw new Error('clang reported errors while parsing ' + source + ':\n' + stderr.trim().split('\n').slice(0, 8).join('\n'));
  }
  // If nothing was split out, clang most likely changed the indentation of its dump: this extractor
  // itself has broken, so say so
  if (count === 0) {
    throw new Error('Could not split a single declaration out of the clang dump (exit code ' + code +
                    '). The dump format may have changed; the splitting in extract.mjs needs updating');
  }
}

// ---------------------------------------------------------------- which file each node is in

// In clang's JSON, the file of a location only appears when it differs from the last location
// written. So every node has to be walked in document order to know which file each declaration is
// in. While walking, the file and offsets are recorded on the node (_file, _begin, _end).
function trackLocations(node, state) {
  const visit = (loc) => {
    if (!loc) return;
    if (loc.spellingLoc || loc.expansionLoc) {
      visit(loc.spellingLoc);
      visit(loc.expansionLoc);
      return;
    }
    if (loc.file) state.file = loc.file;
  };
  const offsetOf = (loc) => (loc && loc.expansionLoc ? loc.expansionLoc.offset : loc && loc.offset);
  for (const key of Object.keys(node)) {
    const value = node[key];
    if (key === 'loc') {
      visit(value);
      node._file = state.file;
      node._offset = offsetOf(value);
    } else if (key === 'range') {
      visit(value.begin);
      node._begin = offsetOf(value.begin);
      visit(value.end);
      node._end = offsetOf(value.end);
    } else if (key === 'inner') {
      for (const child of value) if (child && typeof child === 'object') trackLocations(child, state);
    }
  }
}

// clang gives offsets in bytes, not characters (the two differ when a header has non-ASCII
// comments), so the source is stored and sliced as bytes
const sources = new Map();
function sourceBytes(file) {
  if (!sources.has(file)) {
    let bytes = Buffer.alloc(0);
    try { bytes = fs.readFileSync(file); } catch { /* if it can't be read, treat it as absent */ }
    sources.set(file, bytes);
  }
  return sources.get(file);
}
const slice = (file, from, to) => sourceBytes(file).subarray(Math.max(0, from), Math.max(0, to)).toString('utf8');

// ---------------------------------------------------------------- types

const QUALIFIERS = /\b(_Nullable|_Nonnull|_Null_unspecified|__kindof|__unsafe_unretained|__strong|__weak|__autoreleasing)\b/g;

// Nullability: true / false, null when the header does not annotate it. For blocks the annotation
// is written after (^, for other types at the end.
function nullabilityOf(qualType) {
  const block = qualType.match(/\(\^\s*(_Nullable|_Nonnull|_Null_unspecified)?\s*\)/);
  const found = block ? block[1] : (qualType.match(/(_Nullable|_Nonnull|_Null_unspecified)\s*(?:const)?\s*$/) || [])[1];
  if (found === '_Nullable') return true;
  if (found === '_Nonnull') return false;
  return null;
}

// How a type is written: nullability annotations and ownership qualifiers removed, and leading
// all-caps macro names starting with an underscore removed (clang prints macros such as
// UI_APPEARANCE_SELECTOR in front of the type).
export function cleanType(qualType) {
  return qualType
    .replace(QUALIFIERS, '')
    .replace(/^(?:[A-Z][A-Z0-9]*_[A-Z0-9_]+\s+)+/, '')
    .replace(/^\s*const\s+/, '')
    .replace(/\s+/g, ' ')
    .replace(/\(\^\s+\)/g, '(^)')
    .replace(/\s+\*/g, ' *')
    .replace(/\*\s+(?=[*>),])/g, '*')
    .replace(/\s*\bconst$/, '')
    .replace(/\s+([>),])/g, '$1')
    .trim();
}

// What an aliased type really is (CGFloat -> double, CGRect -> struct CGRect). Recorded as each one
// is seen during extraction; extract() starts with a fresh table (extraction runs one at a time,
// not in parallel)
let typedefs = new Map();
function noteType(type) {
  const written = cleanType(type.qualType);
  if (type.desugaredQualType && /^\w+$/.test(written)) {
    const actual = cleanType(type.desugaredQualType);
    if (actual !== written) typedefs.set(written, actual);
  }
  return written;
}

const typeOf = (type) => ({ type: noteType(type), nullable: nullabilityOf(type.qualType) });

// ---------------------------------------------------------------- deprecated and unavailable

// clang's JSON does not carry the contents of availability annotations (which platform, which
// version), so look back at the source. Only iOS ones count: API_DEPRECATED("…", macos(10.0,
// 10.5)) does not.
function availability(node, textBefore) {
  const has = (kind) => (node.inner || []).some((c) => c.kind === kind);
  let deprecated = has('DeprecatedAttr');
  let unavailable = has('UnavailableAttr');
  const text = textBefore + declText(node);
  for (const [, args] of text.matchAll(/API_DEPRECATED(?:_WITH_REPLACEMENT)?\s*\(((?:[^()]|\([^()]*\))*)\)/g)) {
    if (/\bmacos\s*\(\s*[\d.]+\s*,\s*[\d.]+/.test(args)) deprecated = true;
  }
  if (/\b(NS_DEPRECATED_MAC|NS_CLASS_DEPRECATED_MAC|NS_ENUM_DEPRECATED_MAC)\s*\(/.test(text)) deprecated = true;
  for (const [, args] of text.matchAll(/\bNS_(?:CLASS_|ENUM_)?DEPRECATED\s*\(([^)]*)\)/g)) {
    const parts = args.split(',').map((s) => s.trim());
    if (parts.length >= 2 && !/NA/.test(parts[1])) deprecated = true;
  }
  if (/\bNS_UNAVAILABLE\b|\bUNAVAILABLE_ATTRIBUTE\b/.test(text)) unavailable = true;
  for (const [, args] of text.matchAll(/API_UNAVAILABLE\s*\(([^)]*)\)/g)) {
    if (/\bmacos\b/.test(args)) unavailable = true;
  }
  const result = { deprecated, unavailable };
  for (const [, args] of text.matchAll(/API_AVAILABLE\s*\(((?:[^()]|\([^()]*\))*)\)/g)) {
    const mac = args.match(/\bmacos\s*\(\s*([\d.]+)/);
    if (mac) result.introduced = mac[1];
  }
  if (!result.introduced) {
    const legacy = text.match(/\bNS_(?:CLASS_|ENUM_)?AVAILABLE_MAC\s*\(\s*(\d+)_(\d+)/);
    if (legacy) result.introduced = legacy[1] + '.' + legacy[2];
  }
  return result;
}

// The stretch of source for one enum value: up to the first comma or closing brace outside
// parentheses (the text inside an annotation can contain commas itself: API_DEPRECATED("use A, not
// B", ios(2.0, 13.0)))
function constantText(node) {
  if (node._file === undefined || node._begin === undefined) return '';
  const text = slice(node._file, node._begin, node._begin + 600);
  let depth = 0;
  let quoted = false;
  for (let i = 0; i < text.length; i += 1) {
    const ch = text[i];
    if (quoted) { if (ch === '\\') i += 1; else if (ch === '"') quoted = false; continue; }
    if (ch === '"') quoted = true;
    else if (ch === '(') depth += 1;
    else if (ch === ')') depth -= 1;
    else if (depth === 0 && (ch === ',' || ch === '}')) return text.slice(0, i);
  }
  return text;
}

// The stretch of source for one declaration: from its start to the first semicolon after it
function declText(node) {
  if (node._text !== undefined) return node._text;
  if (node._file === undefined || node._begin === undefined) return '';
  const from = node._begin;
  const semicolon = sourceBytes(node._file).indexOf(';', node._end === undefined ? from : node._end);
  return slice(node._file, from, semicolon === -1 ? from + 400 : semicolon + 1);
}

// Annotations of classes and protocols are written before @interface: look back to where the
// previous declaration ended
function textBeforeDecl(node) {
  if (node._file === undefined || node._begin === undefined) return '';
  const back = slice(node._file, node._begin - 600, node._begin);
  const cut = Math.max(back.lastIndexOf('@end'), back.lastIndexOf(';'), back.lastIndexOf('}'));
  return cut === -1 ? back : back.slice(cut + 1);
}

// ---------------------------------------------------------------- members

function describeProperty(node) {
  const getter = node.getter && node.getter.name !== node.name ? node.getter.name : null;
  const ownership = node.copy ? 'copy' : node.weak ? 'weak' : (node.strong || node.retain) ? 'strong'
    : (node.assign || node.unsafe_unretained) ? 'assign' : null;
  const info = typeOf(node.type);
  if (info.nullable === null && /^@property\s*\([^)]*\b(?:nullable|null_resettable)\b/.test(declText(node))) {
    info.nullable = true;
  }
  return { name: node.name, getter, ...info, readonly: node.readonly === true,
           ownership, static: node.class === true, ...availability(node, '') };
}

function describeMethod(node) {
  const params = (node.inner || []).filter((c) => c.kind === 'ParmVarDecl')
    .map((p) => ({ name: p.name || '', ...typeOf(p.type) }));
  return { selector: node.name, static: node.instance !== true, returns: typeOf(node.returnType),
           params, ...availability(node, ''),
           designated: (node.inner || []).some((c) => c.kind === 'ObjCDesignatedInitializerAttr') };
}

function members(node) {
  const properties = [];
  const methods = [];
  for (const child of node.inner || []) {
    if (child.kind === 'ObjCPropertyDecl') properties.push(describeProperty(child));
    // isImplicit ones are the accessor methods that come with a property, which is already listed
    else if (child.kind === 'ObjCMethodDecl' && !child.isImplicit) methods.push(describeMethod(child));
  }
  return { properties, methods };
}

// Which protocol methods are optional: the JSON doesn't say, so look at the nearest preceding
// @optional / @required in the source
function markOptional(node, described) {
  const kids = (node.inner || []).filter((c) => c.kind === 'ObjCMethodDecl' && !c.isImplicit);
  kids.forEach((child, i) => {
    const before = slice(node._file || '', node._begin || 0, child._begin || 0);
    described.methods[i].optional = before.lastIndexOf('@optional') > before.lastIndexOf('@required');
  });
}

// ---------------------------------------------------------------- enum values

function evaluate(node, env, unsigned) {
  const wrap = (v) => (v === null ? null : unsigned ? BigInt.asUintN(64, v) : BigInt.asIntN(64, v));
  const inner = (i) => (node.inner && node.inner[i] ? evaluate(node.inner[i], env, unsigned) : null);
  switch (node.kind) {
    case 'ConstantExpr':
      return node.value !== undefined ? BigInt(node.value) : inner(0);
    case 'IntegerLiteral':
      return BigInt(node.value);
    case 'CharacterLiteral':
      return BigInt(node.value);
    case 'ImplicitCastExpr': case 'ParenExpr': case 'CStyleCastExpr':
      return inner(0);
    case 'DeclRefExpr': {
      const name = node.referencedDecl && node.referencedDecl.name;
      return env.has(name) ? env.get(name) : null;
    }
    case 'UnaryOperator': {
      const v = inner(0);
      if (v === null) return null;
      return wrap(node.opcode === '-' ? -v : node.opcode === '~' ? ~v : node.opcode === '+' ? v : null);
    }
    case 'BinaryOperator': {
      const a = inner(0);
      const b = inner(1);
      if (a === null || b === null) return null;
      const ops = { '<<': () => a << b, '>>': () => a >> b, '|': () => a | b, '&': () => a & b,
                    '^': () => a ^ b, '+': () => a + b, '-': () => a - b, '*': () => a * b };
      return ops[node.opcode] ? wrap(ops[node.opcode]()) : null;
    }
    default:
      return null;
  }
}

function enumDeclText(node) {
  if (node._file === undefined || node._begin === undefined) return '';
  const bytes = sourceBytes(node._file);
  const end = node._end === undefined ? node._begin : node._end;
  const decl = slice(node._file, node._begin, end + 1);
  const brace = decl.indexOf('{');
  const head = brace === -1 ? decl : decl.slice(0, brace);
  const semicolon = bytes.indexOf(';', end);
  const tail = semicolon === -1 ? '' : slice(node._file, end, semicolon + 1);
  return head + ' ' + tail;
}

export function describeEnum(node) {
  const underlying = node.fixedUnderlyingType ? node.fixedUnderlyingType.qualType : null;
  const unsigned = /unsigned/.test((node.fixedUnderlyingType || {}).desugaredQualType || underlying || '');
  const env = new Map();
  let previous = -1n;
  const constants = [];
  for (const child of node.inner || []) {
    if (child.kind !== 'EnumConstantDecl') continue;
    const init = (child.inner || []).find((c) => !/Attr$/.test(c.kind));
    let value = init ? evaluate(init, env, unsigned) : (previous === null ? null : previous + 1n);
    env.set(child.name, value);
    previous = value;
    const constant = { name: child.name, value: value === null ? null : String(value) };
    const { deprecated, unavailable, introduced } = availability({ ...child, _text: constantText(child) }, '');
    if (deprecated) constant.deprecated = true;
    if (unavailable) constant.unavailable = true;
    if (introduced) constant.introduced = introduced;
    constants.push(constant);
  }
  return { name: node.name || null, type: underlying,
           options: (node.inner || []).some((c) => c.kind === 'FlagEnumAttr'),
           ...availability({ ...node, _text: enumDeclText(node) }, textBeforeDecl(node)), constants };
}

// ---------------------------------------------------------------- entry point

/**
 * Extract the API description of one framework.
 * @param {object} input
 * @param {string} input.framework framework name, only written into the result
 * @param {string} input.source the file handed to clang (a header, or a .m that imports the
 *   umbrella header)
 * @param {(file: string, offset: number) => boolean} input.owns whether the declaration at this
 *   location belongs to this framework
 * @param {string[]} [input.clangArgs]
 */
export async function extract({ framework, source, owns, clangArgs = [] }) {
  const classes = new Map();
  const pendingCategories = [];
  const protocols = new Map();
  const enums = [];
  const structs = [];
  const functions = [];
  const typedStrings = new Map();
  const constants = [];
  const state = { file: undefined };
  typedefs = new Map();

  for await (const node of topLevelDecls(source, clangArgs)) {
    trackLocations(node, state);
    if (node._file === undefined || !owns(node._file, node._offset || 0)) continue;

    if (node.kind === 'ObjCInterfaceDecl') {
      // A forward declaration like @class Foo;: its range ends at the name (a definition's range
      // ends at @end)
      if (node._end === node._offset) continue;
      const body = members(node);
      classes.set(node.name, {
        name: node.name, super: (node.super && node.super.name) || null,
        protocols: (node.protocols || []).map((p) => p.name),
        header: path.basename(node._file), ...availability({ ...node, _text: '' }, textBeforeDecl(node)), ...body });
    } else if (node.kind === 'ObjCCategoryDecl') {
      pendingCategories.push({ class: node.interface ? node.interface.name : null, name: node.name || '',
                               protocols: (node.protocols || []).map((p) => p.name),
                               header: path.basename(node._file),
                               ...availability({ ...node, _text: '' }, textBeforeDecl(node)),
                               ...members(node) });
    } else if (node.kind === 'ObjCProtocolDecl') {
      if (node._end === node._offset) continue;   // @protocol Foo; forward declaration
      const body = members(node);
      markOptional(node, body);
      protocols.set(node.name, { name: node.name, protocols: (node.protocols || []).map((p) => p.name),
                                 header: path.basename(node._file), ...body });
    } else if (node.kind === 'EnumDecl') {
      if ((node.inner || []).some((c) => c.kind === 'EnumConstantDecl')) enums.push(describeEnum(node));
    } else if (node.kind === 'RecordDecl') {
      const fields = (node.inner || []).filter((c) => c.kind === 'FieldDecl')
        .map((f) => ({ name: f.name, type: noteType(f.type) }));
      if (node.name && node.completeDefinition && fields.length > 0) structs.push({ name: node.name, fields });
    } else if (node.kind === 'FunctionDecl') {
      const signature = node.type.qualType;
      functions.push({ name: node.name,
                       returns: { type: cleanType(signature.slice(0, signature.indexOf('('))) },
                       params: (node.inner || []).filter((c) => c.kind === 'ParmVarDecl')
                         .map((p) => ({ name: p.name || '', type: noteType(p.type) })),
                       inline: node.inline === true, ...availability(node, '') });
    } else if (node.kind === 'TypedefDecl') {
      // Record the typedef itself too: that is where enum and struct type names come from
      if (node.name && node.type) typedefs.set(node.name, cleanType(node.type.desugaredQualType || node.type.qualType));
      if ((node.inner || []).some((c) => c.kind === 'SwiftNewTypeAttr')) {
        typedStrings.set(node.name, { name: node.name, type: cleanType(node.type.qualType), constants: [] });
      }
    } else if (node.kind === 'VarDecl') {
      const type = noteType(node.type);
      constants.push({ name: node.name, type });
      if (typedStrings.has(type)) typedStrings.get(type).constants.push(node.name);
    }
  }

  // Categories on our own classes merge into the class; categories on others' classes are listed
  // separately
  const categories = [];
  for (const category of pendingCategories) {
    const target = classes.get(category.class);
    if (!target) { categories.push(category); continue; }
    const inheritAvail = (member) => ({
      ...member,
      deprecated: member.deprecated || category.deprecated,
      unavailable: member.unavailable || category.unavailable,
      ...(member.introduced || !category.introduced ? {} : { introduced: category.introduced }),
    });
    target.properties.push(...category.properties.map(inheritAvail));
    target.methods.push(...category.methods.map(inheritAvail));
    for (const p of category.protocols) if (!target.protocols.includes(p)) target.protocols.push(p);
  }

  // Keep only aliases that differ from the underlying type
  const aliases = {};
  for (const name of [...typedefs.keys()].sort()) if (typedefs.get(name) !== name) aliases[name] = typedefs.get(name);
  return { framework, classes: [...classes.values()], categories, protocols: [...protocols.values()],
           enums, structs, functions, typedStrings: [...typedStrings.values()], constants, typedefs: aliases };
}

/** Path of the macOS SDK */
export function sdkPath() {
  return execFileSync('xcrun', ['--sdk', 'macosx', '--show-sdk-path'], { encoding: 'utf8' }).trim();
}

export async function extractFramework(framework, sdk = sdkPath()) {
  const headers = path.join(fs.realpathSync(sdk), 'System/Library/Frameworks', framework + '.framework', 'Headers');
  if (!fs.existsSync(headers)) throw new Error('The SDK has no headers for ' + framework + '.framework: ' + headers);
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'nacre-bindgen-'));
  const source = path.join(dir, framework + '.m');
  fs.writeFileSync(source, '#import <' + framework + '/' + framework + '.h>\n');
  try {
    const marker = '/' + framework + '.framework/Headers/';
    const api = await extract({
      framework, source,
      owns: (file) => file.includes(marker),
      clangArgs: ['-isysroot', sdk, '-target', 'arm64-apple-macos14.0'],
    });
    const version = execFileSync('xcrun', ['--sdk', 'macosx', '--show-sdk-version'], { encoding: 'utf8' }).trim();
    return { sdk: 'macOS ' + version, ...api };
  } finally {
    fs.rmSync(dir, { recursive: true, force: true });
  }
}
