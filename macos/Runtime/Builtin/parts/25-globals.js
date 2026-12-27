// Expose Application and application on globalThis, then hide __nacre_native.
(function (ctx) {
  'use strict';

  const { Application, application, define } = ctx;
  define(globalThis, 'Application', Application);
  define(globalThis, 'application', application);
  delete globalThis.__nacre_native;
})
