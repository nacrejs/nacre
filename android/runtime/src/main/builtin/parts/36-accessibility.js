// Accessibility semantics on View, AccessibilityDelegate node/actions, and application.accessibilityManager.
(function (ctx) {
  'use strict';

  const {
    Application,
    Event,
    application,
    define,
    defineEventClass,
    describeValue,
    nativeCallObject,
    toInteger,
    toText,
    toTextOrNull,
  } = ctx;

  const { AccessibilityManager, Build, View } = globalThis;
  const sdkInt = Build && Build.VERSION ? Build.VERSION.SDK_INT : 30;
  const hasItemTitles = sdkInt >= 33;
  const hasScrollInDirection = sdkInt >= 34;
  const hasCollectionCounts = sdkInt >= 35;
  const hasScrollAmount = sdkInt >= 35;
  const hasExpanded = sdkInt >= 36;

  const ROLES = new Set([
    'none', 'button', 'togglebutton', 'checkbox', 'radio', 'switch', 'img', 'textbox',
    'slider', 'progressbar', 'combobox', 'spinbutton', 'list', 'grid', 'tablist',
    'pager', 'scrollview', 'horizontalscrollview',
  ]);
  const RANGE_TYPES = new Set(['int', 'float', 'percent']);
  if (hasExpanded) RANGE_TYPES.add('indeterminate');
  const SELECTION_MODES = new Set(['none', 'single', 'multiple']);
  const SORT_DIRECTIONS = new Set(['none', 'ascending', 'descending', 'other']);
  const GRANULARITIES = new Set(['character', 'word', 'line', 'paragraph', 'page']);
  const DIRECTIONS = new Set(['backward', 'forward', 'left', 'up', 'right', 'down']);
  const CONTENTS = new Set(['icons', 'text', 'controls']);
  const ACTIONS = new Set([
    'accessibilityFocus', 'clearAccessibilityFocus', 'clearFocus', 'clearSelection', 'click',
    'collapse', 'contextClick', 'copy', 'cut', 'dismiss', 'expand', 'focus', 'hideTooltip',
    'imeEnter', 'longClick', 'moveWindow', 'nextAtMovementGranularity', 'nextHtmlElement',
    'pageDown', 'pageLeft', 'pageRight', 'pageUp', 'paste', 'pressAndHold',
    'previousAtMovementGranularity', 'previousHtmlElement', 'scrollBackward', 'scrollDown',
    'scrollForward', 'scrollLeft', 'scrollRight', 'scrollToPosition', 'scrollUp', 'select',
    'setProgress', 'setSelection', 'setText', 'showOnScreen', 'showTooltip',
  ]);
  if (sdkInt >= 32) {
    ACTIONS.add('dragStart');
    ACTIONS.add('dragDrop');
    ACTIONS.add('dragCancel');
  }
  if (sdkInt >= 33) ACTIONS.add('showTextSuggestions');
  if (hasScrollInDirection) ACTIONS.add('scrollInDirection');

  const isObject = (v) => v !== null && (typeof v === 'object' || typeof v === 'function');

  function warnIgnored(message) {
    console.warn('[Nacre] ' + message + ', ignored');
  }

  function toFinite(v, what) {
    const n = Number(v);
    if (!Number.isFinite(n)) throw new TypeError(what + ': expected a finite number, got ' + describeValue(v));
    return n;
  }

  function toCount(v, what, fallback) {
    if (v == null) return fallback;
    const n = toInteger(v, what) + 0;
    if (n < 0) throw new RangeError(what + ': ' + n + ' is negative');
    return n;
  }

  function enumArg(set, v, what) {
    const s = toText(v);
    if (!set.has(s)) throw new TypeError(what + ': invalid value ' + JSON.stringify(s));
    return s;
  }

  // ---- AccessibilityManager singleton ----

  let cachedManager = null;
  if (typeof Application === 'function') {
    Object.defineProperty(Application.prototype, 'accessibilityManager', {
      get() {
        if (cachedManager === null) {
          cachedManager = nativeCallObject(this, 'accessibilityManager', []);
        }
        return cachedManager;
      },
      enumerable: true,
      configurable: true,
    });
  }

  if (typeof AccessibilityManager === 'function') {
    const origTimeout = AccessibilityManager.prototype.getRecommendedTimeoutMillis;
    define(AccessibilityManager.prototype, 'getRecommendedTimeoutMillis', function getRecommendedTimeoutMillis(originalTimeout, uiContentFlags) {
      if (arguments.length < 2) {
        throw new TypeError('getRecommendedTimeoutMillis: 2 arguments required, but only ' + arguments.length + ' present');
      }
      const ms = toInteger(originalTimeout, 'getRecommendedTimeoutMillis: originalTimeout');
      if (ms < 0 || ms > 2147483647) {
        throw new RangeError('getRecommendedTimeoutMillis: originalTimeout must be between 0 and 2147483647, got ' + ms);
      }
      if (!isObject(uiContentFlags) || typeof uiContentFlags[Symbol.iterator] !== 'function') {
        throw new TypeError('getRecommendedTimeoutMillis: uiContentFlags must be an array of content names, got ' +
                            describeValue(uiContentFlags));
      }
      const flags = Array.from(uiContentFlags, (n) => enumArg(CONTENTS, n, 'getRecommendedTimeoutMillis'));
      return origTimeout.call(this, ms, flags);
    });
  }

  // ---- AccessibilityActionEvent ----

  function frozenArguments(v, what) {
    if (v === null) return null;
    if (!isObject(v)) throw new TypeError(what + ' must be an object or null, got ' + describeValue(v));
    return Object.freeze(Object.assign({}, v));
  }

  defineEventClass('AccessibilityActionEvent', Event, {
    action: ['string?', null],
    custom: ['string?', null],
    arguments: [frozenArguments, null],
  }, {
    check(o, ctorName) {
      const hasAction = o.action != null;
      const hasCustom = o.custom != null;
      if (hasAction && hasCustom) {
        throw new TypeError("Failed to construct '" + ctorName + "': give either init.action or init.custom, not both");
      }
      if (!hasAction && !hasCustom) {
        throw new TypeError("Failed to construct '" + ctorName + "': init.action or init.custom is required");
      }
    },
  });

  // ---- View accessibility extensions ----

  if (typeof View !== 'function') return;

  const vp = View.prototype;
  const hasSortDirection = typeof View._hasSortDirection === 'function' ? View._hasSortDirection() : false;
  delete View._hasSortDirection;

  const roleDesc = Object.getOwnPropertyDescriptor(vp, 'accessibilityRole');
  const checkedJsonDesc = Object.getOwnPropertyDescriptor(vp, '_accessibilityCheckedJson');
  const actionsJsonDesc = Object.getOwnPropertyDescriptor(vp, '_accessibilityActionsJson');
  const rangeJsonDesc = Object.getOwnPropertyDescriptor(vp, '_accessibilityRangeInfoJson');
  const expandedJsonDesc = hasExpanded ? Object.getOwnPropertyDescriptor(vp, '_accessibilityExpandedJson') : null;
  const collJsonDesc = Object.getOwnPropertyDescriptor(vp, '_accessibilityCollectionInfoJson');
  const itemJsonDesc = Object.getOwnPropertyDescriptor(vp, '_accessibilityCollectionItemInfoJson');
  const performRaw = vp._performAccessibilityAction;
  delete vp._accessibilityCheckedJson;
  delete vp._accessibilityActionsJson;
  delete vp._accessibilityRangeInfoJson;
  if (hasExpanded) delete vp._accessibilityExpandedJson;
  delete vp._accessibilityCollectionInfoJson;
  delete vp._accessibilityCollectionItemInfoJson;
  delete vp._performAccessibilityAction;

  Object.defineProperty(vp, 'accessibilityRole', {
    get() { return roleDesc.get.call(this); },
    set(value) {
      if (value == null) {
        roleDesc.set.call(this, null);
        return;
      }
      const s = typeof value === 'string' ? value : String(value);
      if (!ROLES.has(s)) {
        warnIgnored('accessibilityRole: unknown role ' + describeValue(value));
        return;
      }
      roleDesc.set.call(this, s);
    },
    enumerable: true,
    configurable: true,
  });

  Object.defineProperty(vp, 'accessibilityChecked', {
    get() { return JSON.parse(checkedJsonDesc.get.call(this)); },
    set(value) {
      let json;
      if (value == null) {
        json = 'null';
      } else if (typeof value === 'string') {
        if (value !== 'partial') {
          warnIgnored('accessibilityChecked: expected true, false, "partial" or null, got ' + describeValue(value));
          return;
        }
        if (!hasExpanded) {
          warnIgnored('accessibilityChecked: "partial" needs Android 16 or later');
          return;
        }
        json = '"partial"';
      } else {
        json = Boolean(value) ? 'true' : 'false';
      }
      checkedJsonDesc.set.call(this, json);
    },
    enumerable: true,
    configurable: true,
  });

  Object.defineProperty(vp, 'accessibilityActions', {
    get() {
      const list = JSON.parse(actionsJsonDesc.get.call(this));
      return Object.freeze(list.map((item) => Object.freeze(item)));
    },
    set(value) {
      const what = 'accessibilityActions';
      if (!isObject(value) || typeof value[Symbol.iterator] !== 'function') {
        throw new TypeError(what + ': expected an iterable of actions, got ' + describeValue(value));
      }
      const items = Array.from(value);
      const actionsSeen = new Set();
      const customsSeen = new Set();
      const specs = [];
      for (let i = 0; i < items.length; i++) {
        const item = items[i];
        const at = what + '[' + i + ']';
        if (!isObject(item)) {
          throw new TypeError(at + ': expected an object { action, label } or { custom, label }, got ' + describeValue(item));
        }
        const { action, custom, label } = item;
        const remove = Boolean(item.remove);
        if (action !== undefined && custom !== undefined) {
          throw new TypeError(at + ': give either action or custom, not both');
        }
        if (action !== undefined) {
          const name = toText(action);
          if (!ACTIONS.has(name)) {
            warnIgnored(at + '.action: unknown action ' + describeValue(action));
            return;
          }
          if (actionsSeen.has(name)) throw new TypeError(at + ': action ' + JSON.stringify(name) + ' is already in the list');
          actionsSeen.add(name);
          if (remove) {
            if (label != null) throw new TypeError(at + ': a removed action takes no label');
            specs.push({ kind: 'remove', action: name });
          } else {
            specs.push({ kind: 'action', action: name, label: toTextOrNull(label) });
          }
        } else if (custom !== undefined) {
          if (remove) throw new TypeError(at + ': only standard actions can be removed');
          const name = toText(custom);
          if (name === '') throw new TypeError(at + ': custom must not be empty');
          const text = toText(label);
          if (text === '') throw new TypeError(at + ': custom action ' + JSON.stringify(name) + ' needs a label');
          if (customsSeen.has(name)) {
            throw new TypeError(at + ': custom action ' + JSON.stringify(name) + ' is already in the list');
          }
          customsSeen.add(name);
          specs.push({ kind: 'custom', custom: name, label: text });
        } else {
          throw new TypeError(at + ': give either action or custom');
        }
      }
      actionsJsonDesc.set.call(this, JSON.stringify(specs));
    },
    enumerable: true,
    configurable: true,
  });

  Object.defineProperty(vp, 'accessibilityRangeInfo', {
    get() {
      const r = JSON.parse(rangeJsonDesc.get.call(this));
      return r === null ? null : Object.freeze(r);
    },
    set(value) {
      const what = 'accessibilityRangeInfo';
      if (value == null) {
        rangeJsonDesc.set.call(this, 'null');
        return;
      }
      if (!isObject(value)) {
        throw new TypeError(what + ': expected an object like { type, min, max, current } or null, got ' + describeValue(value));
      }
      if (value.type === undefined) throw new TypeError(what + ': type is required');
      const type = toText(value.type);
      if (!RANGE_TYPES.has(type)) {
        warnIgnored(what + '.type: unknown range type ' + describeValue(value.type));
        return;
      }
      if (type === 'indeterminate') {
        if (value.min != null || value.max != null || value.current != null) {
          throw new TypeError(what + ': an indeterminate range takes no min, max or current');
        }
        rangeJsonDesc.set.call(this, JSON.stringify({ type }));
        return;
      }
      const min = value.min == null ? null : toFinite(value.min, what + '.min');
      const max = value.max == null ? null : toFinite(value.max, what + '.max');
      if (value.current == null) throw new TypeError(what + ': current is required');
      const current = toFinite(value.current, what + '.current');
      if (min !== null && max !== null && min > max) {
        throw new RangeError(what + ': min ' + min + ' is greater than max ' + max);
      }
      if ((min !== null && current < min) || (max !== null && current > max)) {
        throw new RangeError(what + ': current ' + current + ' is outside min ' + min + ' and max ' + max);
      }
      rangeJsonDesc.set.call(this, JSON.stringify({ type, min, max, current }));
    },
    enumerable: true,
    configurable: true,
  });

  if (hasExpanded) {
    Object.defineProperty(vp, 'accessibilityExpanded', {
      get() { return JSON.parse(expandedJsonDesc.get.call(this)); },
      set(value) {
        let json;
        if (value == null) {
          json = 'null';
        } else if (typeof value === 'string') {
          if (value !== 'partial') {
            warnIgnored('accessibilityExpanded: expected true, false, "partial" or null, got ' + describeValue(value));
            return;
          }
          json = '"partial"';
        } else {
          json = Boolean(value) ? 'true' : 'false';
        }
        expandedJsonDesc.set.call(this, json);
      },
      enumerable: true,
      configurable: true,
    });
  }

  Object.defineProperty(vp, 'accessibilityCollectionInfo', {
    get() {
      const c = JSON.parse(collJsonDesc.get.call(this));
      return c === null ? null : Object.freeze(c);
    },
    set(value) {
      const what = 'accessibilityCollectionInfo';
      if (value == null) {
        collJsonDesc.set.call(this, 'null');
        return;
      }
      if (!isObject(value)) throw new TypeError(what + ': expected an object or null, got ' + describeValue(value));
      const rowCount = toCount(value.rowCount, what + '.rowCount', null);
      const columnCount = toCount(value.columnCount, what + '.columnCount', null);
      const isHierarchical = Boolean(value.isHierarchical);
      const selectionMode = value.selectionMode === undefined ? 'none' : toText(value.selectionMode);
      if (!SELECTION_MODES.has(selectionMode)) {
        warnIgnored(what + '.selectionMode: unknown selectionMode ' + describeValue(value.selectionMode));
        return;
      }
      const out = { rowCount, columnCount, isHierarchical, selectionMode };
      if (hasCollectionCounts) {
        out.itemCount = toCount(value.itemCount, what + '.itemCount', null);
        out.importantForAccessibilityItemCount =
          toCount(value.importantForAccessibilityItemCount, what + '.importantForAccessibilityItemCount', null);
      }
      collJsonDesc.set.call(this, JSON.stringify(out));
    },
    enumerable: true,
    configurable: true,
  });

  Object.defineProperty(vp, 'accessibilityCollectionItemInfo', {
    get() {
      const item = JSON.parse(itemJsonDesc.get.call(this));
      return item === null ? null : Object.freeze(item);
    },
    set(value) {
      const what = 'accessibilityCollectionItemInfo';
      if (value == null) {
        itemJsonDesc.set.call(this, 'null');
        return;
      }
      if (!isObject(value)) throw new TypeError(what + ': expected an object or null, got ' + describeValue(value));
      const span = (x, key) => {
        if (x == null) return 1;
        const n = toInteger(x, what + '.' + key);
        if (n < 1) throw new RangeError(what + '.' + key + ': ' + n + ' is less than 1');
        return n;
      };
      const out = {
        rowIndex: toCount(value.rowIndex, what + '.rowIndex', 0),
        rowSpan: span(value.rowSpan, 'rowSpan'),
        columnIndex: toCount(value.columnIndex, what + '.columnIndex', 0),
        columnSpan: span(value.columnSpan, 'columnSpan'),
      };
      if (hasItemTitles) {
        out.rowTitle = toTextOrNull(value.rowTitle);
        out.columnTitle = toTextOrNull(value.columnTitle);
      }
      if (hasSortDirection) {
        const sort = value.sortDirection === undefined ? 'none' : toText(value.sortDirection);
        if (!SORT_DIRECTIONS.has(sort)) {
          warnIgnored(what + '.sortDirection: unknown sortDirection ' + describeValue(value.sortDirection));
          return;
        }
        out.sortDirection = sort;
      }
      itemJsonDesc.set.call(this, JSON.stringify(out));
    },
    enumerable: true,
    configurable: true,
  });

  const P = 'performAccessibilityAction: arguments.';
  function required(a, key, action) {
    if (a[key] === undefined) throw new TypeError(P + key + ' is required for ' + JSON.stringify(action));
    return a[key];
  }
  const argumentsOf = {
    setText: (a) => ({ text: toText(required(a, 'text', 'setText')) }),
    setSelection(a) {
      if ((a.start == null) !== (a.end == null)) {
        throw new TypeError(P + 'start and arguments.end are both given or both left out');
      }
      if (a.start == null) return { start: null, end: null };
      const start = toInteger(a.start, P + 'start');
      const end = toInteger(a.end, P + 'end');
      if (start < 0 || end < 0) {
        throw new RangeError('performAccessibilityAction: ' + start + ', ' + end + ' has a negative index');
      }
      if (start > end) throw new RangeError('performAccessibilityAction: start ' + start + ' is after end ' + end);
      return { start, end };
    },
    setProgress: (a) => ({ value: toFinite(required(a, 'value', 'setProgress'), P + 'value') }),
    scrollToPosition(a) {
      if (a.row == null) required({}, 'row', 'scrollToPosition');
      return { row: toCount(a.row, P + 'row', null), column: toCount(a.column, P + 'column', null) };
    },
    moveWindow: (a) => ({
      x: toFinite(required(a, 'x', 'moveWindow'), P + 'x'),
      y: toFinite(required(a, 'y', 'moveWindow'), P + 'y'),
    }),
    nextHtmlElement: (a) => ({ element: toText(required(a, 'element', 'nextHtmlElement')) }),
    previousHtmlElement: (a) => ({ element: toText(required(a, 'element', 'previousHtmlElement')) }),
    pressAndHold: (a) => ({ duration: toCount(a.duration, P + 'duration', null) }),
  };
  for (const action of ['nextAtMovementGranularity', 'previousAtMovementGranularity']) {
    argumentsOf[action] = (a) => ({
      granularity: enumArg(GRANULARITIES, required(a, 'granularity', action), P + 'granularity'),
      extendSelection: Boolean(a.extendSelection),
    });
  }
  if (hasScrollInDirection) {
    argumentsOf.scrollInDirection = (a) => ({
      direction: enumArg(DIRECTIONS, required(a, 'direction', 'scrollInDirection'), P + 'direction'),
    });
  }
  if (hasScrollAmount) {
    for (const action of ['scrollForward', 'scrollBackward', 'scrollUp', 'scrollDown', 'scrollLeft', 'scrollRight']) {
      argumentsOf[action] = (a) => {
        if (a.amount == null) return { amount: null };
        const amount = toFinite(a.amount, P + 'amount');
        if (amount < 0) throw new RangeError(P + 'amount: ' + amount + ' is negative');
        return { amount };
      };
    }
  }

  define(vp, 'performAccessibilityAction', function performAccessibilityAction(action, args) {
    if (arguments.length < 1) {
      throw new TypeError("Failed to execute 'performAccessibilityAction' on 'View': 1 argument required, but only 0 present.");
    }
    const name = enumArg(ACTIONS, action, 'performAccessibilityAction');
    if (args != null && !isObject(args)) {
      throw new TypeError('performAccessibilityAction: arguments: expected an object, got ' + describeValue(args));
    }
    const take = Object.prototype.hasOwnProperty.call(argumentsOf, name) ? argumentsOf[name] : undefined;
    const given = take === undefined ? null : take(args == null ? {} : args);
    return performRaw.call(this, name, given === null ? null : JSON.stringify(given));
  });
})
