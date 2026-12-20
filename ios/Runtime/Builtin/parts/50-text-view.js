// NSRange JS struct for UITextField / UITextView / NSAttributedString.
//
// This is one part of the built-in script: the whole file is a single function expression. The
// runtime compiles and runs the parts in file-name order, then calls each resulting function once
// with the shared ctx.
(function (ctx) {
  'use strict';

  const { define, defineStructFields, toNumber } = ctx;

  function nonNegativeInt(name, v) {
    const raw = v === undefined ? 0 : toNumber(v, 'a struct field');
    const n = Math.trunc(raw) + 0;
    if (n < 0) throw new TypeError('NSRange: ' + name + ' must be a non-negative integer, got ' + n);
    return n;
  }

  define(globalThis, 'NSRange', class NSRange {
    constructor(location, length) {
      defineStructFields(this, [
        ['location', nonNegativeInt('location', location)],
        ['length', nonNegativeInt('length', length)],
      ]);
    }
    toString() { return 'NSRange(' + this.location + ', ' + this.length + ')'; }
  });
})
