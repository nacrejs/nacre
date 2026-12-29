// Base NSObject extensions (NSObject / UIResponder / UIScene / UIWindow are registered in C++).
(function (ctx) {
  'use strict';

  const { define, kSubscribe, subscribeNative } = ctx;
  define(NSObject.prototype, kSubscribe, function (type, on) {
    subscribeNative(this, type, on);
  });
})
