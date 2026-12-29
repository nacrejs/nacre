// Local event monitor callback registry for NSEvent.addLocalMonitorForEventsMatchingMask.
(function (ctx) {
  'use strict';

  const { internalEventHandlers, syncReturn } = ctx;
  if (typeof globalThis.NSEvent !== 'function') return;

  const Cls = globalThis.NSEvent;
  const nativeAdd = Cls.addLocalMonitorForEventsMatchingMask;
  const nativeRemove = Cls.removeMonitor;
  if (typeof nativeAdd !== 'function' || typeof nativeRemove !== 'function') return;

  const handlers = new Map();
  const tokenIds = new WeakMap();
  let nextId = 1;

  internalEventHandlers.set('@localmonitor', function (eventWrapper, payload) {
    const id = payload && payload.id;
    const fn = handlers.get(id);
    if (!fn) {
      syncReturn(undefined);
      return;
    }
    const result = fn(eventWrapper);
    if (result !== undefined && result !== null && !(result instanceof Cls)) {
      throw new TypeError('NSEvent local monitor handler must return an NSEvent, null, or undefined');
    }
    syncReturn(result);
  });

  Object.defineProperty(Cls, 'addLocalMonitorForEventsMatchingMask', {
    configurable: true,
    writable: true,
    value: function addLocalMonitorForEventsMatchingMask(mask, options) {
      if (options === null || typeof options !== 'object' || typeof options.handler !== 'function') {
        throw new TypeError('addLocalMonitorForEventsMatchingMask requires { handler } function');
      }
      const id = nextId++;
      handlers.set(id, options.handler);
      let token;
      try {
        token = nativeAdd.call(this, mask, id);
      } catch (err) {
        handlers.delete(id);
        throw err;
      }
      if (token === null || token === undefined) {
        handlers.delete(id);
        return null;
      }
      tokenIds.set(token, id);
      return token;
    },
  });

  Object.defineProperty(Cls, 'removeMonitor', {
    configurable: true,
    writable: true,
    value: function removeMonitor(eventMonitor) {
      nativeRemove.call(this, eventMonitor);
      const id = tokenIds.get(eventMonitor);
      if (id !== undefined) {
        handlers.delete(id);
        tokenIds.delete(eventMonitor);
      }
    },
  });
});
