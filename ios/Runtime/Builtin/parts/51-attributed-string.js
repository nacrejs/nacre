// Attributed text shims: attributesAtIndex and enumerateAttributesInRange on NSAttributedString.
//
// This is one part of the built-in script: the whole file is a single function expression. The
// runtime compiles and runs the parts in file-name order, then calls each resulting function once
// with the shared ctx.
(function (ctx) {
  'use strict';

  const {
    define,
    describeValue,
    has,
    nativeCall,
    nativeCallObjectArray,
    ownOne,
    structArg,
    toInteger,
  } = ctx;

  // Same order as the native table (AttributeKeyPairs); objects read back have their keys in this
  // order.
  const ATTRIBUTE_KINDS = new Map([
    ['font', 'font'],
    ['paragraphStyle', 'paragraphStyle'],
    ['foregroundColor', 'color'],
    ['backgroundColor', 'color'],
    ['ligature', 'integer'],
    ['kern', 'number'],
    ['tracking', 'number'],
    ['strikethroughStyle', 'line'],
    ['underlineStyle', 'line'],
    ['strokeColor', 'color'],
    ['strokeWidth', 'number'],
    ['shadow', 'shadow'],
    ['attachment', 'attachment'],
    ['link', 'link'],
    ['baselineOffset', 'number'],
    ['underlineColor', 'color'],
    ['strikethroughColor', 'color'],
  ]);
  const KEPT_KINDS = new Set(['font', 'color', 'attachment']);

  const RANGE_FIELDS = ['location', 'length'];
  function rangeArg(value, what) {
    const o = structArg(value, RANGE_FIELDS, what);
    return { location: Math.trunc(o.location) + 0, length: Math.trunc(o.length) + 0 };
  }

  function readAttributes(owner, info, objects, offset) {
    const byName = new Map();
    for (let i = 0; i < info.objects.length; i++) byName.set(info.objects[i], objects[offset + i]);
    const out = {};
    for (const [name, kind] of ATTRIBUTE_KINDS) {
      if (byName.has(name)) {
        const value = byName.get(name);
        if (KEPT_KINDS.has(kind)) ownOne(owner, 'attributes', value);
        out[name] = value;
      } else if (has(info.values, name)) {
        out[name] = info.values[name];
      }
    }
    return out;
  }

  define(NSAttributedString.prototype, 'attributesAtIndex', function attributesAtIndex(index) {
    const at = toInteger(index, 'attributesAtIndex index');
    const info = nativeCall(this, 'nacre:attributesAtIndex:', [at]);
    const objects = info.objects.length === 0
      ? [] : nativeCallObjectArray(this, 'nacre:attributeObjectsAtIndex:', [at]);
    return readAttributes(this, info, objects, 0);
  });

  define(NSAttributedString.prototype, 'enumerateAttributesInRange',
         function enumerateAttributesInRange(range, callback) {
           const r = rangeArg(range, 'enumerateAttributesInRange range');
           if (typeof callback !== 'function') {
             throw new TypeError('enumerateAttributesInRange needs a callback function, got ' +
                                 describeValue(callback));
           }
           const runs = nativeCall(this, 'nacre:runsInRange:', [r]);
           const objects = runs.some((run) => run.objects.length > 0)
             ? nativeCallObjectArray(this, 'nacre:runObjectsInRange:', [r]) : [];
           let offset = 0;
           const items = runs.map((run) => {
             const attributes = readAttributes(this, run, objects, offset);
             offset += run.objects.length;
             return [attributes, new NSRange(run.range.location, run.range.length)];
           });
           for (const [attributes, runRange] of items) callback(attributes, runRange);
         });
})
