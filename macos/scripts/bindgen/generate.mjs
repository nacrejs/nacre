// bindgen's third stage: the first draft. Writes a domain's full set of files in the hand-written
// format:
//
//   ios/Runtime/Bridge/Nacre<domain>.mm          native: one domain, registers one table
//   ios/Runtime/Builtin/parts/50-<domain>.js     built-in script: one part
//   packages/types/ios/<domain>.d.ts             type definitions
//   acceptance/src/steps/<domain>.js             acceptance: one read/write round trip per property
//   docs/ios/api/<domain>.md                     member list: names and types only
//
// **Generated once, after that they are ordinary hand-written files**: edit them directly, bindgen
// will not touch them again. Events, methods whose ownership cannot be determined, members to
// tighten, default-value assertions and the effects in the docs are all written by a person after
// generation. It follows the same conventions as hand-written groups, so it goes through the same
// registration and check-api.sh.
//
// A domain has two kinds of classes: those never bound, written in full; those already written by
// hand, which only get the members they lack (attached to the prototype, with declaration merging
// in the types). Two kinds of members can be written:
//   properties  boolean, number, string, enum, bitmask, struct, color, and those whose value is
//               another native object (that class must exist in JS)
//   methods     instance methods whose parameters and return value are boolean, number, string,
//               enum, bitmask, struct or another native object.
//               Those taking objects must record ownership: classified by the verb in the method
//               name; unrecognized ones are not written (see decideOwnership)
// Everything else (arrays, callbacks, class methods, events) is not written but listed in the
// result with the reason; those are left to a person.
import { enumValues, lowerFirst, methodShape, propertyName, typeKind } from './rules.mjs';

export const HEADER = 'First drafted by bindgen; now an ordinary handwritten file. Edit it directly; bindgen will not touch it again.';
// The member list goes into docs/ios/api/, whose pages are written in Chinese, so its header stays Chinese
const DOCS_HEADER = '初稿是 bindgen 生成的。之后它是普通的手写文件：直接改，bindgen 不会再碰它。';
export const pascal = (domain) => domain.split('-').map((part) => part[0].toUpperCase() + part.slice(1)).join('');
export const INTEGERS = /^(unsigned |signed )?(char|short|int|long|long long)$/;
const SKIP_REASON = { object: 'object', array: 'array', block: 'callback',
                      delegate: 'delegate', stringEnum: 'string constant', unmapped: 'unrecognized type', void: 'unrecognized type',
                      errorOut: 'unrecognized type' };
// Types that can be generated for method parameters and return values. Colors can be generated on
// properties but not yet on methods:
// they cross the bridge as objects, and the method channel only carries values for now
const METHOD_KINDS = new Set(['boolean', 'number', 'string', 'enum', 'options', 'struct']);
// Structs that have a corresponding class in JS. Each needs four things: the field table the JS
// side uses to check fields, a function wrapping the plain object read back into the class, and the
// two native conversion functions; plus the type the type definitions accept on write (an instance
// or a plain object with the same fields)
export const STRUCTS = {
  CGRect: { fields: 'RECT_FIELDS', wrap: 'toRect', toJSON: 'RectToJSON', fromJSON: 'JSONToRect', like: 'CGRectLike',
            names: ['x', 'y', 'width', 'height'] },
  CGPoint: { fields: 'POINT_FIELDS', wrap: 'toPoint', toJSON: 'PointToJSON', fromJSON: 'JSONToPoint', like: 'CGPointLike',
             names: ['x', 'y'] },
  CGSize: { fields: 'SIZE_FIELDS', wrap: 'toSize', toJSON: 'SizeToJSON', fromJSON: 'JSONToSize', like: 'CGSizeLike',
            names: ['width', 'height'] },
  NSEdgeInsets: { fields: 'INSETS_FIELDS', wrap: 'toInsets', toJSON: 'InsetsToJSON', fromJSON: 'JSONToInsets',
                  like: 'NSEdgeInsetsLike', names: ['top', 'left', 'bottom', 'right'] },
  NSDirectionalEdgeInsets: { fields: 'DIRECTIONAL_INSETS_FIELDS', wrap: 'toDirectionalInsets',
                             toJSON: 'DirectionalInsetsToJSON', fromJSON: 'JSONToDirectionalInsets',
                             like: 'NSDirectionalEdgeInsetsLike', names: ['top', 'leading', 'bottom', 'trailing'] },
  CGAffineTransform: { fields: 'TRANSFORM_FIELDS', wrap: 'toTransform', toJSON: 'TransformToJSON',
                       fromJSON: 'JSONToTransform', like: 'CGAffineTransform', names: ['a', 'b', 'c', 'd', 'tx', 'ty'] },
  CAFrameRateRange: { fields: 'FRAME_RATE_FIELDS', wrap: 'toFrameRateRange', toJSON: 'FrameRateRangeToJSON',
                      fromJSON: 'JSONToFrameRateRange', like: 'CAFrameRateRangeLike',
                      names: ['minimum', 'maximum', 'preferred'] },
};
// Which JS class a struct type maps to. Returns { name, known: false } when there is none
export function structOf(type, ctx) {
  let cur = type;
  for (let i = 0; i < 6 && cur && !STRUCTS[cur]; i += 1) {
    const alias = ctx.typedefs.get(cur);
    if (!alias || alias === cur) break;
    const m = alias.match(/^struct (\w+)$/);
    cur = m ? m[1] : alias;
  }
  return STRUCTS[cur] ? { name: cur, known: true, ...STRUCTS[cur] } : { name: type, known: false };
}
const noStruct = (name) => 'struct ' + name + ' has no class in JS';
const NO_READER = 'the overrides do not say how to read this type';
const UNKNOWN_OWNERSHIP = 'takes an object, and how to record ownership cannot be worked out (add it to the overrides)';
// Methods that only look at the argument and do not keep it
export const QUERY = /^(is|can|should|has|contains|does|index|convert|compare)([A-Z]|$)/;
export const upperFirst = (text) => text[0].toUpperCase() + text.slice(1);
export const classOf = (type) => (type.match(/^(\w+) \*$/) || [])[1] || null;
export const RESERVED = new Set(['default', 'class', 'new', 'delete', 'function', 'var', 'in', 'this', 'switch', 'case',
                          'for', 'while', 'do', 'if', 'else', 'return', 'typeof', 'void', 'with', 'options', 'o']);

export const newerThan = (version, target) => {
  const a = version.split('.').map(Number);
  const b = target.split('.').map(Number);
  for (let i = 0; i < Math.max(a.length, b.length); i += 1) {
    if ((a[i] || 0) !== (b[i] || 0)) return (a[i] || 0) > (b[i] || 0);
  }
  return false;
};

/**
 * @param {object} input
 * @param {string} input.domain the domain name, lowercase with hyphens (color-well). File names,
 *   native function names and enum table names follow it
 * @param {string} [input.partPrefix] number at the start of the built-in script's file name,
 *   default 50. If a hand-written class this domain uses is defined at the 50 level, it must come
 *   after that
 * @param {object} input.api result of extract(), one framework
 * @param {string[]} input.classes the list: classes in this framework to generate
 * @param {{ classes: Map<string, any>, enums: Map<string, string[]> }} input.hand the hand-written side
 * @param {string} input.deploymentTarget the lowest supported iOS version. Members only on newer
 *   systems are not generated
 * @param {{ types?: Record<string, { ts: string, fromNames: string, names: string, namesIn?: string }> }} [input.overrides]
 *   Supplementary table. types are bitmask types the hand-written side already converts itself
 *   (UIControlState: normal is 0, but it is a name); generated code uses those functions and that
 *   type notation instead of building another table.
 *   methods are object-taking methods whose verb does not tell how to record ownership:
 *   { className: { selector: { owns, key / group, why } } }, owns is set (record one, key is the
 *   slot) / add (add to group) / remove (remove from group) / none (don't record, why required).
 *   exclude are members not to generate: { className: [names in JS] }.
 *   protocols are "this class implements the members of this protocol":
 *   { className: [protocolName] }. Headers don't show which optional protocol members a class
 *   actually implements, so protocol members not listed here are not generated
 * @returns {{ files: Record<string, string>, report: { class: string, generated: string[], methods: string[],
 *             skipped: { kind: 'property' | 'method', name: string, reason: string }[] }[] }}
 */
export function generate({ api, domain: domainName, partPrefix = '50', classes, hand, deploymentTarget, overrides = {} }) {
  if (!/^[a-z][a-z0-9]*(-[a-z0-9]+)*$/.test(domainName || '')) {
    throw new Error('the domain name must be lowercase words joined by hyphens (such as color-well); got ' + JSON.stringify(domainName));
  }
  const framework = api.framework;
  // Prefix of native-side names. Enum table functions are not static, so when two domains use the
  // same enum the names must not clash; that is why table names carry it too
  const domain = pascal(domainName);
  const byName = new Map(api.classes.map((c) => [c.name, c]));
  const enumDecls = new Map(api.enums.filter((e) => e.name).map((e) => [e.name, e]));
  const ctx = { enums: enumDecls, structs: new Set(api.structs.map((s) => s.name)),
                classes: new Set([...byName.keys(), ...hand.classes.keys()]),
                typedStrings: new Set(api.typedStrings.map((t) => t.name)),
                typedefs: new Map(Object.entries(api.typedefs || {})) };

  const usedEnums = new Map();   // type name -> [{ js, objc }]
  const usedMasks = new Map();   // type name -> the bitmask table and its function names
  const maskOf = (type) => {
    const name = enumTypeName(type, ctx);
    if (!usedMasks.has(name)) usedMasks.set(name, maskTable(name, enumDecls, hand, (overrides.types || {})[name], domain));
    return usedMasks.get(name);
  };
  const plans = [];
  const report = [];

  // Names a class already has on the hand-written side (declared by itself, and added through
  // declaration merging)
  const handNames = (name) => {
    const entry = hand.classes.get(name);
    return entry ? [...(entry.properties || new Map()).keys(), ...(entry.methods || new Map()).keys()] : [];
  };
  const superOf = (name) => (byName.has(name) ? byName.get(name).super : (hand.classes.get(name) || {}).super) || null;
  const depthOf = (name) => {
    let depth = 0;
    for (let up = superOf(name); up; up = superOf(up)) depth += 1;
    return depth;
  };
  // Superclasses first: a subclass needs to know which names its superclass already has
  // (hand-written, and generated in this run). Subclasses redeclaring superclass members in headers
  // is common (UIImageView declares userInteractionEnabled again)
  const generatedNames = new Map();
  const order = [...classes].sort((x, y) => depthOf(x) - depthOf(y));

  for (const name of order) {
    const cls = byName.get(name);
    if (!cls) throw new Error(name + ': not in the ' + framework + ' headers');
    // Classes already written by hand only get the members they lack; classes never bound are
    // generated in full
    const extend = hand.classes.has(name);
    if (!extend && !hand.classes.has(cls.super) && !classes.includes(cls.super)) {
      throw new Error(name + ': superclass ' + cls.super + ' is not bound yet, so there is no class to extend on the JS side');
    }
    if (!extend && cls.methods.some((m) => m.selector === 'init' && m.unavailable)) {
      throw new Error(name + ': init is unavailable, so objects must be created by another method, which the generator does not write yet');
    }
    const taken = new Set(handNames(name));
    for (let up = superOf(name); up; up = superOf(up)) {
      for (const n of handNames(up)) taken.add(n);
      for (const n of generatedNames.get(up) || []) taken.add(n);
    }
    const excluded = new Set((overrides.exclude || {})[name] || []);
    const members = { ...cls, properties: [...cls.properties], methods: [...cls.methods] };
    for (const protocolName of (overrides.protocols || {})[name] || []) {
      const protocol = api.protocols.find((p) => p.name === protocolName);
      if (!protocol) throw new Error(name + ': protocol ' + protocolName + ' named in the overrides is not in the ' + framework + ' headers');
      members.properties.push(...protocol.properties);
      members.methods.push(...protocol.methods);
    }
    const plan = { name, super: cls.super, extend, properties: [], methods: [] };
    const entry = { class: name, extended: extend, generated: [], methods: [], skipped: [] };
    for (const p of members.properties) {
      const js = propertyName(p);
      // Already hand-written (or this name was already generated once): leave it, and it does not
      // count as "not generated"
      if (taken.has(js) || entry.generated.includes(js)) continue;
      const skip = (reason) => entry.skipped.push({ kind: 'property', name: js, reason });
      if (excluded.has(js)) { skip('excluded in the overrides'); continue; }
      if (p.deprecated) { skip('deprecated'); continue; }
      if (p.unavailable) { skip('unavailable'); continue; }
      if (p.static) { skip('class property'); continue; }
      if (p.introduced && newerThan(p.introduced, deploymentTarget)) { skip('needs iOS ' + p.introduced); continue; }
      const kind = typeKind(p.type, ctx);
      // The value is another native object: its class must exist in JS (hand-written, or also in
      // the list), otherwise there is no class to wrap what is read back
      const objectClass = kind === 'object' ? (p.type.match(/^(\w+) \*$/) || [])[1] : null;
      if (kind === 'object' && objectClass && !hand.classes.has(objectClass) && !classes.includes(objectClass)) {
        skip('its class ' + objectClass + ' is not bound yet');
        continue;
      }
      if (SKIP_REASON[kind] && !(kind === 'object' && objectClass)) { skip(SKIP_REASON[kind]); continue; }
      const item = { js, objc: p.name, getter: p.getter || p.name, kind, readonly: p.readonly,
                     nullable: p.nullable !== false, type: p.type };
      if (kind === 'object') {
        item.objectClass = objectClass;
        // Ownership follows what the header says: weak / assign are back edges and not recorded;
        // the rest (strong, copy, read-only properties with nothing written) are held by native,
        // and the JS side records an edge too
        item.owned = p.ownership !== 'weak' && p.ownership !== 'assign';
      }
      if (kind === 'number') {
        const actual = ctx.typedefs.get(p.type) || p.type;
        item.integer = INTEGERS.test(actual);
        item.single = actual === 'float';
      }
      if (kind === 'enum') {
        item.enumType = enumTypeName(p.type, ctx);
        if (!usedEnums.has(item.enumType)) usedEnums.set(item.enumType, enumTable(item.enumType, enumDecls, hand));
      }
      if (kind === 'options') {
        item.mask = maskOf(p.type);
        if (!item.mask.namesIn) { skip(NO_READER); continue; }
      }
      if (kind === 'struct') {
        item.struct = structOf(p.type, ctx);
        if (!item.struct.known) { skip(noStruct(item.struct.name)); continue; }
      }
      plan.properties.push(item);
      entry.generated.push(js);
    }
    planMethods(members, plan, entry, { ctx, deploymentTarget, usedEnums, enumDecls, hand, maskOf, classes, overrides,
                                        extend, taken, excluded });
    generatedNames.set(name, [...entry.generated, ...entry.methods]);
    plans.push(plan);
    report.push(entry);
  }
  // Computed superclass first, written out in list order
  const inListOrder = (x, y) => classes.indexOf(x.name || x.class) - classes.indexOf(y.name || y.class);
  plans.sort(inListOrder);
  report.sort(inListOrder);

  return {
    files: {
      ['ios/Runtime/Bridge/Nacre' + domain + '.mm']: renderNative(domain, domainName, plans, usedEnums, usedMasks),
      ['ios/Runtime/Builtin/parts/' + partPrefix + '-' + domainName + '.js']: renderScript(domainName, plans),
      ['packages/types/ios/' + domainName + '.d.ts']: renderTypes(domainName, plans, usedEnums, usedMasks),
      ['acceptance/src/steps/' + domainName + '.js']: renderAcceptance(domain, plans, usedEnums),
      ['docs/ios/api/' + domainName + '.md']: renderDocs(domainName, plans),
    },
    report,
  };
}

// How a value (method parameter or return value) crosses the bridge
function valueOf(type, nullable, { ctx, usedEnums, enumDecls, hand, maskOf }) {
  const kind = typeKind(type, ctx);
  const value = { kind, type, nullable: nullable !== false };
  if (kind === 'options') value.mask = maskOf(type);
  if (kind === 'struct') value.struct = structOf(type, ctx);
  if (kind === 'object') value.objectClass = classOf(type);
  if (kind === 'number') {
    const actual = ctx.typedefs.get(type) || type;
    value.integer = INTEGERS.test(actual);
    value.single = actual === 'float';
  }
  if (kind === 'enum') {
    value.enumType = enumTypeName(type, ctx);
    if (!usedEnums.has(value.enumType)) usedEnums.set(value.enumType, enumTable(value.enumType, enumDecls, hand));
  }
  return value;
}

// Pick the methods that can be generated. The method name is the first part of the selector; a name
// shared by several selectors (insertTitle:atIndex: and insertTitle:aboveIndex:) is not generated
// for now: that needs dispatching on which keys were passed, and the hand-written code does it
// differently each time, with no mechanical rule
function planMethods(cls, plan, entry, env) {
  const usable = cls.methods.filter((m) => !/^init($|[A-Z])/.test(m.selector));
  const count = new Map();
  for (const m of usable) {
    const { name } = methodShape(m.selector);
    count.set(name, (count.get(name) || 0) + 1);
  }
  const reported = new Set();
  const propertyNames = new Set(cls.properties.flatMap((p) => [p.name, propertyName(p)]));
  for (const m of usable) {
    const shape = methodShape(m.selector);
    if (env.taken.has(shape.name) || entry.methods.includes(shape.name)) continue;
    const skip = (reason) => {
      if (reported.has(shape.name)) return;
      reported.add(shape.name);
      entry.skipped.push({ kind: 'method', name: shape.name, reason });
    };
    if (env.excluded.has(shape.name)) { skip('excluded in the overrides'); continue; }
    // Methods the system calls to tell a subclass "something happened" (didMoveToSuperview,
    // tintColorDidChange). Native classes are not subclassed in JS, so they cannot be overridden;
    // calling them yourself does nothing either
    if (m.params.length === 0 && m.returns.type === 'void' && !m.static &&
        (/^(did|will)[A-Z]/.test(shape.name) || /DidChange$/.test(shape.name))) {
      skip('a notification for subclasses to override; native classes are not subclassed');
      continue;
    }
    if (/^draw[A-Z]/.test(shape.name) && !m.static) { skip('must be called inside a drawing context, which JS does not have'); continue; }
    if (count.get(shape.name) > 1) { skip('several selectors share this name'); continue; }
    if (m.deprecated) { skip('deprecated'); continue; }
    if (m.unavailable) { skip('unavailable'); continue; }
    if (m.static) { skip('class method'); continue; }
    if (m.introduced && newerThan(m.introduced, env.deploymentTarget)) { skip('needs iOS ' + m.introduced); continue; }
    if (propertyNames.has(shape.name)) { skip('same name as a property'); continue; }
    const paramKinds = m.params.map((p) => typeKind(p.type, env.ctx));
    const returnKind = m.returns.type === 'void' ? null : typeKind(m.returns.type, env.ctx);
    const bad = [...paramKinds, ...(returnKind ? [returnKind] : [])].find((k) => k !== 'object' && !METHOD_KINDS.has(k));
    if (bad) { skip(bad === 'color' ? 'color' : SKIP_REASON[bad] || 'unrecognized type'); continue; }
    const badStruct = [...m.params.map((p) => p.type), m.returns.type]
      .find((type) => typeKind(type, env.ctx) === 'struct' && !structOf(type, env.ctx).known);
    if (badStruct) { skip(noStruct(structOf(badStruct, env.ctx).name)); continue; }
    // Object: its class must exist in JS
    const known = (name) => name !== null && (env.hand.classes.has(name) || env.classes.includes(name));
    const strange = m.params.find((p, i) => paramKinds[i] === 'object' && !known(classOf(p.type)));
    if (strange) { skip(classOf(strange.type) ? 'its class ' + classOf(strange.type) + ' is not bound yet' : 'unrecognized type'); continue; }
    if (returnKind === 'object' && !known(classOf(m.returns.type))) {
      skip(classOf(m.returns.type) ? 'the returned class ' + classOf(m.returns.type) + ' is not bound yet' : 'unrecognized type');
      continue;
    }
    const objectAt = paramKinds.map((k, i) => (k === 'object' ? i : -1)).filter((i) => i >= 0);
    // check-api.sh's ownership check splits by methods in the class body and cannot see methods
    // attached to the prototype. Without that check as a safety net, object-taking methods are not
    // added to already-bound classes for now
    if (env.extend && objectAt.length > 0) { skip('adding methods that take objects to an already bound class is not supported yet'); continue; }
    let ownership = null;
    if (objectAt.length > 0) {
      ownership = decideOwnership(cls, m, shape, objectAt, returnKind === 'object', env);
      if (ownership === null) { skip(UNKNOWN_OWNERSHIP); continue; }
    }
    if (m.returns.type !== 'void' && typeKind(m.returns.type, env.ctx) === 'options' && !env.maskOf(m.returns.type).namesIn) {
      skip(NO_READER);
      continue;
    }
    const params = m.params.map((p, i) => {
      // The first parameter is positional, named as in the header; the rest are options keys, named
      // after the selector parts
      const key = i === 0 ? null : shape.options[i - 1];
      const local = /^[A-Za-z_]\w*$/.test(p.name) && !RESERVED.has(p.name) ? p.name : 'value';
      return { ...valueOf(p.type, p.nullable, env), key, name: i === 0 ? local : key,
               // animated may be omitted, meaning no animation; other keys are required
               optional: key === 'animated' && typeKind(p.type, env.ctx) === 'boolean' };
    });
    plan.methods.push({ name: shape.name, selector: m.selector, params, ownership, ownedAs: null,
                        returns: m.returns.type === 'void' ? null : valueOf(m.returns.type, m.returns.nullable, env) });
    entry.methods.push(shape.name);
  }
  // set… paired with its getter: setIcon:forState: with iconForState:. Paired methods record the
  // object in the same slot, so the wrapper read back and the one set are the same edge
  for (const setter of plan.methods) {
    if (!setter.ownership || setter.ownership.owns !== 'set') continue;
    const rest = setter.params.filter((p, i) => i !== setter.ownership.index);
    if (rest.length === 0) continue;
    const getter = plan.methods.find((g) => g.name === setter.ownership.base + rest.map((p) => upperFirst(p.key)).join('') &&
      g.returns && g.returns.kind === 'object' && g.params.length === rest.length && !g.ownership);
    if (getter) getter.ownedAs = setter.ownership.base;
  }
}

// How the JS side should record ownership for a method taking an object. Returning null means
// unrecognized: not generated. Headers do not say whether a method keeps its argument, so only the
// few kinds whose method names make it clear are recognized; uncertain ones are not guessed. An
// extra record only keeps one more reference, but records must not grow without bound: add / insert
// is only recorded when the class has an object-taking remove to pair with it, otherwise what is
// added could never be removed.
export function decideOwnership(cls, m, shape, objectAt, returnsObject, env) {
  const where = '-[' + cls.name + ' ' + m.selector + ']';
  const override = ((env.overrides.methods || {})[cls.name] || {})[m.selector];
  if (override) {
    if (!['set', 'add', 'remove', 'clear', 'none'].includes(override.owns)) {
      throw new Error(where + ': owns in the overrides must be set / add / remove / clear / none');
    }
    if (override.owns === 'none' && !override.why) {
      throw new Error(where + ': the overrides say not to record ownership (owns: none), so they must give the reason in why');
    }
    return { owns: override.owns, base: override.key || shape.name, group: override.group || shape.name,
             why: override.why, index: objectAt[0] };
  }
  if (objectAt.length !== 1 || objectAt[0] !== 0 || returnsObject) return null;
  const name = shape.name;
  const noun = (verb) => lowerFirst(name.slice(verb.length));
  const exists = (names) => cls.methods.some((other) => !other.static && other.params.length > 0 &&
    names.includes(methodShape(other.selector).name) && typeKind(other.params[0].type, env.ctx) === 'object');
  if (/^set[A-Z]/.test(name)) return { owns: 'set', base: noun('set'), index: 0 };
  const adds = name.match(/^(add|insert)(?=[A-Z])/);
  if (adds) {
    const group = noun(adds[1]);
    return exists(['remove' + upperFirst(group)]) ? { owns: 'add', group, index: 0 } : null;
  }
  if (/^remove[A-Z]/.test(name)) {
    const group = noun('remove');
    return exists(['add' + upperFirst(group), 'insert' + upperFirst(group)])
      ? { owns: 'remove', group, index: 0 }
      : { owns: 'none', why: 'releases a hold rather than creating one', index: 0 };
  }
  if (QUERY.test(name)) return { owns: 'none', why: "only reads it; doesn't hold it", index: 0 };
  return null;
}

// A property's type may be an alias of an enum; find the enum's real name
export function enumTypeName(type, ctx) {
  if (ctx.enums.has(type)) return type;
  const actual = (ctx.typedefs.get(type) || '').match(/^enum (\w+)$/);
  return actual ? actual[1] : type;
}

// Which names an enum has in the native table. Deprecated values are not in the table; for a value
// with two names only the primary is kept (the table is an unordered dictionary, so with two names
// for one value it is unpredictable which one reads back). If the hand-written type definitions
// already declare this enum, the names must match it: when the mechanical rules disagree, stop with
// an error instead of generating a table inconsistent with the type definitions.
export function enumTable(typeName, enumDecls, hand) {
  const generated = enumValues(enumDecls.get(typeName));
  // Values unavailable on this platform are left out too: referencing them does not even compile
  const usable = generated.values.filter((v) => !v.deprecated && !v.unavailable && v.aliasOf === null);
  const pack = (v) => ({ js: v.js, objc: v.objc, ...(v.introduced ? { introduced: v.introduced } : {}) });
  if (!hand.enums.has(typeName)) return { declared: false, values: usable.map(pack) };
  const values = [];
  for (const js of hand.enums.get(typeName)) {
    const found = generated.values.find((v) => v.js === js);
    if (!found) {
      throw new Error(typeName + ': the type definitions declare ' + js + ', but the mechanical rules find no matching value in the headers. ' +
                      'Either change the rules or add it to the overrides');
    }
    values.push(pack(found));
  }
  return { declared: true, values };
}

// Which names a bitmask has in the native table, and which functions convert it. The table only
// holds values that are a single bit: 0 is the empty array, not a name; combined bits (All = Top |
// Left) are not a name either. Deprecated values and aliases are left out as well. When the
// supplementary table has this type, no table is built and the hand-written functions are used.
export function maskTable(typeName, enumDecls, hand, override, domain) {
  if (override) {
    return { override: true, ts: override.ts, from: override.fromNames, names: override.names + '()',
             namesIn: override.namesIn || null, declared: true, values: [] };
  }
  const fn = { override: false, ts: typeName + '[]', from: domain + typeName + 'FromNames',
               names: 'NamesFor' + domain + typeName + '()', namesIn: 'NamesIn' + domain + typeName };
  const generated = enumValues({ ...enumDecls.get(typeName), options: true });
  const singleBit = (v) => {
    if (v.value === null || v.value === undefined) return false;
    const n = BigInt(v.value);
    return n > 0n && (n & (n - 1n)) === 0n;
  };
  const usable = generated.values.filter((v) => !v.deprecated && !v.unavailable && v.aliasOf === null && singleBit(v));
  const pack = (v) => ({ js: v.js, objc: v.objc, ...(v.introduced ? { introduced: v.introduced } : {}) });
  if (!hand.enums.has(typeName)) return { ...fn, declared: false, values: usable.map(pack) };
  const values = [];
  for (const js of hand.enums.get(typeName)) {
    const found = generated.values.find((v) => v.js === js);
    if (!found) {
      throw new Error(typeName + ': the type definitions declare ' + js + ', but the mechanical rules find no matching value in the headers. ' +
                      'Either change the rules or add it to the overrides');
    }
    values.push(pack(found));
  }
  return { ...fn, declared: true, values };
}

// ---------------------------------------------------------------- native

function renderNative(domain, lower, plans, usedEnums, usedMasks) {
  const scalar = (p) => p.kind !== 'color' && p.kind !== 'object';
  const hasText = plans.some((c) => c.properties.some((p) => p.kind === 'string' && !p.readonly) ||
                                    c.methods.some((m) => m.params.some((p) => p.kind === 'string')));
  const hasColor = plans.some((c) => c.properties.some((p) => !scalar(p) && !p.readonly));
  const out = ['// ' + HEADER, '//',
    '// One domain: ' + plans.map((c) => c.name).join(', ') + '. Written the same way as the handwritten domains.', '',
    '#import "NacreBridge.h"', '', 'namespace nacre_bridge {', ''];

  for (const [typeName, table] of usedEnums) {
    out.push('NACRE_ENUM_MAP(' + domain + typeName + ', ' + typeName + ',');
    table.values.forEach((v, i) => {
      out.push('               @"' + v.js + '": @(' + v.objc + ')' + (i === table.values.length - 1 ? ')' : ','));
    });
    out.push('');
  }
  for (const [typeName, mask] of usedMasks) {
    if (mask.override) continue;
    out.push('NACRE_MASK_MAP(' + domain + typeName + ', ' + typeName + ',');
    mask.values.forEach((v, i) => {
      out.push('               @"' + v.js + '": @(' + v.objc + ')' + (i === mask.values.length - 1 ? ')' : ','));
    });
    out.push('');
  }
  const takesMask = plans.some((c) => c.properties.some((p) => p.kind === 'options' && !p.readonly) ||
                                      c.methods.some((m) => m.params.some((p) => p.kind === 'options')));
  if (takesMask) {
    // Two kinds of bitmask mistakes: an unknown name (lists the valid values); not an array at all
    // (this message)
    out.push('static std::string ' + domain + 'NotArray(NSString* what, NSString* names) {',
      '  return [NSString stringWithFormat:@"%@ needs an array of names; expected any of: %@", what, names].UTF8String;',
      '}', '');
  }
  if (hasText) {
    out.push('static bool ' + domain + 'Text(id value, NSString* what, bool nullable, NSString** out,',
      '                    std::string* error) {',
      '  if ([value isKindOfClass:NSString.class]) { *out = value; return true; }',
      '  if (nullable && (value == nil || value == NSNull.null)) { *out = nil; return true; }',
      '  *error = [NSString stringWithFormat:@"%@ must be a string%@", what,',
      '                                      nullable ? @" or null" : @""].UTF8String;',
      '  return false;', '}', '');
  }
  if (hasColor) {
    out.push('static bool ' + domain + 'Object(id value, Class cls, const char* className, bool nullable,',
      '                    const std::string& name, std::string* error) {',
      '  if ([value isKindOfClass:cls] || (nullable && value == nil)) return true;',
      '  ObjectTypeError(name, className, nullable, error);',
      '  return false;', '}', '');
  }

  const section = (signature, members, tail) => {
    out.push(signature);
    for (const c of plans) {
      const lines = c.properties.flatMap((p) => members(p));
      if (lines.length === 0) continue;
      out.push('  if ([object isKindOfClass:' + c.name + '.class]) {', '    ' + c.name + '* o = (' + c.name + '*)object;',
               ...lines.map((l) => '    ' + l), '  }');
    }
    out.push('  ' + tail, '}', '');
  };

  section('static id Read' + domain + 'Property(id object, NSString* key) {', (p) => {
    if (!scalar(p)) return [];
    const is = 'if ([key isEqualToString:@"' + p.js + '"]) return ';
    if (p.kind === 'boolean') return [is + '@(o.' + p.getter + ');'];
    if (p.kind === 'number') return [is + (p.single ? '@((double)o.' + p.getter + ');' : '@(o.' + p.getter + ');')];
    if (p.kind === 'string') return [is + 'o.' + p.getter + ' ?: ' + (p.nullable ? 'NSNull.null' : '@""') + ';'];
    if (p.kind === 'options') return [is + p.mask.namesIn + '(o.' + p.getter + ');'];
    if (p.kind === 'struct') return [is + p.struct.toJSON + '(o.' + p.getter + ');'];
    return [is + 'NameFor' + domain + p.enumType + '(o.' + p.getter + ') ?: NSNull.null;'];
  }, 'return nil;');

  section('static BOOL Write' + domain + 'Property(id object, NSString* key, id value, std::string* error) {', (p) => {
    if (!scalar(p) || p.readonly) return [];
    const is = 'if ([key isEqualToString:@"' + p.js + '"]) {';
    if (p.kind === 'boolean') return [is + ' o.' + p.objc + ' = NACRE_BOOL(value, key); return YES; }'];
    if (p.kind === 'number') {
      const take = p.integer ? 'NACRE_INT(value, key)' : (p.single ? '(float)' : '') + 'NACRE_NUM(value, key)';
      return [is + ' o.' + p.objc + ' = ' + take + '; return YES; }'];
    }
    if (p.kind === 'string') {
      return [is, '  NSString* text = nil;',
              '  if (' + domain + 'Text(value, key, ' + p.nullable + ', &text, error)) o.' + p.objc + ' = text;',
              '  return YES;', '}'];
    }
    if (p.kind === 'struct') return [is + ' o.' + p.objc + ' = ' + p.struct.fromJSON + '(value); return YES; }'];
    if (p.kind === 'options') {
      return [is, '  ' + enumTypeOfMask(p) + ' v;', '  id bad = nil;',
              '  if (!' + p.mask.from + '(value, &v, &bad)) {',
              '    *error = bad != nil ? EnumError(key, bad, ' + p.mask.names + ')',
              '                        : ' + domain + 'NotArray(key, ' + p.mask.names + ');',
              '    return YES;', '  }', '  o.' + p.objc + ' = v;', '  return YES;', '}'];
    }
    return [is, '  ' + p.enumType + ' v;', '  if (!' + domain + p.enumType + 'FromName(value, &v)) {',
            '    *error = EnumError(key, value, NamesFor' + domain + p.enumType + '());', '    return YES;', '  }',
            '  o.' + p.objc + ' = v;', '  return YES;', '}'];
  }, 'return NO;');

  section('static nacre::NativeObjectRef Read' + domain + 'ObjectProperty(id object, const std::string& name) {', (p) => {
    if (scalar(p)) return [];
    return ['if (name == "' + p.js + '") return {NacreKeep(o.' + p.getter + '), "' + (p.objectClass || 'UIColor') + '"};'];
  }, 'return {};');

  section('static bool Write' + domain + 'ObjectProperty(id object, const std::string& name, id value,\n' +
          '                                        std::string* error) {', (p) => {
    if (scalar(p) || p.readonly) return [];
    const cls = p.objectClass || 'UIColor';
    return ['if (name == "' + p.js + '") {',
            '  if (' + domain + 'Object(value, ' + cls + '.class, "' + cls + '", ' + p.nullable + ', name, error)) o.' + p.objc + ' = value;',
            '  return true;', '}'];
  }, 'return false;');

  const takesObject = plans.some((c) => c.methods.some((m) => m.params.some((p) => p.kind === 'object')));
  if (takesObject) {
    out.push('static bool ' + domain + 'IsObject(id given, id scalar, NSString* what, Class cls, const char* className,',
      '                        bool nullable, std::string* error) {',
      '  // For an object argument the scalar channel holds null. Anything else there means JS passed',
      '  // something that is not a native object',
      '  BOOL isNull = given == nil && (scalar == nil || scalar == NSNull.null);',
      '  if ((isNull && nullable) || [given isKindOfClass:cls]) return true;',
      '  ObjectTypeError(what.UTF8String, className, nullable, error);',
      '  return false;', '}', '');
  }
  // Methods that take an object without recording ownership are marked here with the reason:
  // check-api.sh's ownership check recognizes this line
  const exempt = plans.flatMap((c) => c.methods.filter((m) => m.ownership && m.ownership.owns === 'none')
    .map((m) => '// nacre:ownership-exempt ' + m.selector + ' —— ' + m.ownership.why));
  if (exempt.length > 0) out.push(...exempt, '');

  // Argument extraction: shared by both method channels
  const takeArgs = (m) => {
    const lines = [];
    m.params.forEach((p, i) => {
      const what = '@"' + (p.key || m.name) + '"';
      const from = 'args.value(' + i + ')';
      if (p.kind === 'boolean') lines.push('BOOL a' + i + ' = NACRE_BOOL(' + from + ', ' + what + ');');
      else if (p.kind === 'number') {
        const take = p.integer ? '(' + p.type + ')NACRE_INT(' + from + ', ' + what + ')'
          : (p.single ? '(float)' : '') + 'NACRE_NUM(' + from + ', ' + what + ')';
        lines.push(p.type + ' a' + i + ' = ' + take + ';');
      } else if (p.kind === 'string') {
        lines.push('NSString* a' + i + ' = nil;',
                   'if (!' + domain + 'Text(' + from + ', ' + what + ', ' + p.nullable + ', &a' + i + ', error)) return true;');
      } else if (p.kind === 'struct') {
        lines.push(p.struct.name + ' a' + i + ' = ' + p.struct.fromJSON + '(' + from + ');');
      } else if (p.kind === 'object') {
        lines.push('id g' + i + ' = args.object(' + i + ');',
                   'if (!' + domain + 'IsObject(g' + i + ', ' + from + ', ' + what + ', ' + p.objectClass + '.class, "' +
                     p.objectClass + '", ' + p.nullable + ', error)) return true;',
                   p.objectClass + '* a' + i + ' = g' + i + ';');
      } else if (p.kind === 'options') {
        lines.push(enumTypeOfMask(p) + ' a' + i + ';', 'id bad' + i + ' = nil;',
                   'if (!' + p.mask.from + '(' + from + ', &a' + i + ', &bad' + i + ')) {',
                   '  *error = bad' + i + ' != nil ? EnumError(' + what + ', bad' + i + ', ' + p.mask.names + ')',
                   '                       : ' + domain + 'NotArray(' + what + ', ' + p.mask.names + ');',
                   '  return true;', '}');
      } else {
        lines.push(p.enumType + ' a' + i + ';',
                   'if (!' + domain + p.enumType + 'FromName(' + from + ', &a' + i + ')) {',
                   '  *error = EnumError(' + what + ', ' + from + ', NamesFor' + domain + p.enumType + '());',
                   '  return true;', '}');
      }
    });
    return lines;
  };
  const sendOf = (m) => {
    const segments = m.selector.includes(':') ? m.selector.split(':').slice(0, -1) : [];
    return '[o ' + (segments.length === 0 ? m.selector : segments.map((seg, i) => seg + ':a' + i).join(' ')) + ']';
  };
  const channel = (signature, wanted, result) => {
    if (!plans.some((c) => c.methods.some(wanted))) return false;
    out.push(...signature);
    for (const c of plans) {
      const methods = c.methods.filter(wanted);
      if (methods.length === 0) continue;
      out.push('  if ([object isKindOfClass:' + c.name + '.class]) {', '    ' + c.name + '* o = (' + c.name + '*)object;');
      for (const m of methods) {
        out.push('    if ([sel isEqualToString:@"' + m.selector + '"]) {', ...takeArgs(m).map((l) => '      ' + l),
                 ...result(m, sendOf(m)).map((l) => '      ' + l), '      return true;', '    }');
      }
      out.push('  }');
    }
    out.push('  return false;', '}', '');
    return true;
  };
  const returnsObject = (m) => m.returns !== null && m.returns.kind === 'object';
  const hasMethods = channel(
    ['static bool Call' + domain + 'Method(id object, NSString* sel, const NacreArgs& args,',
     '                             std::string* out, std::string* error) {'],
    (m) => !returnsObject(m),
    (m, send) => {
      const r = m.returns;
      if (r === null) return [send + ';', '*out = "null";'];
      if (r.kind === 'boolean') return ['*out = EncodeJSON(@(' + send + '));'];
      if (r.kind === 'number') return ['*out = EncodeJSON(@(' + (r.single ? '(double)' : '') + send + '));'];
      if (r.kind === 'string') return ['*out = EncodeJSON(' + send + ');'];
      if (r.kind === 'options') return ['*out = EncodeJSON(' + r.mask.namesIn + '(' + send + '));'];
      if (r.kind === 'struct') return ['*out = EncodeJSON(' + r.struct.toJSON + '(' + send + '));'];
      return ['*out = EncodeJSON(NameFor' + domain + r.enumType + '(' + send + '));'];
    });
  const hasObjectMethods = channel(
    ['static bool Call' + domain + 'ObjectMethod(id object, NSString* sel, const NacreArgs& args,',
     '                                   nacre::NativeObjectRef* out, std::string* error) {'],
    returnsObject,
    (m, send) => ['*out = {NacreKeep(' + send + '), "' + m.returns.objectClass + '"};']);

  const created = plans.filter((c) => !c.extend);
  if (created.length > 0) {
    out.push('static bool ' + domain + 'Construct(const std::string& className, const NacreArgs& args,',
             '                             nacre::NativeObjectRef* out, std::string* error) {');
    for (const c of created) {
      out.push('  if (className == "' + c.name + '") {',
               '    *out = {NacreKeep([[' + c.name + ' alloc] init]), className};', '    return true;', '  }');
    }
    out.push('  return false;', '}', '');
  }
  out.push('}  // namespace nacre_bridge', '',
    '@interface Nacre' + domain + 'Domain : NSObject', '@end', '@implementation Nacre' + domain + 'Domain',
    '+ (void)load {', '  nacre_bridge::NacreDomain d;', '  d.name = "' + lower + '";',
    '  d.classes = {' + plans.map((c) => c.name + '.class').join(', ') + '};',
    '  d.read = nacre_bridge::Read' + domain + 'Property;',
    '  d.write = nacre_bridge::Write' + domain + 'Property;',
    '  d.readObject = nacre_bridge::Read' + domain + 'ObjectProperty;',
    '  d.writeObject = nacre_bridge::Write' + domain + 'ObjectProperty;',
    ...(hasMethods ? ['  d.call = nacre_bridge::Call' + domain + 'Method;'] : []),
    ...(hasObjectMethods ? ['  d.callObject = nacre_bridge::Call' + domain + 'ObjectMethod;'] : []),
    ...(created.length > 0 ? ['  d.construct = nacre_bridge::' + domain + 'Construct;'] : []),
    '  nacre_bridge::NacreRegisterDomain(d);', '}', '@end', '');
  return out.join('\n');
}

// The ObjC type name of a bitmask: whatever the header says (may be an alias; just copy it)
function enumTypeOfMask(value) {
  return value.type;
}

// ---------------------------------------------------------------- built-in script

// Statements in a property's getter and setter. multi means multi-line (the two for colors are
// long)
function accessorOf(p) {
  const need = "requireNative(this, '" + p.js + "');";
  const one = (get, set) => ({ multi: false, get: [need, get], set: set === null || p.readonly ? null : [need, set] });
  if (p.kind === 'color') {
    return { multi: true, get: [need, "return colorString(nativeGetOwned(this, '" + p.js + "'));"],
             set: p.readonly ? null : [need, "const color = colorArg(value, '" + p.js + "');",
                                       'if (color === undefined) return;', "nativeSetOwned(this, '" + p.js + "', color);"] };
  }
  if (p.kind === 'struct') {
    return one('return ' + p.struct.wrap + "(nativeGet(this, '" + p.js + "'));",
               "nativeSet(this, '" + p.js + "', structArg(value, " + p.struct.fields + ", '" + p.js + "'));");
  }
  if (p.kind === 'object') {
    const [read, write] = p.owned ? ['nativeGetOwned', 'nativeSetOwned'] : ['nativeGetObject', 'nativeSetObject'];
    return one('return ' + read + "(this, '" + p.js + "');", write + "(this, '" + p.js + "', value);");
  }
  const convert = p.kind === 'boolean' ? 'toBoolean(value)'
    : p.kind === 'number' ? (p.integer ? 'toInteger' : 'toNumber') + "(value, '" + p.js + "')"
      : p.kind === 'string' ? (p.nullable ? 'toTextOrNull(value)' : 'toText(value)')
        : 'value';
  return one("return nativeGet(this, '" + p.js + "');", "nativeSet(this, '" + p.js + "', " + convert + ');');
}

// A method's parameter list and the statements in its body
function methodOf(m) {
  const convert = (p, from, what) => (p.kind === 'boolean' ? 'toBoolean(' + from + ')'
    : p.kind === 'number' ? (p.integer ? 'toInteger' : 'toNumber') + '(' + from + ", '" + what + "')"
      : p.kind === 'string' ? (p.nullable ? 'toTextOrNull(' : 'toText(') + from + ')'
        : p.kind === 'struct' ? 'structArg(' + from + ', ' + p.struct.fields + ", '" + what + "')" : from);
  const first = m.params[0];
  const rest = m.params.slice(1);
  const refs = m.params.map((p, i) => (i === 0 ? p.name : 'o.' + p.key));
  const args = m.params.map((p, i) => (i === 0 ? convert(p, p.name, m.name) : convert(p, 'o.' + p.key, p.key)));
  // Slot of an ownership edge: the name followed by the remaining arguments (a per-state graph,
  // each state is its own edge)
  const keyOf = (base, parts) => "'" + base + (parts.length > 0 ? ":' + " + parts.map((r) => 'keyPart(' + r + ')').join(" + ':' + ") : "'");
  const lines = [];
  if (rest.length > 0) lines.push('const o = options == null ? {} : options;');
  for (const p of rest) {
    if (!p.optional) lines.push("if (!has(o, '" + p.key + "')) throw new TypeError('" + m.name + ' needs { ' + p.key + " }');");
  }
  const call = (m.returns && m.returns.kind === 'object' ? 'nativeCallObject' : 'nativeCall') +
    "(this, '" + m.selector + "', [" + args.join(', ') + '])';
  // A struct reads back as a plain object; wrap it in its class before handing it out
  const invoke = m.returns && m.returns.kind === 'struct' ? m.returns.struct.wrap + '(' + call + ')' : call;
  const own = m.ownership;
  if (m.ownedAs !== null) {
    lines.push('return own(this, ' + keyOf(m.ownedAs, refs) + ', ' + invoke + ');');
  } else if (own && own.owns !== 'none') {
    const value = refs[own.index];
    lines.push(invoke + ';');
    if (own.owns === 'set') lines.push('own(this, ' + keyOf(own.base, refs.filter((r, i) => i !== own.index)) + ', ' + value + ');');
    else if (own.owns === 'clear') lines.push("own(this, '" + own.group + "', null);");
    else lines.push((own.owns === 'add' ? 'ownOne' : 'disown') + "(this, '" + own.group + "', " + value + ');');
  } else {
    lines.push((m.returns ? 'return ' : '') + invoke + ';');
  }
  return { name: m.name, params: [first ? first.name : null, rest.length > 0 ? 'options' : null].filter(Boolean).join(', '), lines };
}

function renderScript(framework, plans) {
  // head is an indented start like "    get x()"; tail is what follows the closing brace (a comma
  // inside an object literal)
  const block = (head, statements, multi, tail) => {
    const indent = head.match(/^ */)[0];
    return multi ? [head + ' {', ...statements.map((st) => indent + '  ' + st), indent + '}' + tail]
      : [head + ' { ' + statements.join(' ') + ' }' + tail];
  };
  const body = [];
  for (const c of plans) {
    const accessors = c.properties.map((p) => ({ name: p.js, ...accessorOf(p) }));
    const methods = c.methods.map(methodOf);
    if (c.extend) {
      // A class already written by hand: don't redefine it, attach to the prototype. One
      // Object.defineProperty statement per property, with the property name as a literal: that is
      // exactly the form check-api.sh uses to match "attached" against "declared in the types"
      body.push('  // ---- ' + c.name + ': a handwritten class; only the members it lacks are added here ----');
      for (const a of accessors) {
        body.push('  Object.defineProperty(' + c.name + ".prototype, '" + a.name + "', {",
                  '    configurable: true,', '    enumerable: false,',
                  ...block('    get()', a.get, a.multi, ','),
                  ...(a.set ? block('    set(value)', a.set, a.multi, ',') : []), '  });');
      }
      for (const m of methods) {
        body.push('  define(' + c.name + ".prototype, '" + m.name + "', function " + m.name + '(' + m.params + ') {',
                  ...m.lines.map((l) => '    ' + l), '  });');
      }
      body.push('');
      continue;
    }
    body.push("  defineNativeClass('" + c.name + "', class " + c.name + ' extends ' + c.super + ' {',
              '    constructor() {', '      super();',
              "      constructNative(this, new.target, '" + c.name + "', []);", '    }', '');
    for (const a of accessors) {
      body.push(...block('    get ' + a.name + '()', a.get, a.multi, ''),
                ...(a.set ? block('    set ' + a.name + '(value)', a.set, a.multi, '') : []));
    }
    for (const m of methods) {
      body.push('', '    ' + m.name + '(' + m.params + ') {', ...m.lines.map((l) => '      ' + l), '    }');
    }
    body.push('  });', '');
  }
  const text = body.join('\n');
  const helpers = ['colorArg', 'colorString', 'constructNative', 'defineNativeClass', 'disown', 'has', 'nativeCall',
                   'nativeCallObject', 'nativeGet', 'nativeGetObject', 'nativeGetOwned', 'nativeSet', 'nativeSetObject',
                   'nativeSetOwned', 'own', 'ownOne', 'requireNative', 'structArg', 'toBoolean', 'toInteger',
                   'toNumber', 'toText', 'toTextOrNull',
                   ...Object.values(STRUCTS).flatMap((st) => [st.fields, st.wrap])]
    .filter((h) => new RegExp('\\b' + h + '\\b').test(text)).sort();
  const local = [];
  // One part of an ownership edge's slot. Arrays are sorted first: ['a', 'b'] and ['b', 'a'] are
  // the same state
  if (/\bkeyPart\(/.test(text)) local.push("  const keyPart = (v) => (Array.isArray(v) ? v.slice().sort().join('|') : String(v));");
  // Attach methods to an existing class. Same as methods in a class body: non-enumerable,
  // overridable
  if (/\bdefine\(/.test(text)) {
    local.push('  const define = (proto, name, value) => Object.defineProperty(proto, name, { configurable: true, enumerable: false, writable: true, value });');
  }
  if (local.length > 0) local.push('');
  return ['// ' + HEADER, '//',
    '// ' + plans.map((c) => c.name + (c.extend ? ' (adding members)' : '')).join(', ') + '.',
    '// One part of the built-in script: the whole file is a function expression. The runtime runs the parts',
    '// in file-name order and calls each one once with the shared ctx.',
    '(function (ctx) {', "  'use strict';", '',
    '  const {', ...helpers.map((h) => '    ' + h + ','), '  } = ctx;', '', ...local, text.trimEnd(), '})', ''].join('\n');
}

// ---------------------------------------------------------------- type definitions

function renderTypes(framework, plans, usedEnums, usedMasks) {
  const out = ['// ' + HEADER, '//',
    "// Member names are derived from the headers by the established naming rules; for members without a",
    "// comment, see Apple's documentation.", ''];
  for (const [typeName, table] of usedEnums) {
    if (table.declared) continue;
    out.push('type ' + typeName + ' = ' + table.values.map((v) => "'" + v.js + "'").join(' | ') + ';', '');
  }
  for (const [typeName, mask] of usedMasks) {
    if (mask.declared) continue;
    out.push('type ' + typeName + ' = ' + mask.values.map((v) => "'" + v.js + "'").join(' | ') + ';', '');
  }
  for (const c of plans) {
    // A class already written by hand: declaration merging adds the new members to the hand-written
    // class
    if (c.extend) out.push('interface ' + c.name + ' {');
    else out.push('declare class ' + c.name + ' extends ' + c.super + ' {', '  constructor();', '');
    for (const p of c.properties) {
      if (p.kind === 'color') {
        const orNull = p.nullable ? ' | null' : '';
        if (p.readonly) out.push('  readonly ' + p.js + ': string' + orNull + ';');
        else out.push('  get ' + p.js + '(): string' + orNull + ';', '  set ' + p.js + '(value: ColorValue' + orNull + ');');
        continue;
      }
      if (p.kind === 'object') {
        out.push('  ' + (p.readonly ? 'readonly ' : '') + p.js + ': ' + p.objectClass + (p.nullable ? ' | null' : '') + ';');
        continue;
      }
      if (p.kind === 'struct') {
        // Reads give the class itself, writes accept Like (an instance or a plain object with the
        // same fields), same as the hand-written view.frame
        if (p.readonly) out.push('  readonly ' + p.js + ': ' + p.struct.name + ';');
        else out.push('  get ' + p.js + '(): ' + p.struct.name + ';', '  set ' + p.js + '(value: ' + p.struct.like + ');');
        continue;
      }
      const type = p.kind === 'boolean' ? 'boolean' : p.kind === 'number' ? 'number'
        : p.kind === 'string' ? 'string' + (p.nullable ? ' | null' : '') : p.kind === 'options' ? p.mask.ts : p.enumType;
      out.push('  ' + (p.readonly ? 'readonly ' : '') + p.js + ': ' + type + ';');
    }
    const tsType = (v, returned = false) => (v.kind === 'boolean' ? 'boolean' : v.kind === 'number' ? 'number'
      : v.kind === 'string' ? 'string' + (v.nullable ? ' | null' : '') : v.kind === 'options' ? v.mask.ts
        : v.kind === 'struct' ? (returned ? v.struct.name : v.struct.like)
          : v.kind === 'object' ? v.objectClass + (v.nullable ? ' | null' : '') : v.enumType);
    if (c.methods.length > 0 && c.properties.length > 0) out.push('');
    for (const m of c.methods) {
      const params = [];
      if (m.params.length > 0) params.push(m.params[0].name + ': ' + tsType(m.params[0]));
      const rest = m.params.slice(1);
      if (rest.length > 0) {
        params.push('options' + (rest.every((p) => p.optional) ? '?' : '') + ': { ' +
                    rest.map((p) => p.key + (p.optional ? '?' : '') + ': ' + tsType(p)).join('; ') + ' }');
      }
      out.push('  ' + m.name + '(' + params.join(', ') + '): ' + (m.returns ? tsType(m.returns, true) : 'void') + ';');
    }
    out.push('}', '');
  }
  return out.join('\n');
}

// ---------------------------------------------------------------- acceptance assertions

// How a value is written in the type definitions. returned is the read side (structs read as the
// class itself, writes accept Like)
function typeText(v, returned) {
  if (v.kind === 'boolean') return 'boolean';
  if (v.kind === 'number') return 'number';
  if (v.kind === 'string') return 'string' + (v.nullable ? ' | null' : '');
  if (v.kind === 'color') return (returned ? 'string' : 'ColorValue') + (v.nullable ? ' | null' : '');
  if (v.kind === 'options') return v.mask.ts;
  if (v.kind === 'struct') return returned ? v.struct.name : v.struct.like;
  if (v.kind === 'object') return v.objectClass + (v.nullable ? ' | null' : '');
  return v.enumType;
}

// One read/write round trip per generated property: what is read has the right type; writable ones
// are written back with the original value, and the value read stays the same. It proves that the
// channel is connected and the types on both sides match. Default values, the on-screen effect
// after setting, and methods it cannot prove: those need measuring and human eyes, and cannot be
// written as mechanical assertions.
function renderAcceptance(framework, plans, usedEnums) {
  const out = ['// ' + HEADER, '//',
    '// Read-write round trips for the properties bindgen generated. Two checks per property: the value read',
    '// has the right type; a writable one reads the same after writing back the value just read. This proves',
    '// the channel is connected and the types agree; it does not prove default values or the effect on screen.', '',
    '// If a group throws partway, only that group is lost; the groups after it still run',
    '/**', ' * @param {string} name', ' * @param {() => void} fn', ' */',
    'function group(name, fn) {', '  try {', '    fn();', '  } catch (err) {',
    '    const message = err instanceof Error ? err.message : String(err);',
    "    console.log('  ✗ ' + name + ' 这一组中断了 = ' + message + '（期望跑完）');", '  }', '}', '',
    '/** @param {import("../main.js").StepContext} ctx */',
    'export function step' + framework + '(ctx) {', '  const { assert } = ctx;',
    "  console.log('--- 属性的读写往返 ---');"];
  for (const c of plans) {
    if (c.properties.length === 0) continue;
    out.push('', "  group('" + c.name + "', () => {", '    const o = new ' + c.name + '();');
    for (const p of c.properties) {
      const at = c.name + '.' + p.js;
      const read = 'o.' + p.js;
      // How to compare after writing the original value back: structs and arrays are not the same
      // object, compare contents
      let same = [read, 'before'];
      if (p.kind === 'boolean') out.push("    assert('" + at + " 读出来是布尔', typeof " + read + ", 'boolean');");
      else if (p.kind === 'number') out.push("    assert('" + at + " 读出来是数', typeof " + read + ", 'number');");
      else if (p.kind === 'string' || p.kind === 'color') {
        const what = p.kind === 'color' ? '颜色的字符串' : '字符串';
        out.push(p.nullable
          ? "    assert('" + at + ' 读出来是' + what + "或 null', " + read + ' === null || typeof ' + read + " === 'string', true);"
          : "    assert('" + at + ' 读出来是' + what + "', typeof " + read + ", 'string');");
      } else if (p.kind === 'enum') {
        const names = usedEnums.get(p.enumType).values.map((v) => v.js);
        out.push("    assert('" + at + ' 读出来是 ' + names.join(' / ') + " 里的一个', " +
                 JSON.stringify(names).replace(/"/g, "'") + '.includes(' + read + '), true);');
      } else if (p.kind === 'options') {
        out.push("    assert('" + at + " 读出来是名字的数组', Array.isArray(" + read + '), true);');
        same = [read + ".join(',')", "before.join(',')"];
      } else if (p.kind === 'struct') {
        out.push("    assert('" + at + ' 读出来是 ' + p.struct.name + "', " + read + ' instanceof ' + p.struct.name + ', true);');
        const fields = (from) => '[' + p.struct.names.map((n) => from + '.' + n).join(', ') + "].join(',')";
        same = [fields(read), fields('before')];
      } else if (p.kind === 'object') {
        out.push(p.nullable
          ? "    assert('" + at + ' 读出来是 ' + p.objectClass + " 或 null', " + read + ' === null || ' + read + ' instanceof ' + p.objectClass + ', true);'
          : "    assert('" + at + ' 读出来是 ' + p.objectClass + "', " + read + ' instanceof ' + p.objectClass + ', true);');
        same = null;   // native may return a copy after the write, so do not compare identity
      }
      if (p.readonly) continue;
      out.push('    {', '      const before = ' + read + ';');
      // A non-nullable property reading null is native's own business, but it cannot be written
      // back
      const guard = (p.kind === 'object' || p.kind === 'color' || p.kind === 'string') && !p.nullable ? 'if (before !== null) ' : '';
      out.push('      ' + guard + read + ' = before;');
      if (same) out.push("      assert('" + at + " 写回原值，读到的不变', " + same[0] + ', ' + same[1] + ');');
      else out.push("      assert('" + at + " 写回原值不抛', true, true);");
      out.push('    }');
    }
    out.push('  });');
  }
  out.push('}', '');
  return out.join('\n');
}

// ---------------------------------------------------------------- member list docs

// The first draft of the docs is only a list: names, types, matching selectors. Examples and
// effects have to be checked by a person in the simulator before being written, so the page says up
// front that it has not been written to the documentation conventions yet
function renderDocs(framework, plans) {
  const cell = (text) => '`' + text.replace(/\|/g, '\\|') + '`';
  const out = ['<!-- ' + DOCS_HEADER + ' -->', '',
    '# 成员清单：' + plans.map((c) => c.name).join('、'), '', '← [API 文档](README.md)', '',
    '这一页现在只是一张清单：名字、类型、对应的 selector。成员的名字是按[原生类](native-classes.md)里那几条写法从 iOS 的头文件' +
    '套出来的，所以能照着对回 Apple 的文档，用法也照 Apple 的文档。', '',
    '> **注意**：这一页还没有按文档写法写：没有例子，没有效果，默认值没有量过。验过的只有每个属性' +
    '读得出来、类型对、写回读到的值不出错；方法没有在模拟器上调过。要用哪个成员，先在模拟器上试。', ''];
  for (const c of plans) {
    out.push('## ' + c.name, '');
    out.push(c.extend ? '这里列的是后补的成员。它原有的成员看它自己的那一页。' : '下面是这个类现在的全部成员。', '');
    if (c.properties.length > 0) {
      out.push('| 属性 | 类型 | |', '| --- | --- | --- |');
      for (const p of c.properties) out.push('| `' + p.js + '` | ' + cell(typeText(p, true)) + ' | ' + (p.readonly ? '只读' : '可读可写') + ' |');
      out.push('');
    }
    if (c.methods.length > 0) {
      out.push('| 方法 | 返回 | 对应的 selector |', '| --- | --- | --- |');
      for (const m of c.methods) {
        const rest = m.params.slice(1);
        const params = [m.params[0] ? m.params[0].name : null,
                        rest.length > 0 ? '{ ' + rest.map((p) => p.key + (p.optional ? '?' : '')).join(', ') + ' }' : null]
          .filter(Boolean).join(', ');
        out.push('| `' + m.name + '(' + params + ')` | ' + (m.returns ? '返回 ' + cell(typeText(m.returns, true)) : '没有返回值') +
                 ' | `' + m.selector + '` |');
      }
      out.push('');
    }
  }
  return out.join('\n');
}
