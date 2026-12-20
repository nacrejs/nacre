// bindgen's second stage: mechanical rules. What one header declaration becomes in JS when the
// conventions already decided are applied.
//
// Only rules that need no human judgment go here. Event names, ownership of method arguments, and
// which members should merge into one higher-level form cannot be computed from headers and are not
// here.

/** Lowercase the first letter. A leading acronym is lowercased entirely: URL -> url, ASCIICapable -> asciiCapable */
export function lowerFirst(name) {
  const run = (name.match(/^[A-Z]+/) || [''])[0];
  if (run.length === 0) return name;
  if (run.length === name.length) return name.toLowerCase();
  if (run.length === 1) return run.toLowerCase() + name.slice(1);
  // An acronym followed by lowercase letters: the acronym's last capital is really the start of the
  // next word
  if (/[a-z]/.test(name[run.length])) return run.slice(0, -1).toLowerCase() + name.slice(run.length - 1);
  return run.toLowerCase() + name.slice(run.length);
}

const startsWord = (text, at) => at < text.length && /[A-Z0-9]/.test(text[at]);

function commonPrefix(a, b) {
  let i = 0;
  while (i < a.length && i < b.length && a[i] === b[i]) i += 1;
  return a.slice(0, i);
}

// The stretch a value shares with the type name, split by words: on both sides what follows must
// start a word, the stretch itself must not stop in the middle of an acronym, and it must not be
// just the framework prefix (all caps, like NS, UI)
function sharedWithTypeName(constant, typeName) {
  let prefix = commonPrefix(constant, typeName);
  const fits = () => startsWord(constant, prefix.length) &&
    (prefix.length === typeName.length || startsWord(typeName, prefix.length)) &&
    /[a-z0-9]/.test(prefix[prefix.length - 1]);
  while (prefix.length > 0 && !fits()) prefix = prefix.slice(0, -1);
  return /[a-z]/.test(prefix) ? prefix : '';
}

// The prefix and suffix shared by a group of names, both split by words
function sharedAmong(names) {
  if (names.length === 0) return { prefix: '', suffix: '' };
  if (names.length === 1) {
    // Only one value: remove just k and the framework prefix (kCAFoo -> foo, NSFoo -> foo)
    return { prefix: (names[0].match(/^k?[A-Z]{2,3}(?=[A-Z][a-z])/) || [''])[0], suffix: '' };
  }
  let prefix = names.reduce(commonPrefix);
  while (prefix.length > 0 && !names.every((n) => startsWord(n, prefix.length))) prefix = prefix.slice(0, -1);
  const reversed = names.map((n) => [...n.slice(prefix.length)].reverse().join(''));
  let suffix = [...reversed.reduce(commonPrefix)].reverse().join('');
  // The suffix must start at the beginning of a word (a capital followed by lowercase), and must
  // not swallow any value entirely
  while (suffix.length > 0 &&
         !(/^[A-Z][a-z]/.test(suffix) && names.every((n) => n.length > prefix.length + suffix.length))) {
    suffix = suffix.slice(1);
  }
  return { prefix, suffix };
}

/**
 * The JS name of an enum value: remove the type prefix, lowercase the first letter. Three levels,
 * each value computed separately:
 *
 * 1. The value starts with the type name: remove the type name (UISwitchStyleSliding -> sliding).
 *    A plural type name counts as singular (UNAuthorizationOptionBadge of UNAuthorizationOptions
 *    -> badge)
 * 2. It does not start with the type name: remove the stretch it shares with the type name
 *    (NSLineBreakByWordWrapping of NSLineBreakMode -> byWordWrapping)
 * 3. It shares only the framework prefix with the type name, or nothing: remove the prefix and
 *    suffix the values share (NSFontAttributeName -> font, kCALayerMinXMinYCorner -> minXMinY)
 *
 * When one value has two names, the one declared first is primary. In a bitmask the value 0 is
 * marked zero: in JS it is the empty array, not a name.
 * @param {{ name: string | null, options?: boolean,
 *           constants: { name: string, value: string | null, deprecated?: boolean, unavailable?: boolean }[] }} decl
 */
export function enumValues(decl) {
  const typeName = decl.name || '';
  const stripped = new Map();
  const rest = [];
  let prefixIsTypeName = decl.constants.length > 0;
  // With a plural type name the values use the singular: the values of UNAuthorizationOptions are
  // UNAuthorizationOptionBadge
  const singular = /[a-z]s$/.test(typeName) ? typeName.slice(0, -1) : null;
  for (const c of decl.constants) {
    const whole = [typeName, singular].find((p) => p && c.name.startsWith(p) && startsWord(c.name, p.length));
    if (whole) {
      stripped.set(c.name, c.name.slice(whole.length));
      continue;
    }
    prefixIsTypeName = false;
    const shared = typeName ? sharedWithTypeName(c.name, typeName) : '';
    if (shared) stripped.set(c.name, c.name.slice(shared.length));
    else rest.push(c.name);
  }
  const { prefix, suffix } = sharedAmong(rest);
  for (const name of rest) stripped.set(name, name.slice(prefix.length, name.length - suffix.length));

  const main = new Map();
  const values = decl.constants.map((c) => {
    const js = lowerFirst(stripped.get(c.name));
    let aliasOf = null;
    if (c.value !== null && c.value !== undefined) {
      if (main.has(c.value)) aliasOf = main.get(c.value);
      else main.set(c.value, js);
    }
    return { objc: c.name, js, value: c.value, aliasOf, zero: decl.options === true && c.value === '0',
             deprecated: c.deprecated === true, unavailable: c.unavailable === true,
             ...(c.introduced ? { introduced: c.introduced } : {}) };
  });
  return { prefixIsTypeName, values };
}

/**
 * Method name: the first part of the selector is the method name, the remaining parts are keys of
 * the options object
 */
export function methodShape(selector) {
  if (!selector.includes(':')) return { name: selector, options: [], positional: 0 };
  const segments = selector.split(':').slice(0, -1);
  return { name: segments[0], options: segments.slice(1), positional: 1 };
}

/** Property name: when the getter is an alias starting with is, use it (hidden -> isHidden) */
export function propertyName(property) {
  return property.getter && /^is[A-Z]/.test(property.getter) ? property.getter : property.name;
}

const NUMBERS = new Set(['CGFloat', 'NSInteger', 'NSUInteger', 'NSTimeInterval', 'CFTimeInterval',
  'CFIndex', 'size_t', 'float', 'double', 'int', 'long', 'short', 'char', 'long long',
  'int8_t', 'int16_t', 'int32_t', 'int64_t', 'uint8_t', 'uint16_t', 'uint32_t', 'uint64_t',
  'UInt8', 'UInt16', 'UInt32', 'UInt64', 'SInt8', 'SInt16', 'SInt32', 'SInt64', 'unichar']);

/**
 * Which kind a type falls into under the mechanical rules. Those that cannot be classified are
 * unmapped: either add a rule or write it by hand.
 * @param {string} type the type as cleaned up by extract.mjs
 * @param {{ enums: Map<string, { options: boolean }>, structs: Set<string>, classes: Set<string>,
 *           typedStrings?: Set<string>, typedefs?: Map<string, string> | null }} ctx
 */
export function typeKind(type, ctx) {
  if (type === 'void') return 'void';
  if (type === 'BOOL' || type === 'bool' || type === '_Bool') return 'boolean';
  if (NUMBERS.has(type) || NUMBERS.has(type.replace(/^(unsigned|signed) /, ''))) return 'number';
  if (type === 'NSString *') return 'string';
  if (type === 'UIColor *' || type === 'CGColorRef') return 'color';
  if (type === 'NSError **') return 'errorOut';
  if (type.includes('(^')) return 'block';
  if (ctx.enums.has(type)) return ctx.enums.get(type).options ? 'options' : 'enum';
  if (ctx.typedStrings && ctx.typedStrings.has(type)) return 'stringEnum';
  if (ctx.structs.has(type)) return 'struct';
  if (/^id<[\w, ]+>$/.test(type)) return 'delegate';
  if (type === 'instancetype') return 'object';
  const array = type.match(/^NSArray<(\w+) \*> \*$/);
  if (array) return ctx.classes.has(array[1]) ? 'array' : 'unmapped';
  const object = type.match(/^(\w+) \*$/);
  if (object && ctx.classes.has(object[1])) return 'object';
  // Aliased types (CLLocationDistance is double, CGRect is struct CGRect) are treated as their
  // underlying type
  const actual = ctx.typedefs && ctx.typedefs.get(type);
  if (actual && actual !== type) {
    if (/^struct \w+$/.test(actual)) return 'struct';
    const named = actual.match(/^enum (\w+)$/);
    // Known only to be an enum, without its values (from another framework): treat as unrecognized,
    // no values means no table
    if (named) return !ctx.enums.has(named[1]) ? 'unmapped' : ctx.enums.get(named[1]).options ? 'options' : 'enum';
    return typeKind(actual, { ...ctx, typedefs: null });
  }
  return 'unmapped';
}
