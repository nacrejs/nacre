// NSError: an iOS error. Can't be `new`ed; only the runtime creates it (ctx.makePlatformError).
//
// Two uses, see core's 05-dom-exception.js:
//   the error's meaning is specific to iOS -> throw it directly; name is the category name
//                                             (BiometryLockoutError), or 'NSError' when no
//                                             category maps
//   the meaning exists on the Web          -> throw a DOMException with this hung on cause,
//                                             name 'NSError'
// domain and code are the raw values from the system. userInfo is not provided.
//
// This is one part of the built-in script: the whole file is a single function expression. The
// runtime compiles and runs the parts in file-name order, then calls each resulting function once
// with the shared ctx.
(function (ctx) {
  'use strict';

  const { define } = ctx;
  const kFromSystem = Symbol('fromSystem');

  class NSError extends Error {
    #name;
    #domain;
    #code;
    constructor(token, name, message, domain, code) {
      if (token !== kFromSystem) {
        throw new TypeError('NSError cannot be constructed; the runtime creates it from a system error');
      }
      super(message);
      this.#name = name;
      this.#domain = domain;
      this.#code = code;
    }
    get name() { return this.#name; }
    get domain() { return this.#domain; }
    get code() { return this.#code; }
  }
  for (const key of ['name', 'domain', 'code']) {
    Object.defineProperty(NSError.prototype, key, {
      ...Object.getOwnPropertyDescriptor(NSError.prototype, key), enumerable: true,
    });
  }
  Object.defineProperty(NSError.prototype, Symbol.toStringTag, {
    value: 'NSError', writable: false, enumerable: false, configurable: true,
  });

  // When name isn't given (undefined) it is 'NSError'; detail is { domain, code }, an empty string
  // and 0 when absent
  ctx.makePlatformError = function (name, message, detail) {
    const domain = detail && typeof detail.domain === 'string' ? detail.domain : '';
    const code = detail && typeof detail.code === 'number' ? detail.code : 0;
    const label = typeof name === 'string' && name !== '' ? name : 'NSError';
    return new NSError(kFromSystem, label, message, domain, code);
  };
  ctx.NSError = NSError;
  define(globalThis, 'NSError', NSError);
});
