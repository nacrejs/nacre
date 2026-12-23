// Text: on TextView, font size, color, typeface, alignment, line count, ellipsis, line height,
// letter spacing, selectability, font features and variable font axes, baseline-based height,
// auto-sizing, underline and strikethrough, text shadow, measurement; textAlignment on View; and
// Typeface. The native side is TextDomain.kt.
//
// This is one part of the built-in scripts: the whole file is a single function expression; the
// runtime compiles and runs the parts in file name order, and calls each resulting function once
// with the shared ctx.
//
// Following the general rules for binding classes:
// - Members on views are all registered states (ctx.defineViewState): what is written reads back,
//   colors, gravity and textAlignment included; while free they are only recorded in JS, and on
//   attach they are set on native in registration order. Those that read layout results (lineCount,
//   baseline, resolvedTextSize) are layout values and are null while free.
// - Each thing is said only once: font size is textSize plus fontScaling, line height is only
//   lineHeight, auto-sizing is combined into autoSize, the shadow into textShadow, and paintFlags
//   is split into isUnderlineText / isStrikeThruText.
// - Lengths on screen are dp. Font size, line height, first / last baseline and auto-sizing follow
//   fontScaling: when true they scale with the system font size (Java's sp, including the nonlinear
//   scaling from Android 14), when false they are plain dp.
// - A wrong type throws TypeError, out of range throws RangeError; a misspelled enum name, color or
//   variable font axis syntax logs a warning and leaves the value unchanged.
//
// The typeface-related fields depend on each other, and Java does not manage that for us: changing
// the typeface does not carry over variable font axes; changing the typeface or font size does not
// recompute line height and first / last baseline (both computed from the font metrics at the
// time); with auto-sizing on, Java ignores setTextSize. So on attach they are set in the order
// "typeface → axes → font size → line height → first / last baseline → auto-sizing", and when an
// earlier one changes while attached, the later ones that were written are set again. Members added
// to existing classes are added in this file, without changing 10-view.js.
(function (ctx) {
  'use strict';

  const {
    IGNORE,
    attachedNative,
    defineNativeClass,
    defineViewState,
    describeValue,
    enumNames,
    enumProperty,
    kView,
    nativeCall,
    nativeClassCallObject,
    nativeClassObject,
    nativeGet,
    nativeOnly,
    nativeSet,
    pageOf,
    parseColor,
    px,
    reapplyStates,
    requireInstance,
    toInteger,
    toText,
    toTextOrNull,
  } = ctx;

  const { View, TextView } = globalThis;

  // ---- Argument conversion: per Web IDL ----

  function toDouble(v, what) {
    const n = Number(v);
    if (!Number.isFinite(n)) throw new TypeError(what + ': expected a finite number, got ' + describeValue(v));
    return n;
  }
  function nonNegative(n, what) {
    if (n < 0) throw new RangeError(what + ': ' + n + ' is negative; expected 0 or more');
    return n;
  }
  // dp or null (null means not set, use the font's own)
  function lengthOrNull(v, what) {
    return v == null ? null : nonNegative(toDouble(v, what), what);
  }
  function isIterable(v) {
    return v !== null && typeof v === 'object' && typeof v[Symbol.iterator] === 'function';
  }
  function isObject(v) {
    return v !== null && (typeof v === 'object' || typeof v === 'function');
  }
  // Invalid write in a property position: log one warning, the value is unchanged
  function ignored(message) {
    console.warn('[Nacre] ' + message + ', ignored');
    return IGNORE;
  }
  // Color: CSS syntax; the written string is stored and parsed when set on native
  function colorState(v, what) {
    const text = toText(v);
    if (parseColor(text) === null) return ignored(what + ': ' + JSON.stringify(text) + ' is not a valid color');
    return text;
  }

  // Gravity: an array of names, at most one name per direction, plus the two clipping flags; names
  // that combine both directions, such as center and fill, are not accepted. The name table comes
  // from native at startup (Gravity.kt), with the same wording. The written array is stored (as a
  // frozen copy)
  function gravityState(v, what) {
    if (!isIterable(v)) throw new TypeError(what + ': expected an array of gravity names, got ' + describeValue(v));
    const names = Array.from(v, String);
    const horizontal = enumNames('gravityHorizontal');
    const vertical = enumNames('gravityVertical');
    const all = horizontal.concat(vertical, enumNames('gravityClip'));
    let h = null;
    let w = null;
    for (const name of names) {
      if (!all.includes(name)) {
        return ignored(what + ' has no value ' + JSON.stringify(name) + '; expected one of: ' + all.join(' / '));
      }
      if (horizontal.includes(name)) {
        if (h !== null && h !== name) {
          return ignored(what + ': ' + JSON.stringify(h) + ' and ' + JSON.stringify(name) +
                         ' are both horizontal; give at most one per direction');
        }
        h = name;
      }
      if (vertical.includes(name)) {
        if (w !== null && w !== name) {
          return ignored(what + ': ' + JSON.stringify(w) + ' and ' + JSON.stringify(name) +
                         ' are both vertical; give at most one per direction');
        }
        w = name;
      }
    }
    return Object.freeze(names);
  }

  // Variable font axes: CSS font-variation-settings syntax, comma-separated "'four-letter axis
  // name' number". Java throws on invalid syntax, so it is checked here first; the empty string
  // means not set
  const axisPattern = /^\s*(['"])([\x20-\x7e]{4})\1\s*[-+]?(\d+(\.\d*)?|\.\d+)([eE][-+]?\d+)?\s*$/;
  function variationState(v, what) {
    if (v == null) return null;
    const text = String(v);
    if (text.trim() !== '' && !text.split(',').every((part) => axisPattern.test(part))) {
      return ignored(what + ': ' + JSON.stringify(text) + ' is not a valid font-variation-settings value');
    }
    return text;
  }

  // Auto-sizing: null, { min, max, step } or { sizes } (dp, following fontScaling). Stores a
  // frozen copy
  function autoSizeState(v, what) {
    if (v == null) return null;
    if (!isObject(v)) {
      throw new TypeError(what + ': expected null, { min, max, step } or { sizes }, got ' + describeValue(v));
    }
    const hasSizes = v.sizes !== undefined;
    if (hasSizes && (v.min !== undefined || v.max !== undefined || v.step !== undefined)) {
      throw new TypeError(what + ': give either sizes or min, max and step, not both');
    }
    if (hasSizes) {
      if (!isIterable(v.sizes)) {
        throw new TypeError(what + '.sizes: expected an array of numbers, got ' + describeValue(v.sizes));
      }
      const sizes = Array.from(v.sizes, (n) => toDouble(n, what + '.sizes'));
      if (sizes.length === 0) throw new RangeError(what + '.sizes: expected at least one size');
      for (const n of sizes) {
        if (n <= 0) throw new RangeError(what + '.sizes: ' + n + ' is not greater than 0');
      }
      return Object.freeze({ sizes: Object.freeze(sizes) });
    }
    for (const key of ['min', 'max', 'step']) {
      if (v[key] === undefined) {
        throw new TypeError(what + ': required member ' + key + ' is missing; expected { min, max, step } or { sizes }');
      }
    }
    const min = toDouble(v.min, what + '.min');
    const max = toDouble(v.max, what + '.max');
    const step = toDouble(v.step, what + '.step');
    if (min <= 0) throw new RangeError(what + '.min: ' + min + ' is not greater than 0');
    if (max <= min) throw new RangeError(what + '.max: ' + max + ' is not greater than min (' + min + ')');
    if (step <= 0) throw new RangeError(what + '.step: ' + step + ' is not greater than 0');
    return Object.freeze({ min, max, step });
  }

  // Text shadow: null or { radius, dx, dy, color } (dp, color in CSS syntax). Stores a frozen copy
  function shadowState(v, what) {
    if (v == null) return null;
    if (!isObject(v)) throw new TypeError(what + ': expected null or { radius, dx, dy, color }, got ' + describeValue(v));
    for (const key of ['radius', 'dx', 'dy', 'color']) {
      if (v[key] === undefined) {
        throw new TypeError(what + ': required member ' + key + ' is missing; expected { radius, dx, dy, color }');
      }
    }
    const radius = nonNegative(toDouble(v.radius, what + '.radius'), what + '.radius');
    const dx = toDouble(v.dx, what + '.dx');
    const dy = toDouble(v.dy, what + '.dy');
    const color = toText(v.color);
    if (parseColor(color) === null) return ignored(what + '.color: ' + JSON.stringify(color) + ' is not a valid color');
    return Object.freeze({ radius, dx, dy, color });
  }

  // options object: null and undefined are treated as empty
  function optionsOf(v, where) {
    if (v == null) return {};
    if (!isObject(v)) throw new TypeError("Failed to execute '" + where + "': parameter 2 is not of type 'object'.");
    return v;
  }

  // ---- Typeface ----

  // Typeface. A value object: it has a native object as soon as it is created, with no free /
  // attached distinction, and is immutable. Cannot be new'ed (Java has no public constructor
  // either); obtained through the static constants and factory methods
  class Typeface {
    constructor() {
      nativeOnly(new.target);
    }

    static get DEFAULT() { return nativeClassObject('Typeface', 'DEFAULT'); }
    static get SANS_SERIF() { return nativeClassObject('Typeface', 'SANS_SERIF'); }
    static get SERIF() { return nativeClassObject('Typeface', 'SERIF'); }
    static get MONOSPACE() { return nativeClassObject('Typeface', 'MONOSPACE'); }

    // family is a Typeface, or the name of a font family ('serif', 'monospace'…; null is the
    // default family). options: weight is a 1–1000 weight, italic is italic; whatever is missing
    // follows family itself, and with neither given it is family
    static create(family, options) {
      if (arguments.length < 1) {
        throw new TypeError("Failed to execute 'create' on 'Typeface': 1 argument required, but only 0 present.");
      }
      const o = optionsOf(options, 'create');
      const weight = o.weight === undefined ? null : toInteger(o.weight, 'create');
      if (weight !== null && (weight < 1 || weight > 1000)) {
        throw new RangeError("Failed to execute 'create' on 'Typeface': weight " + weight + ' is out of range [1, 1000]');
      }
      const italic = o.italic === undefined ? null : Boolean(o.italic);
      if (family instanceof Typeface) {
        requireInstance(family, Typeface, 'create');
        return nativeClassCallObject('Typeface', 'create', [family, weight, italic]);
      }
      return nativeClassCallObject('Typeface', 'create', [family == null ? null : String(family), weight, italic]);
    }

    // Reads a font file (.ttf, .otf) from the project's assets/. Synchronous, as in Java. The path
    // is relative to assets/; if it is not found, Java throws
    static createFromAsset(path) {
      if (arguments.length < 1) {
        throw new TypeError("Failed to execute 'createFromAsset' on 'Typeface': 1 argument required, but only 0 present.");
      }
      return nativeClassCallObject('Typeface', 'createFromAsset', [toText(path)]);
    }

    get weight() { return nativeGet(this, 'weight'); }
    get isItalic() { return nativeGet(this, 'isItalic'); }
  }
  defineNativeClass('Typeface', Typeface);

  // ---- Set on native: the typeface fields ----

  // The typeface and the variable font axes are always set together (native first clears the
  // previous axes, switches back to this typeface, then sets the axes)
  function setFont(standIn, view) {
    nativeCall(standIn, '@font', [view.typeface, view.fontVariationSettings]);
  }
  function setTextSize(standIn, view) {
    nativeCall(standIn, '@textSize', [view.textSize, view.fontScaling]);
  }
  function setLineHeight(standIn, view) {
    nativeCall(standIn, '@lineHeight', [view.lineHeight, view.fontScaling]);
  }
  // First / last baseline are implemented by changing the top and bottom padding: a side that is
  // written overrides paddingTop / paddingBottom, a null side uses the JS padding
  function setBaselines(standIn, page, view) {
    nativeCall(standIn, '@baselines', [view.firstBaselineToTopHeight, view.lastBaselineToBottomHeight,
      view.fontScaling, px(page, view.paddingTop), px(page, view.paddingBottom)]);
  }
  function hasBaselines(view) {
    return view.firstBaselineToTopHeight !== null || view.lastBaselineToBottomHeight !== null;
  }
  // Those computed from font metrics (line height, first / last baseline): set again, if written,
  // after the typeface or font size changes
  function refreshMetrics(standIn, page, view) {
    if (view.lineHeight !== null) setLineHeight(standIn, view);
    if (hasBaselines(view)) setBaselines(standIn, page, view);
  }
  function setAutoSize(standIn, view) {
    const a = view.autoSize;
    if (a === null) nativeCall(standIn, '@autoSize', [null]);
    else if (a.sizes !== undefined) nativeCall(standIn, '@autoSize', ['sizes', Array.from(a.sizes), view.fontScaling]);
    else nativeCall(standIn, '@autoSize', ['range', a.min, a.max, a.step, view.fontScaling]);
  }

  // ---- States on TextView ----
  //
  // order: basic text is 500. Typeface 510, axes 511, font size 520, line height 530, first / last
  // baseline 540, appearance 550, alignment 560, line count 570, selectability 580, auto-sizing
  // last (590: while it is on, Java ignores setTextSize)

  // Typeface: a Typeface, or null (the system default typeface). When never written it is
  // Typeface.DEFAULT (measured: that is the typeface of a newly created TextView)
  defineViewState(TextView, 'typeface', {
    order: 510,
    initial: Typeface.DEFAULT,
    convert: (v, what) => (v == null ? null : requireInstance(v, Typeface, what)),
    apply: (standIn, value, page, view) => {
      setFont(standIn, view);
      refreshMetrics(standIn, page, view);
    },
  });

  // Variable font axes, in CSS font-variation-settings syntax ("'wght' 700"); null means not set.
  // Axes the font does not recognize are the same as not set
  defineViewState(TextView, 'fontVariationSettings', {
    order: 511,
    initial: null,
    convert: variationState,
    apply: (standIn, value, page, view) => {
      setFont(standIn, view);
      refreshMetrics(standIn, page, view);
    },
  });

  // Font features, in CSS font-feature-settings syntax ("'tnum'" is tabular figures); null means
  // not set
  defineViewState(TextView, 'fontFeatureSettings', {
    order: 512,
    initial: null,
    convert: (v) => toTextOrNull(v),
    apply: (standIn, value) => nativeSet(standIn, 'fontFeatureSettings', value),
  });

  // Font size: dp at a system font scale of 1. Default 14 (from the theme). Set even if never
  // written: the theme's value is pixels rounded at creation time, and does not follow later system
  // font scale changes (measured)
  defineViewState(TextView, 'textSize', {
    order: 520,
    initial: 14,
    units: 'sp',
    applyInitial: true,
    convert: (v, what) => nonNegative(toDouble(v, what), what),
    apply: (standIn, value, page, view) => {
      setTextSize(standIn, view);
      refreshMetrics(standIn, page, view);
    },
  });

  // Whether font size, line height, first / last baseline and auto-sizing scale with the system
  // font size
  defineViewState(TextView, 'fontScaling', {
    order: 520,
    initial: true,
    units: 'sp',
    convert: (v) => Boolean(v),
    apply: (standIn, value, page, view) => {
      setTextSize(standIn, view);
      if (view.autoSize !== null) setAutoSize(standIn, view);
      refreshMetrics(standIn, page, view);
    },
  });
  {
    const fontScalingState = Object.getOwnPropertyDescriptor(TextView.prototype, 'fontScaling');
    Object.defineProperty(TextView.prototype, 'fontScaling', {
      get: fontScalingState.get,
      set(v) {
        fontScalingState.set.call(this, v);
        const activity = this[kView].activity;
        if (activity !== null && typeof this.text !== 'string') {
          reapplyStates(this, pageOf(activity), ['text']);
        }
      },
      enumerable: false,
      configurable: true,
    });
  }

  // Letter spacing, in em (multiples of the font size)
  defineViewState(TextView, 'letterSpacing', {
    order: 525,
    initial: 0,
    convert: (v, what) => toDouble(v, what),
    apply: (standIn, value) => nativeSet(standIn, 'letterSpacing', value),
  });

  // Whether to leave the font's built-in extra space above and below lines (for glyphs that stick
  // out, such as accents)
  defineViewState(TextView, 'includeFontPadding', {
    order: 526,
    initial: true,
    convert: (v) => Boolean(v),
    apply: (standIn, value, page, view) => {
      nativeSet(standIn, 'includeFontPadding', value);
      if (hasBaselines(view)) setBaselines(standIn, page, view);
    },
  });

  // Line height, dp (following fontScaling); null is the font's own line height
  defineViewState(TextView, 'lineHeight', {
    order: 530,
    initial: null,
    units: 'sp',
    convert: lengthOrNull,
    apply: (standIn, value, page, view) => setLineHeight(standIn, view),
  });

  // Distance from the first line's baseline to the view's top edge, and from the last line's
  // baseline to the bottom edge, dp (following fontScaling); null means not set
  for (const name of ['firstBaselineToTopHeight', 'lastBaselineToBottomHeight']) {
    defineViewState(TextView, name, {
      order: 540,
      initial: null,
      units: 'sp',
      convert: lengthOrNull,
      apply: (standIn, value, page, view) => setBaselines(standIn, page, view),
    });
  }

  // Text color and the highlight color behind selected text. Defaults are from the AOSP theme
  // (Theme.Material.Light), measured
  defineViewState(TextView, 'textColor', {
    order: 550,
    initial: '#000000de',
    convert: colorState,
    apply: (standIn, value) => nativeSet(standIn, 'textColor', parseColor(value)),
  });
  defineViewState(TextView, 'highlightColor', {
    order: 550,
    initial: '#00857766',
    convert: colorState,
    apply: (standIn, value) => nativeSet(standIn, 'highlightColor', parseColor(value)),
  });

  // Text shadow: blur radius, horizontal and vertical offset (dp), color
  defineViewState(TextView, 'textShadow', {
    order: 550,
    initial: null,
    units: 'dp',
    convert: shadowState,
    apply: (standIn, value, page) => {
      if (value === null) nativeCall(standIn, '@textShadow', [null]);
      else nativeCall(standIn, '@textShadow', [value.radius * page.density, value.dx * page.density,
        value.dy * page.density, parseColor(value.color)]);
    },
  });

  // Underline, strikethrough
  for (const name of ['isUnderlineText', 'isStrikeThruText']) {
    defineViewState(TextView, name, {
      order: 550,
      initial: false,
      convert: (v) => Boolean(v),
      apply: (standIn, value) => nativeSet(standIn, name, value),
    });
  }

  // How the text is placed within the view: an array of names
  defineViewState(TextView, 'gravity', {
    order: 560,
    initial: Object.freeze(['start', 'top']),
    convert: gravityState,
    apply: (standIn, value) => nativeSet(standIn, 'gravity', Array.from(value)),
  });

  // Maximum number of lines; null is unlimited
  defineViewState(TextView, 'maxLines', {
    order: 570,
    initial: null,
    convert: (v, what) => (v == null ? null : nonNegative(toInteger(v, what), what)),
    apply: (standIn, value) => nativeSet(standIn, 'maxLines', value),
  });
  // Takes at least this many lines of height
  defineViewState(TextView, 'minLines', {
    order: 570,
    initial: 0,
    convert: (v, what) => nonNegative(toInteger(v, what), what),
    apply: (standIn, value) => nativeSet(standIn, 'minLines', value),
  });
  // Where to put the ellipsis when the text does not fit; null means none
  defineViewState(TextView, 'ellipsize', {
    order: 570,
    initial: null,
    convert: (v, what) => (v == null ? null : enumProperty('ellipsize', v, what)),
    apply: (standIn, value) => nativeSet(standIn, 'ellipsize', value),
  });

  // Whether the user can long-press to select and copy the text
  defineViewState(TextView, 'isTextSelectable', {
    order: 580,
    initial: false,
    convert: (v) => Boolean(v),
    apply: (standIn, value) => nativeSet(standIn, 'isTextSelectable', value),
  });

  // Auto-sizing: when the text does not fit, pick the largest size that fits from a set of sizes.
  // null, { min, max, step } or { sizes }. Turning it off sets textSize back (including a value
  // written while it was on)
  defineViewState(TextView, 'autoSize', {
    order: 590,
    initial: null,
    units: 'sp',
    convert: autoSizeState,
    apply: (standIn, value, page, view) => {
      setAutoSize(standIn, view);
      if (value === null) {
        setTextSize(standIn, view);
        refreshMetrics(standIn, page, view);
      }
    },
  });

  // When padding changes, native's top and bottom padding are reset from the JS values: if first /
  // last baseline were written they must be recomputed (baseline-based height overrides padding)
  for (const name of ['paddingTop', 'paddingBottom', 'paddingStart', 'paddingEnd']) {
    const base = Object.getOwnPropertyDescriptor(View.prototype, name);
    Object.defineProperty(TextView.prototype, name, {
      get: base.get,
      set(v) {
        base.set.call(this, v);
        const standIn = attachedNative(this);
        if (standIn !== null && hasBaselines(this)) setBaselines(standIn, pageOf(this.activity), this);
      },
      enumerable: false,
      configurable: true,
    });
  }

  // ---- Layout values: the results of layout, null while free ----

  function pageValue(view, name) {
    const standIn = attachedNative(view);
    return standIn === null ? null : nativeGet(standIn, name);
  }
  class TextViewPageValues {
    // The font size actually used to draw (dp): includes the system font scale and auto-sizing
    get resolvedTextSize() { return pageValue(this, 'resolvedTextSize'); }
    // How many lines were laid out; also null before the first layout
    get lineCount() { return pageValue(this, 'lineCount'); }
    // Distance from the first line's baseline to the view's top edge (dp); also null before the
    // first layout
    get baseline() { return pageValue(this, 'baseline'); }
  }
  const descriptors = Object.getOwnPropertyDescriptors(TextViewPageValues.prototype);
  delete descriptors.constructor;
  Object.defineProperties(TextView.prototype, descriptors);

  // ---- textAlignment on View ----

  // How the text is aligned. Reads back the value written ('inherit' too)
  defineViewState(View, 'textAlignment', {
    order: 560,
    initial: 'gravity',
    convert: (v, what) => enumProperty('textAlignment', v, what),
    apply: (standIn, value) => nativeSet(standIn, 'textAlignment', value),
  });
})
