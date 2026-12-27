// Mechanical rules: what a Java declaration becomes in JS under the general rules for binding
// classes. Only what needs no human judgment goes here:
//
// - A getter and setter merge into one property, named like Kotlin (getText / setText -> text,
//   isEnabled / setEnabled -> isEnabled); setter-only is also a property (say one thing only once),
//   getter-only is read-only
// - Integers with @IntDef are string enums: drop the prefix common to the group of constants and
//   write in lower camel case; those marked as bitmasks are string arrays
// - Java enums are string enums too, by the same rule
// - @ColorInt is a color string; @FloatRange / @IntRange are value ranges checked on the spot in JS
// - Members added after the minimum version are marked with the version, and on older systems JS is
//   told truthfully that they are absent
//
// Methods that override a superclass method (or implement an interface method) belong to the
// superclass, not to this class; on... and dispatch... are override points the system calls, and
// are left out.
//
// What needs human judgment is not decided here but recorded in todo: overloads (merged into
// options), listeners (become events, which a person must name), getters and setters whose Java
// types differ. Units, which of the four kinds a member belongs to, and merging several members
// into one cannot be determined by rules, so TODOs are left in the code when the draft is written.
// Deprecated members are left out and recorded in skipped.
import { globalName } from '../java-names.mjs';

export { globalName };

/**
 * Lowercases the first letter; when it starts with an abbreviation the whole run is lowercased (URL
 * -> url, URLString -> urlString)
 */
export function lowerFirst(s) {
  const m = s.match(/^[A-Z]+/);
  if (!m) return s;
  const run = m[0];
  if (run.length === 1) return s[0].toLowerCase() + s.slice(1);
  // An abbreviation directly followed by a lowercase letter: its last letter is the start of the
  // next word
  if (/[a-z]/.test(s.charAt(run.length))) return run.slice(0, -1).toLowerCase() + s.slice(run.length - 1);
  return run.toLowerCase() + s.slice(run.length);
}

const camel = (parts) => parts.map((p, i) => (i === 0 ? p.toLowerCase()
  : p.charAt(0).toUpperCase() + p.slice(1).toLowerCase())).join('');

/**
 * A group of constants -> JS names. LinearLayout.VERTICAL -> vertical,
 * OVER_SCROLL_IF_CONTENT_SCROLLS -> ifContentScrolls
 */
export function enumValueNames(constants) {
  const tokens = constants.map((c) => c.slice(c.lastIndexOf('.') + 1).split('_').filter((t) => t !== ''));
  let common = 0;
  if (tokens.length > 1) {
    const shortest = Math.min(...tokens.map((t) => t.length));
    while (common < shortest && tokens.every((t) => t[common] === tokens[0][common])) common++;
    // Something must remain after removing it, and it must not start with a digit
    while (common > 0 && tokens.some((t) => t.length === common || /^\d/.test(t[common]))) common--;
  }
  return tokens.map((t) => camel(t.slice(common)));
}

const indexes = new WeakMap();
function classIndex(api) {
  let index = indexes.get(api);
  if (!index) {
    index = new Map(api.classes.map((c) => [c.name, c]));
    indexes.set(api, index);
  }
  return index;
}

export function findClass(api, fqn) {
  return classIndex(api).get(fqn) || null;
}

/** Whether android.view.View is in the superclass chain */
export function isViewClass(api, fqn) {
  const index = classIndex(api);
  for (let name = fqn; name; name = index.get(name) ? index.get(name).super : null) {
    if (name === 'android.view.View') return true;
  }
  return false;
}

const INTEGER = new Set(['int', 'long', 'short', 'byte']);

/** What type a parameter or return value is in JS */
export function typeOf(api, slot) {
  const t = slot.type;
  if (t === 'void') return { kind: 'void' };
  if (t === 'boolean') return { kind: 'boolean' };
  if (INTEGER.has(t)) {
    if (slot.intDef && Array.isArray(slot.intDef.values) && slot.intDef.values.length > 0) {
      const values = enumValueNames(slot.intDef.values);
      return { kind: slot.intDef.flag ? 'flags' : 'enum', values, constants: slot.intDef.values };
    }
    if (slot.colorInt) return { kind: 'color' };
    const integer = { kind: 'integer' };
    if (t === 'long') integer.long = true;
    if (slot.range) integer.range = slot.range;
    return integer;
  }
  if (t === 'float' || t === 'double') return slot.range ? { kind: 'number', range: slot.range } : { kind: 'number' };
  if (t === 'java.lang.String' || t === 'java.lang.CharSequence') return { kind: 'string', nullable: slot.nullable === true };
  const target = classIndex(api).get(t);
  if (target && target.kind === 'enum') {
    const type = { kind: 'javaEnum', values: enumValueNames(target.enumConstants), constants: target.enumConstants, javaType: t };
    if (slot.nullable === true) type.nullable = true;
    return type;
  }
  if (target) return { kind: 'object', javaType: t, nullable: slot.nullable === true };
  return { kind: 'unknown', javaType: t };
}

// Integers and decimals without annotations mean "nothing more is known": if either the getter or
// the setter is annotated, the annotated side is used
const plain = (type) => (type.kind === 'integer' || type.kind === 'number') && type.range === undefined;

export const signature = (m) => m.name + '(' + m.params.map((p) => p.type).join(', ') + ')';

const LISTENER = /^(set|add|remove|clear)\w*(Listener|Callback)s?$/;
// Called by the system (override points): JS does not implement Java classes, so it should not call
// these
const CALLBACK = /^(on|dispatch)[A-Z]/;

// Methods already on the superclass chain and implemented interfaces: name plus parameter types
function inheritedSignatures(api, cls) {
  const seen = new Set();
  const out = new Set();
  const visit = (name) => {
    if (!name || seen.has(name)) return;
    seen.add(name);
    const c = findClass(api, name);
    if (!c) return;
    for (const m of c.methods) out.add(m.name + '(' + m.params.map((p) => p.type).join(',') + ')');
    visit(c.super);
    for (const i of c.interfaces) visit(i);
  };
  visit(cls.super);
  for (const i of cls.interfaces) visit(i);
  return out;
}

/**
 * The members a class declares itself (not including the superclass's), sorted by the mechanical
 * rules.
 * @returns {{ cls, properties, methods, constructors, todo, skipped }}
 */
export function membersOf(api, fqn, { minSdk }) {
  const cls = findClass(api, fqn);
  if (!cls) throw new Error(fqn + ': not in the extracted API');
  const todo = [];
  const skipped = [];
  const newer = (since) => (since > minSdk ? since : null);

  const inherited = inheritedSignatures(api, cls);
  const live = [];
  for (const m of cls.methods) {
    if (m.deprecated !== null) skipped.push({ member: m.name, reason: 'deprecated', java: signature(m) });
    else if (inherited.has(m.name + '(' + m.params.map((p) => p.type).join(',') + ')')) {
      skipped.push({ member: m.name, reason: 'inherited', java: signature(m) });
    } else if (CALLBACK.test(m.name)) skipped.push({ member: m.name, reason: 'callback', java: signature(m) });
    else if (LISTENER.test(m.name)) todo.push({ member: m.name, reason: 'listener', java: signature(m) });
    else live.push(m);
  }

  const byName = new Map();
  for (const m of live) byName.set(m.name, [...(byName.get(m.name) || []), m]);
  const single = [];
  for (const [name, list] of byName) {
    if (list.length > 1) todo.push({ member: name, reason: 'overloaded', java: list.map(signature).join('; ') });
    else single.push(list[0]);
  }

  // ---- Properties ----
  const getters = new Map();
  const setters = new Map();
  for (const m of single) {
    if (m.static) continue;
    let g = m.name.match(/^get([A-Z]\w*)$/);
    if (g && m.params.length === 0 && m.returns.type !== 'void') { getters.set(g[1], { m, is: false }); continue; }
    g = m.name.match(/^is([A-Z]\w*)$/);
    if (g && m.params.length === 0 && m.returns.type === 'boolean') { getters.set(g[1], { m, is: true }); continue; }
    const s = m.name.match(/^set([A-Z]\w*)$/);
    if (s && m.params.length === 1) setters.set(s[1], m);
  }
  const properties = [];
  const taken = new Set();
  for (const key of [...new Set([...getters.keys(), ...setters.keys()])].sort()) {
    const getter = getters.get(key);
    const setter = setters.get(key);
    if (getter && setter && getter.m.returns.type !== setter.params[0].type) {
      todo.push({ member: key, reason: 'mismatch', java: signature(getter.m) + ' / ' + signature(setter) });
      taken.add(getter.m).add(setter);
      continue;
    }
    // Following Kotlin: a getter starting with is keeps is in the property name; setter-only ones
    // use the part after set
    const name = getter && getter.is ? 'is' + key : lowerFirst(key);
    let type = setter ? typeOf(api, setter.params[0]) : typeOf(api, getter.m.returns);
    if (getter && setter && plain(type)) {
      const fromGetter = typeOf(api, getter.m.returns);
      if (!plain(fromGetter)) type = fromGetter;
    }
    const since = Math.max(getter ? getter.m.since : 0, setter ? setter.since : 0);
    properties.push({
      name, type, readonly: !setter,
      getter: getter ? getter.m.name : null,
      // The getter itself is marked as possibly returning null (the setter may not accept null):
      // check for null when reading, per the getter
      getterNullable: getter ? getter.m.returns.nullable === true : false,
      setter: setter ? setter.name : null,
      since: newer(since),
      java: [getter && signature(getter.m), setter && signature(setter)].filter(Boolean).join(' / '),
    });
    if (getter) taken.add(getter.m);
    if (setter) taken.add(setter);
  }

  // ---- Methods ----
  const methods = single.filter((m) => !taken.has(m)).map((m) => ({
    name: m.name,
    params: m.params.map((p) => ({ name: p.name, type: typeOf(api, p) })),
    returns: typeOf(api, m.returns),
    static: m.static,
    since: newer(m.since),
    java: signature(m),
  }));

  const constructors = cls.constructors.filter((c) => c.deprecated === null).map((c) => ({
    params: c.params.map((p) => ({ name: p.name, type: typeOf(api, p) })),
    since: newer(c.since),
    java: cls.simpleName + '(' + c.params.map((p) => p.type).join(', ') + ')',
  }));

  return { cls, properties, methods, constructors, todo, skipped };
}
