// JS wrappers for NSPasteboard.setPropertyList / writeObjects / readObjectsForClasses.
(function (ctx) {
  'use strict';

  const PB = globalThis.NSPasteboard;
  if (typeof PB !== 'function') return;

  const proto = PB.prototype;
  const nativeSetPlist = proto.setPropertyList;
  const nativeWriteObjects = proto.writeObjects;
  const nativeReadObjects = proto.readObjectsForClasses;

  Object.defineProperty(proto, 'setPropertyList', {
    configurable: true,
    writable: true,
    value: function setPropertyList(plist, options) {
      const json = JSON.stringify(plist);
      if (json === undefined) throw new TypeError('propertyList must be JSON-serializable');
      return nativeSetPlist.call(this, json, options);
    },
  });

  Object.defineProperty(proto, 'writeObjects', {
    configurable: true,
    writable: true,
    value: function writeObjects(objects) {
      if (!Array.isArray(objects)) throw new TypeError('writeObjects requires an array');
      const mapped = objects.map((item) => {
        if (typeof globalThis.URL === 'function' && item instanceof globalThis.URL) {
          return { __nacreURL: item.href };
        }
        return item;
      });
      return nativeWriteObjects.call(this, mapped);
    },
  });

  Object.defineProperty(proto, 'readObjectsForClasses', {
    configurable: true,
    writable: true,
    value: function readObjectsForClasses(classArray) {
      const raw = nativeReadObjects.call(this, classArray);
      if (raw === null || raw === undefined) return null;
      return raw.map((entry) => {
        if (!Array.isArray(entry)) return entry;
        if (entry[0] === 's') return entry[1];
        if (entry[0] === 'u') return new URL(entry[1]);
        if (entry[0] === 'i' && typeof globalThis.NSImage === 'function') {
          const bin = atob(entry[1]);
          const bytes = new Uint8Array(bin.length);
          for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
          return globalThis.NSImage.imageWithData(new Blob([bytes]));
        }
        return null;
      }).filter((x) => x !== null);
    },
  });
});
