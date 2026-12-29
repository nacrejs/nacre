// bindgen's comparison: where the API computed by mechanical rules differs from the hand-written
// type definitions.
//
// It answers two questions: how far the mechanical rules are from the hand-written result (how many
// names do not match, and which), and how much is in the headers that we have not bound yet. The
// result is the basis for how the "fallback" is done.
import { enumValues, methodShape, propertyName, typeKind } from './rules.mjs';

// Only init… is a constructor. Factory class methods (+buttonWithType:) are ordinary static
// methods in JS
const isConstructor = (m) => !m.static && /^init($|[A-Z])/.test(m.selector);

function buildIndex(apis) {
  const index = { classes: new Map(), categories: new Map(), protocols: new Map(), enums: new Map(),
                  typedStrings: new Map(), structs: new Set(), typedefs: new Map() };
  for (const api of apis) {
    for (const c of api.classes) if (!index.classes.has(c.name)) index.classes.set(c.name, { ...c, framework: api.framework });
    for (const c of api.categories) {
      if (!index.categories.has(c.class)) index.categories.set(c.class, []);
      index.categories.get(c.class).push(c);
    }
    for (const p of api.protocols) if (!index.protocols.has(p.name)) index.protocols.set(p.name, p);
    for (const e of api.enums) if (e.name && !index.enums.has(e.name)) index.enums.set(e.name, e);
    for (const t of api.typedStrings) if (!index.typedStrings.has(t.name)) index.typedStrings.set(t.name, { ...t, constants: [] });
    for (const s of api.structs) index.structs.add(s.name);
    for (const [name, actual] of Object.entries(api.typedefs || {})) if (!index.typedefs.has(name)) index.typedefs.set(name, actual);
  }
  // A type's constants can live in another framework (NSAttributedStringKey is in Foundation, its
  // values in UIKit), so constants are grouped by type name only after all frameworks are collected
  for (const api of apis) {
    for (const c of api.constants) if (index.typedStrings.has(c.type)) index.typedStrings.get(c.type).constants.push(c.name);
  }
  return index;
}

// All members a class declares itself: the class itself, categories other frameworks add to it, and
// the protocols it adopts
function ownMembers(index, cls) {
  const properties = [...cls.properties];
  const methods = [...cls.methods];
  const protocolNames = [...cls.protocols];
  for (const category of index.categories.get(cls.name) || []) {
    properties.push(...category.properties);
    methods.push(...category.methods);
    protocolNames.push(...category.protocols);
  }
  const seen = new Set();
  while (protocolNames.length > 0) {
    const name = protocolNames.pop();
    if (seen.has(name) || !index.protocols.has(name)) continue;
    seen.add(name);
    const protocol = index.protocols.get(name);
    properties.push(...protocol.properties);
    methods.push(...protocol.methods);
    protocolNames.push(...protocol.protocols);
  }
  return { properties, methods };
}

// What the mechanical rules compute for a class
function generatedShape(index, cls) {
  const { properties, methods } = ownMembers(index, cls);
  const shape = { properties: new Map(), methods: new Map(), constructors: [], skipped: [] };
  for (const p of properties) {
    const name = propertyName(p);
    if (p.deprecated || p.unavailable) { shape.skipped.push({ kind: 'property', name }); continue; }
    if (!shape.properties.has(name)) shape.properties.set(name, { readonly: p.readonly, static: p.static, objc: p.name, type: p.type });
  }
  for (const m of methods) {
    const { name, options } = methodShape(m.selector);
    if (m.deprecated || m.unavailable) { shape.skipped.push({ kind: 'method', name }); continue; }
    if (isConstructor(m)) { shape.constructors.push(m.selector); continue; }
    const entry = shape.methods.get(name) || { static: m.static, selectors: [], options: [] };
    entry.selectors.push(m.selector);
    for (const key of options) if (!entry.options.includes(key)) entry.options.push(key);
    shape.methods.set(name, entry);
  }
  return shape;
}

// A hand-written member has no same-named counterpart on the mechanical side: guess whether it was
// renamed
function guessRenamed(kind, name, shape, taken) {
  const fits = (candidate) => candidate === name ||
    (candidate.startsWith(name) && /[A-Z]/.test(candidate[name.length])) ||
    candidate === 'is' + name[0].toUpperCase() + name.slice(1);
  const fromMethods = [...shape.methods].filter(([n]) => !taken.has('method ' + n) && fits(n))
    .map(([n, m]) => ({ key: 'method ' + n, label: [...m.selectors].sort((a, b) => a.length - b.length)[0] }));
  const fromProperties = [...shape.properties].filter(([n, p]) => !taken.has('property ' + n) && (fits(n) || fits(p.objc)))
    .map(([n]) => ({ key: 'property ' + n, label: n }));
  const ordered = kind === 'method' ? [...fromMethods, ...fromProperties] : [...fromProperties, ...fromMethods];
  ordered.sort((a, b) => a.label.length - b.label.length);
  const first = (kind === 'method' ? fromMethods : fromProperties).sort((a, b) => a.label.length - b.label.length)[0] || ordered[0];
  return first || null;
}

function compareClass(index, hand, cls) {
  const shape = generatedShape(index, cls);
  // Members the mechanical rules give along the superclass chain: used when the hand-written side
  // put a superclass member on the subclass
  const inherited = [];
  for (let up = index.classes.get(cls.super); up; up = index.classes.get(up.super)) inherited.push(generatedShape(index, up));

  const out = { name: cls.name, framework: cls.framework, same: [], different: [], handOnly: [],
                generatedOnly: [], skipped: shape.skipped, constructors: shape.constructors };
  const taken = new Set();
  const unmatched = [];

  for (const [name, p] of hand.properties) {
    const g = shape.properties.get(name);
    if (g) {
      taken.add('property ' + name);
      if (g.readonly !== p.readonly) out.different.push({ kind: 'property', name, what: 'readonly', hand: p.readonly, generated: g.readonly });
      else if (g.static !== p.static) out.different.push({ kind: 'property', name, what: 'static', hand: p.static, generated: g.static });
      else out.same.push({ kind: 'property', name });
    } else if (inherited.some((s) => s.properties.has(name))) out.same.push({ kind: 'property', name, inherited: true });
    else unmatched.push({ kind: 'property', name });
  }
  for (const [name, m] of hand.methods) {
    const g = shape.methods.get(name);
    if (g) {
      taken.add('method ' + name);
      const missing = m.options.filter((k) => !g.options.includes(k));
      if (missing.length > 0) out.different.push({ kind: 'method', name, what: 'options', hand: m.options, generated: g.options });
      else out.same.push({ kind: 'method', name, selectors: g.selectors });
    } else if (inherited.some((s) => s.methods.has(name))) out.same.push({ kind: 'method', name, inherited: true });
    else unmatched.push({ kind: 'method', name });
  }
  for (const member of unmatched) {
    const guess = guessRenamed(member.kind, member.name, shape, taken);
    if (guess) taken.add(guess.key);
    const deprecated = shape.skipped.some((s) => s.name === member.name);
    out.handOnly.push({ ...member, guess: guess ? guess.label : null, deprecated });
  }
  for (const [name] of shape.properties) if (!taken.has('property ' + name)) out.generatedOnly.push({ kind: 'property', name });
  for (const [name, m] of shape.methods) if (!taken.has('method ' + name)) out.generatedOnly.push({ kind: 'method', name, selectors: m.selectors });
  return out;
}

function compareEnum(name, handValues, decl) {
  const generated = enumValues(decl);
  // In a bitmask, the value 0 is an empty array in JS, and deprecated values are not bound: neither
  // counts as an extra name in the headers
  const listed = generated.values.filter((v) => !v.zero && !v.deprecated && !v.unavailable);
  const names = [...new Set(listed.map((v) => v.js).concat(generated.values.filter((v) => v.zero || v.deprecated || v.unavailable)
    .map((v) => v.js).filter((js) => handValues.includes(js))))];
  return { name, prefixIsTypeName: generated.prefixIsTypeName,
           same: handValues.filter((v) => names.includes(v)),
           handOnly: handValues.filter((v) => !names.includes(v)),
           generatedOnly: names.filter((v) => !handValues.includes(v)),
           aliases: generated.values.filter((v) => v.aliasOf !== null).map((v) => v.js) };
}

/**
 * @param {object[]} apis result of extract(), one per framework
 * @param {{ classes: Map<string, any>, enums: Map<string, string[]> }} hand result of readHandwritten()
 */
export function compare(apis, hand) {
  const index = buildIndex(apis);
  const classes = [];
  const handClassesNotInHeaders = [];
  for (const [name, entry] of hand.classes) {
    const cls = index.classes.get(name);
    if (cls) classes.push(compareClass(index, entry, cls));
    else handClassesNotInHeaders.push(name);
  }
  const enums = [];
  const handEnumsNotInHeaders = [];
  for (const [name, values] of hand.enums) {
    const decl = index.enums.get(name) ||
      (index.typedStrings.has(name) ? { name, constants: index.typedStrings.get(name).constants.map((c) => ({ name: c, value: null })) } : null);
    if (decl) enums.push(compareEnum(name, values, decl));
    else handEnumsNotInHeaders.push(name);
  }
  const sum = (list, key) => list.reduce((n, item) => n + item[key].length, 0);
  const totals = { classes: classes.length, same: sum(classes, 'same'), different: sum(classes, 'different'),
                   handOnly: sum(classes, 'handOnly'), generatedOnly: sum(classes, 'generatedOnly'),
                   skipped: sum(classes, 'skipped'), constructors: sum(classes, 'constructors'),
                   renamed: classes.reduce((n, c) => n + c.handOnly.filter((m) => m.guess !== null).length, 0),
                   enums: enums.length, enumSame: sum(enums, 'same'), enumHandOnly: sum(enums, 'handOnly'),
                   enumGeneratedOnly: sum(enums, 'generatedOnly') };
  return { classes, enums, handClassesNotInHeaders, handEnumsNotInHeaders, totals };
}

/** Size of the whole framework, and how many kinds of types the mechanical rules recognize */
export function coverage(apis, hand) {
  const index = buildIndex(apis);
  const ctx = { enums: index.enums, structs: index.structs, classes: new Set(index.classes.keys()),
                typedStrings: new Set(index.typedStrings.keys()), typedefs: index.typedefs };
  const rows = [];
  for (const api of apis) {
    const row = { framework: api.framework, classes: api.classes.length, bound: 0, properties: 0, methods: 0,
                  deprecated: 0, enums: api.enums.length, protocols: api.protocols.length,
                  functions: api.functions.length, typesMapped: 0, typesTotal: 0, unmapped: new Map() };
    const note = (type) => {
      row.typesTotal += 1;
      if (typeKind(type, ctx) === 'unmapped') row.unmapped.set(type, (row.unmapped.get(type) || 0) + 1);
      else row.typesMapped += 1;
    };
    for (const cls of api.classes) {
      if (hand.classes.has(cls.name)) row.bound += 1;
      for (const p of cls.properties) {
        if (p.deprecated || p.unavailable) { row.deprecated += 1; continue; }
        row.properties += 1;
        note(p.type);
      }
      for (const m of cls.methods) {
        if (m.deprecated || m.unavailable) { row.deprecated += 1; continue; }
        row.methods += 1;
        note(m.returns.type);
        for (const param of m.params) note(param.type);
      }
    }
    rows.push(row);
  }
  return rows;
}
