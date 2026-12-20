// The JS half of remote notifications: application.remoteNotifications.
// Native class is registered in NacrePush.mm.
(function (ctx) {
  'use strict';

  const {
    Application,
    define,
    dispatchEventOn,
    extendNativePrototype,
    internalEventHandlers,
    native,
    nativeCallAsync,
    own,
  } = ctx;

  const PushClass = globalThis.RemoteNotifications;
  const finishPush = PushClass.prototype.__finishPush;
  const sharedDesc = Object.getOwnPropertyDescriptor(PushClass, '__shared');
  delete PushClass.prototype.__finishPush;
  delete PushClass.__shared;

  extendNativePrototype(PushClass, class {
    register() {
      if (this == null || native.handleOf(this) === undefined) {
        throw new TypeError('register: Illegal invocation');
      }
      return nativeCallAsync(this, 'registerForRemoteNotifications', []);
    }
  });

  const kDispatching = Symbol('push.dispatching');
  const kPromises = Symbol('push.promises');

  const PushEvent = ctx.defineEventClass('PushEvent', Event, { data: ['any', () => ({})] });
  define(PushEvent.prototype, 'waitUntil', function waitUntil(promise) {
    if (this[kDispatching] !== true) {
      throw new ctx.DOMException('waitUntil must be called while the push event is being dispatched',
                                 'InvalidStateError');
    }
    if (this[kPromises] === undefined) this[kPromises] = [];
    this[kPromises].push(Promise.resolve(promise));
  });

  internalEventHandlers.set('@push', (target, payload) => {
    const event = new PushEvent('push', { data: payload.data });
    event[kDispatching] = true;
    try {
      dispatchEventOn(target, event);
    } finally {
      event[kDispatching] = false;
    }
    const promises = event[kPromises] || [];
    const finish = (result) => finishPush.call(target, payload.id, result);
    if (promises.length === 0) {
      finish('noData');
      return;
    }
    Promise.allSettled(promises).then((results) => {
      finish(results.some((r) => r.status === 'rejected') ? 'failed' : 'newData');
    });
  });

  Object.defineProperty(Application.prototype, 'remoteNotifications', {
    configurable: true,
    enumerable: false,
    get() { return own(this, 'remoteNotifications', sharedDesc.get.call(PushClass)); },
  });
})
