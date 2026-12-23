// Network status: application.network (Network class is registered natively in NacreNetwork.mm).
//
// This is one part of the built-in script: the whole file is a single function expression that the
// runtime runs in file-name order, calling it once with the shared ctx.
(function (ctx) {
  'use strict';

  const { Application, own } = ctx;

  const sharedDesc = Object.getOwnPropertyDescriptor(globalThis.Network, '__shared');
  delete globalThis.Network.__shared;

  Object.defineProperty(Application.prototype, 'network', {
    configurable: true,
    enumerable: false,
    get() { return own(this, 'network', sharedDesc.get.call(globalThis.Network)); },
  });
})
