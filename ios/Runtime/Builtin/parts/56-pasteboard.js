// Thin JS wrapper for UIPasteboard URL validation, tagged items/values serialization, and pattern
// detection async resolution. Native class & properties live in NacrePasteboardGen.mm /
// NacrePasteboardBridge.mm.
//
// This is one part of the built-in script: the whole file is a single function expression. The
// runtime compiles and runs the parts in file-name order, then calls each resulting function once
// with the shared ctx.
(function (ctx) {
  'use strict';

  const {
    DOMException,
    Event,
    defineEventClass,
    describeValue,
    extendNativePrototype,
    nativeCallAsync,
    toBoolean,
    toInteger,
    toText,
  } = ctx;

  defineEventClass('UIPasteboardChangeEvent', Event, {
    typesAdded: ['frozenArray', () => Object.freeze([])],
    typesRemoved: ['frozenArray', () => Object.freeze([])],
  });

  function optionsOf(options) { return options == null ? {} : options; }

  function isIterableObject(value) {
    return value !== null && typeof value === 'object' && typeof value[Symbol.iterator] === 'function';
  }

  function urlText(value, what) {
    if (value instanceof URL) return value.href;
    const text = toText(value);
    try {
      return new URL(text).href;
    } catch (e) {
      throw new TypeError(what + ': ' + JSON.stringify(text) + ' is not a valid absolute URL');
    }
  }

  function itemSetArg(value, what) {
    if (value == null) return null;
    if (!isIterableObject(value)) {
      throw new TypeError(what + ' must be an array of item indexes or null, got ' +
                          describeValue(value));
    }
    return Array.from(value, (item, i) => toInteger(item, what + '[' + i + ']'));
  }

  const dateTime = Date.prototype.getTime;
  function isDate(value) {
    try {
      dateTime.call(value);
      return true;
    } catch (e) {
      return false;
    }
  }
  function dateArg(value, what) {
    if (!isDate(value)) throw new TypeError(what + ' must be a Date, got ' + describeValue(value));
    const ms = dateTime.call(value);
    if (!Number.isFinite(ms)) throw new TypeError(what + ' must be a valid Date, got an invalid one');
    return ms;
  }

  function requiredType(options, what) {
    const type = optionsOf(options).forPasteboardType;
    if (type === undefined) throw new TypeError(what + ': options.forPasteboardType is required');
    return toText(type);
  }

  function patternList(value, what) {
    if (!isIterableObject(value)) {
      throw new TypeError(what + ': patterns must be an array of pattern names, got ' +
                          describeValue(value));
    }
    return Array.from(value);
  }

  function setMember(target, key, value) {
    Object.defineProperty(target, key, { value, writable: true, enumerable: true, configurable: true });
  }

  function memberPath(at, key) {
    return /^[A-Za-z_$][\w$]*$/.test(key) ? at + '.' + key : at + '[' + JSON.stringify(key) + ']';
  }

  const ALLOWED = 'a pasteboard holds strings, finite numbers, booleans, Dates, Blobs, and arrays ' +
                  'and plain objects of those';

  function fail(at, why) {
    throw new DOMException(at + ': ' + why, 'DataCloneError');
  }

  function encodeValue(value, at, top, slots, ancestors) {
    switch (typeof value) {
      case 'string':
        if (!value.isWellFormed()) fail(at, 'strings with an unpaired surrogate cannot be put on the pasteboard');
        return ['s', value];
      case 'number':
        if (!Number.isFinite(value)) fail(at, 'NaN and Infinity cannot be put on the pasteboard');
        return ['n', value];
      case 'boolean':
        return ['b', value];
      case 'object':
        break;
      default:
        fail(at, typeof value + ' cannot be put on the pasteboard; ' + ALLOWED);
    }
    if (value === null) fail(at, 'null cannot be put on the pasteboard; ' + ALLOWED);
    if (value instanceof Blob) {
      slots.objects.push(value);
      return ['o', slots.base + slots.objects.length - 1];
    }
    if (isDate(value)) {
      const ms = dateTime.call(value);
      if (!Number.isFinite(ms)) fail(at, 'an invalid Date cannot be put on the pasteboard');
      return ['d', ms];
    }
    if (value instanceof URL) {
      if (!top) fail(at, 'a URL can only be the whole value of a type, not nested in it');
      return ['u', value.href];
    }
    if (value instanceof UIImage || value instanceof UIColor || value instanceof NSAttributedString) {
      const kind = value instanceof UIImage ? 'a UIImage' : value instanceof UIColor ? 'a UIColor'
                                                          : 'an NSAttributedString';
      if (top !== 'item') {
        fail(at, kind + (top ? ' cannot be set with setValue; put it in an item'
                             : ' can only be the whole value of a type, not nested in it'));
      }
      slots.objects.push(value);
      return ['o', slots.base + slots.objects.length - 1];
    }
    const isArray = Array.isArray(value);
    if (!isArray) {
      const proto = Object.getPrototypeOf(value);
      if (proto !== Object.prototype && proto !== null) {
        const name = (value.constructor && value.constructor.name) || 'an object that is not a plain object';
        fail(at, 'only plain objects can be put on the pasteboard, got ' + name);
      }
    }
    if (ancestors.has(value)) fail(at, 'circular structures cannot be put on the pasteboard');
    ancestors.add(value);
    let tree;
    if (isArray) {
      const list = [];
      for (let i = 0; i < value.length; i++) {
        const element = value[i];
        if (element === undefined) fail(at + '[' + i + ']', 'undefined cannot be put on the pasteboard; ' + ALLOWED);
        list.push(encodeValue(element, at + '[' + i + ']', false, slots, ancestors));
      }
      tree = ['a', list];
    } else {
      const map = {};
      for (const key of Object.keys(value)) {
        if (!key.isWellFormed()) fail(at, 'strings with an unpaired surrogate cannot be put on the pasteboard');
        const member = value[key];
        if (member === undefined) continue;
        setMember(map, key, encodeValue(member, memberPath(at, key), false, slots, ancestors));
      }
      tree = ['m', map];
    }
    ancestors.delete(value);
    return tree;
  }

  function encodeItems(items, slots) {
    if (!isIterableObject(items)) {
      throw new TypeError('items must be an array of objects whose keys are types, got ' +
                          describeValue(items));
    }
    return Array.from(items, (item, i) => {
      const at = 'items[' + i + ']';
      if (item === null || typeof item !== 'object') {
        throw new TypeError(at + ' must be an object whose keys are types, got ' + describeValue(item));
      }
      const tree = {};
      for (const type of Object.keys(item)) {
        const value = item[type];
        if (value === undefined) continue;
        if (type === '') throw new TypeError(at + ': a type cannot be an empty string');
        const path = at + '[' + JSON.stringify(type) + ']';
        if (!type.isWellFormed()) fail(path, 'strings with an unpaired surrogate cannot be put on the pasteboard');
        setMember(tree, type, encodeValue(value, path, 'item', slots, new Set()));
      }
      return tree;
    });
  }

  const SKIP = Symbol('skip');

  function decodeTree(tree, objects) {
    switch (tree[0]) {
      case 's':
      case 'b':
        return tree[1];
      case 'n':
        return typeof tree[1] === 'number' ? tree[1] : Number(tree[1]);
      case 'd':
        return new Date(tree[1]);
      case 'u':
        try {
          return new URL(tree[1]);
        } catch (e) {
          console.warn('[Nacre] the pasteboard holds a URL that URL cannot parse, read as a string: ' +
                       JSON.stringify(tree[1]));
          return tree[1];
        }
      case 'o':
        return objects[tree[1]];
      case 'z':
        return null;
      case 'a':
        return tree[1].map((element) => {
          const value = decodeTree(element, objects);
          return value === SKIP ? null : value;
        });
      case 'm': {
        const out = {};
        for (const key of Object.keys(tree[1])) {
          const value = decodeTree(tree[1][key], objects);
          if (value !== SKIP) setMember(out, key, value);
        }
        return out;
      }
      default:
        console.warn('[Nacre] the pasteboard holds a value of class ' + tree[1] +
                     ', which has no JS counterpart; left out');
        return SKIP;
    }
  }

  const PB = globalThis.UIPasteboard;
  const proto = PB.prototype;
  const urlDesc = Object.getOwnPropertyDescriptor(proto, 'URL');
  const urlsDesc = Object.getOwnPropertyDescriptor(proto, 'URLs');

  const nativeTakeStash = proto.__takeStash;
  const nativeItemsGet = proto.__itemsGet;
  const nativeItemsSet = proto.__itemsSet;
  const nativeSetItemsWithOptions = proto.__setItemsWithOptions;
  const nativeAddItems = proto.__addItems;
  const nativeSetValue = proto.__setValue;
  const nativeValueForType = proto.__valueForPasteboardType;
  const nativeValuesForType = proto.__valuesForPasteboardType;
  const nativeDataForTypeOne = proto.__dataForPasteboardTypeOne;
  const nativeDataForTypeSet = proto.__dataForPasteboardTypeSet;
  const nativeContains = proto.__containsPasteboardTypes;
  const nativeContainsInSet = proto.__containsPasteboardTypesInSet;
  const nativeCheckPatterns = proto.__checkPatterns;

  for (const k of [
    '__takeStash', '__itemsGet', '__itemsSet', '__setItemsWithOptions', '__addItems',
    '__setValue', '__valueForPasteboardType', '__valuesForPasteboardType',
    '__dataForPasteboardTypeOne', '__dataForPasteboardTypeSet',
    '__containsPasteboardTypes', '__containsPasteboardTypesInSet', '__checkPatterns',
  ]) {
    delete proto[k];
  }

  function decodeRead(pasteboard, result) {
    const objects = result.stash === null ? [] : nativeTakeStash.call(pasteboard, result.stash);
    const value = decodeTree(result.tree, objects);
    return value === SKIP ? null : value;
  }

  extendNativePrototype(PB, class {
    get URL() { return urlDesc.get.call(this); }
    set URL(value) { urlDesc.set.call(this, value == null ? null : urlText(value, 'URL')); }
    get URLs() { return urlsDesc.get.call(this); }
    set URLs(value) {
      if (value == null) {
        urlsDesc.set.call(this, null);
        return;
      }
      if (!isIterableObject(value)) {
        throw new TypeError('URLs must be an array of URLs or null, got ' + describeValue(value));
      }
      urlsDesc.set.call(this, Array.from(value, (item, i) => urlText(item, 'URLs[' + i + ']')));
    }

    get items() { return decodeRead(this, nativeItemsGet.call(this)); }
    set items(value) {
      const slots = { base: 0, objects: [] };
      const tree = encodeItems(value, slots);
      nativeItemsSet.call(this, tree, ...slots.objects);
    }
    setItems(items, options) {
      const o = optionsOf(options);
      const expiration = o.expirationDate == null ? null
        : dateArg(o.expirationDate, 'setItems: options.expirationDate');
      const slots = { base: 0, objects: [] };
      const tree = encodeItems(items, slots);
      nativeSetItemsWithOptions.call(this, tree, expiration, toBoolean(o.localOnly), ...slots.objects);
    }
    addItems(items) {
      const slots = { base: 0, objects: [] };
      const tree = encodeItems(items, slots);
      nativeAddItems.call(this, tree, ...slots.objects);
    }
    setValue(value, options) {
      const type = requiredType(options, 'setValue');
      const slots = { base: 0, objects: [] };
      const tree = encodeValue(value, 'setValue: value', 'value', slots, new Set());
      nativeSetValue.call(this, tree, type, ...slots.objects);
    }
    valueForPasteboardType(type) {
      return decodeRead(this, nativeValueForType.call(this, toText(type)));
    }
    valuesForPasteboardType(type, options) {
      const set = itemSetArg(optionsOf(options).inItemSet, 'valuesForPasteboardType: inItemSet');
      return decodeRead(this, nativeValuesForType.call(this, toText(type), set));
    }
    dataForPasteboardType(type, options) {
      const inItemSet = optionsOf(options).inItemSet;
      if (inItemSet === undefined) return nativeDataForTypeOne.call(this, toText(type));
      const set = itemSetArg(inItemSet, 'dataForPasteboardType: inItemSet');
      return decodeRead(this, nativeDataForTypeSet.call(this, toText(type), set));
    }
    containsPasteboardTypes(types, options) {
      const inItemSet = optionsOf(options).inItemSet;
      if (inItemSet === undefined) return nativeContains.call(this, types);
      const set = itemSetArg(inItemSet, 'containsPasteboardTypes: inItemSet');
      return nativeContainsInSet.call(this, types, set);
    }
    detectPatternsForPatterns(patterns, options) {
      const list = patternList(patterns, 'detectPatternsForPatterns');
      const inItemSet = optionsOf(options).inItemSet;
      const set = inItemSet === undefined ? null
        : itemSetArg(inItemSet, 'detectPatternsForPatterns: inItemSet');
      nativeCheckPatterns.call(this, list, set);
      return inItemSet === undefined
        ? nativeCallAsync(this, 'detectPatternsForPatterns:', [list])
        : nativeCallAsync(this, 'detectPatternsForPatterns:inItemSet:', [list, set]);
    }
    detectValuesForPatterns(patterns, options) {
      const list = patternList(patterns, 'detectValuesForPatterns');
      const inItemSet = optionsOf(options).inItemSet;
      const set = inItemSet === undefined ? null
        : itemSetArg(inItemSet, 'detectValuesForPatterns: inItemSet');
      nativeCheckPatterns.call(this, list, set);
      const pending = inItemSet === undefined
        ? nativeCallAsync(this, 'detectValuesForPatterns:', [list])
        : nativeCallAsync(this, 'detectValuesForPatterns:inItemSet:', [list, set]);
      return pending.then((result) => decodeRead(this, result));
    }
  });
})
