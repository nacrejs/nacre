// URL object wrapping and async Promise bridges for NSSavePanel, NSOpenPanel, NSWindow sheets, and NSWorkspace.
(function (ctx) {
  'use strict';

  const { nativeCallAsync } = ctx;

  function toURLOrNull(raw) {
    if (raw === null || raw === undefined || typeof raw !== 'string' || raw === '') return null;
    try {
      return new URL(raw);
    } catch {
      return null;
    }
  }

  if (typeof globalThis.NSSavePanel === 'function') {
    const spProto = globalThis.NSSavePanel.prototype;
    const urlDesc = Object.getOwnPropertyDescriptor(spProto, 'URL');
    if (urlDesc && typeof urlDesc.get === 'function') {
      Object.defineProperty(spProto, 'URL', {
        configurable: true,
        enumerable: true,
        get() { return toURLOrNull(urlDesc.get.call(this)); },
      });
    }
    const dirDesc = Object.getOwnPropertyDescriptor(spProto, 'directoryURL');
    if (dirDesc && typeof dirDesc.get === 'function') {
      Object.defineProperty(spProto, 'directoryURL', {
        configurable: true,
        enumerable: true,
        get() { return toURLOrNull(dirDesc.get.call(this)); },
        set(v) { dirDesc.set.call(this, v); },
      });
    }
    Object.defineProperty(spProto, 'beginWithCompletionHandler', {
      configurable: true,
      writable: true,
      value: function beginWithCompletionHandler() {
        return nativeCallAsync(this, 'beginWithCompletionHandler', []);
      },
    });
    Object.defineProperty(spProto, 'beginSheetModalForWindow', {
      configurable: true,
      writable: true,
      value: function beginSheetModalForWindow(sheetWindow) {
        return nativeCallAsync(this, 'beginSheetModalForWindow', [sheetWindow]);
      },
    });
  }

  if (typeof globalThis.NSOpenPanel === 'function') {
    const opProto = globalThis.NSOpenPanel.prototype;
    const urlsDesc = Object.getOwnPropertyDescriptor(opProto, 'URLs');
    if (urlsDesc && typeof urlsDesc.get === 'function') {
      Object.defineProperty(opProto, 'URLs', {
        configurable: true,
        enumerable: true,
        get() {
          const list = urlsDesc.get.call(this);
          return Array.isArray(list) ? list.map((s) => toURLOrNull(s)).filter(Boolean) : [];
        },
      });
    }
  }

  if (typeof globalThis.NSWindow === 'function') {
    const winProto = globalThis.NSWindow.prototype;
    Object.defineProperty(winProto, 'beginSheet', {
      configurable: true,
      writable: true,
      value: function beginSheet(sheetWindow) {
        return nativeCallAsync(this, 'beginSheet', [sheetWindow]);
      },
    });
  }

  if (typeof globalThis.NSWorkspace === 'function') {
    const wsProto = globalThis.NSWorkspace.prototype;
    for (const m of ['URLForApplicationWithBundleIdentifier', 'URLForApplicationToOpenURL']) {
      const orig = wsProto[m];
      if (typeof orig === 'function') {
        Object.defineProperty(wsProto, m, {
          configurable: true,
          writable: true,
          value: function wrappedURLQuery(arg) {
            return toURLOrNull(orig.call(this, arg));
          },
        });
      }
    }
  }
});
