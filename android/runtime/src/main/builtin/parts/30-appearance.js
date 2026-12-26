// Appearance: a View's background, foreground, opacity, visibility, elevation and shadow, outline
// and clipping, transform, blur; the Drawable family (Drawable, ColorDrawable, GradientDrawable,
// RippleDrawable); RenderEffect blur (Android 12 and later; on 11 the class does not exist, and
// View has no renderEffect either).
//
// This is one part of the built-in scripts: the whole file is a single function expression; the
// runtime compiles and runs the parts in file name order, and calls each resulting function once
// with the shared ctx.
//
// Following the general rules for binding classes:
//
// - Appearance on a view is registered state (ctx.defineViewState): what reads back is what was
//   written, colors included.
// - Drawable and RenderEffect also keep their state only in JS. Each time one is used on an
//   attached view, a native object is created on that view's activity (called a "place" here), with
//   lengths converted to pixels at that activity's density (floats where Java takes floats, rounded
//   where it takes ints); changes in JS are synced to each place in turn. When the view is detached
//   or its background replaced, that place is dropped along with it; when the density changes it is
//   recreated. The image group's BitmapDrawable and ImageView's drawable use the same mechanism.
// - Lengths are dp, angles are degrees, opacity is always 0–1.
// - Invalid input: what Web IDL cannot convert throws TypeError; out of range or a wrong count
//   throws RangeError; a misspelled color or enum name logs one warning and leaves the value
//   unchanged in a property position, and throws TypeError as a method or constructor argument.
//
// Colors are written as CSS strings and parsed here (pure text processing); what crosses the bridge
// is an unsigned ARGB integer. The parsing functions are put on ctx so later groups can use them
// too. The native side is AppearanceDomain.kt, which only sets the values it is handed.
(function (ctx) {
  'use strict';

  const {
    EventTarget,
    IGNORE,
    aClassName,
    attachedNative,
    defineNativeClass,
    defineViewState,
    describeValue,
    enumArgument,
    enumProperty,
    kHandle,
    kOwner,
    kView,
    native,
    nativeCall,
    nativeClassCallValue,
    nativeGet,
    nativeSet,
    nearestNative,
    px,
    pxFloat,
    toInteger,
    toText,
  } = ctx;
  // Defined in 10-view.js, attached to the global object
  const { View } = globalThis;

  // ---- Colors ----

  // 0–255 or a percentage → an integer 0–255 (out of range is clamped as in CSS)
  function channel(token) {
    const t = token.trim();
    const n = t.endsWith('%') ? Number(t.slice(0, -1)) * 2.55 : Number(t);
    if (t === '' || !Number.isFinite(n)) return null;
    return Math.round(Math.min(255, Math.max(0, n)));
  }
  // 0–1 or a percentage → an integer 0–255
  function alphaChannel(token) {
    const t = token.trim();
    const n = t.endsWith('%') ? Number(t.slice(0, -1)) / 100 : Number(t);
    if (t === '' || !Number.isFinite(n)) return null;
    return Math.round(Math.min(1, Math.max(0, n)) * 255);
  }
  const argbOf = (a, r, g, b) => ((a << 24) | (r << 16) | (g << 8) | b) >>> 0;

  // CSS color string → ARGB (0–0xFFFFFFFF). null if not recognized. Recognized: #rgb, #rgba,
  // #rrggbb, #rrggbbaa (alpha last, as in CSS, the opposite of Android's Color.parseColor), the
  // comma and space syntaxes of rgb() / rgba(), transparent
  function parseColor(text) {
    const t = String(text).trim();
    if (t.toLowerCase() === 'transparent') return 0;
    if (t[0] === '#') {
      const hex = t.slice(1);
      if (!/^[0-9a-fA-F]+$/.test(hex)) return null;
      const one = (i) => parseInt(hex[i] + hex[i], 16);
      const two = (i) => parseInt(hex.slice(i, i + 2), 16);
      if (hex.length === 3) return argbOf(255, one(0), one(1), one(2));
      if (hex.length === 4) return argbOf(one(3), one(0), one(1), one(2));
      if (hex.length === 6) return argbOf(255, two(0), two(2), two(4));
      if (hex.length === 8) return argbOf(two(6), two(0), two(2), two(4));
      return null;
    }
    const call = /^(rgba?)\s*\((.*)\)$/is.exec(t);
    if (call === null) return null;
    const inner = call[2];
    let tokens;
    if (inner.includes(',')) {
      tokens = inner.split(',');
    } else {
      const bySlash = inner.split('/');
      if (bySlash.length > 2) return null;
      tokens = bySlash[0].trim().split(/\s+/);
      if (bySlash.length === 2) tokens.push(bySlash[1]);
    }
    if (tokens.length !== 3 && tokens.length !== 4) return null;
    const r = channel(tokens[0]);
    const g = channel(tokens[1]);
    const b = channel(tokens[2]);
    const a = tokens.length === 4 ? alphaChannel(tokens[3]) : 255;
    if (r === null || g === null || b === null || a === null) return null;
    return argbOf(a, r, g, b);
  }

  // ARGB → '#rrggbb' (opaque) or '#rrggbbaa'. Used for colors native hands back (the image
  // group's getPixel)
  function colorText(argb) {
    const v = argb >>> 0;
    const hex = (n) => n.toString(16).padStart(2, '0');
    const a = v >>> 24;
    const rgb = '#' + hex((v >>> 16) & 255) + hex((v >>> 8) & 255) + hex(v & 255);
    return a === 255 ? rgb : rgb + hex(a);
  }

  // Method and constructor arguments: invalid input throws TypeError
  function colorArgument(what, value) {
    const text = toText(value);
    const argb = parseColor(text);
    if (argb === null) throw new TypeError(what + ': ' + JSON.stringify(text) + ' is not a valid color');
    return argb;
  }
  // Color state: stores the string that was written and reads it back as is. Invalid input logs a
  // warning and returns IGNORE
  function colorState(value, what) {
    const text = toText(value);
    if (parseColor(text) !== null) return text;
    console.warn('[Nacre] ' + what + ': ' + JSON.stringify(text) + ' is not a valid color, ignored');
    return IGNORE;
  }
  // A stored color (already checked) → ARGB
  const argbOfText = (text) => parseColor(text);

  // ---- Argument conversion: per Web IDL ----

  // Number: must be finite after Number()
  function toNumber(v, where) {
    const n = Number(v);
    if (!Number.isFinite(n)) throw new TypeError(where + ': expected a finite number, got ' + describeValue(v));
    return n;
  }
  function nonNegative(v, where) {
    const n = toNumber(v, where);
    if (n < 0) throw new RangeError(where + ': expected a number not less than 0, got ' + n);
    return n;
  }
  function positive(v, where) {
    const n = toNumber(v, where);
    if (n <= 0) throw new RangeError(where + ': expected a number greater than 0, got ' + n);
    return n;
  }
  // 0–1: opacity, gradient positions
  function unit(v, where) {
    const n = toNumber(v, where);
    if (n < 0 || n > 1) throw new RangeError(where + ': expected a number between 0 and 1, got ' + n);
    return n;
  }
  // Nullable: null and undefined are null
  const nullable = (convert) => (v, where) => (v == null ? null : convert(v, where));
  // Sequence (Web IDL's sequence): must be an iterable object; strings do not count
  function toSequence(v, where) {
    if (v === null || typeof v !== 'object' || typeof v[Symbol.iterator] !== 'function') {
      throw new TypeError(where + ': expected an array, got ' + describeValue(v));
    }
    return Array.from(v);
  }
  function required(dict, key, where) {
    const v = dict[key];
    if (v === undefined) throw new TypeError(where + ': required member ' + key + ' is undefined.');
    return v;
  }

  // ---- One native object per place ----
  //
  // The JS objects of Drawable and RenderEffect only record state (kModel). Each time one is used
  // on an attached view, a native object is created on that view's activity: this is a "place". A
  // ripple's content and mask each have a place inside every place of the ripple.
  //
  //   place = { obj, page, standIn, children, rebuild }
  //     standIn   the internal object carrying kHandle, bound to this place's native object (kOwner
  //               points back to obj)
  //     children  the places of the child Drawables within this place
  //     rebuild   when the structure changes (the ripple's content is replaced), rebuilds this
  //               place entirely and puts it back where it is used: supplied by the user of
  //               the place
  //
  // When state changes: what can be set on the spot is set on each place in turn; structural
  // changes rebuild the whole place. When its user (a view's background) switches to something else
  // or the view leaves the activity, the place is released: afterwards nobody holds the native
  // object and it is collected.
  const kModel = Symbol('model');

  const specs = new Map();         // prototype -> { nativeClass, construct }
  const ownStates = new Map();     // prototype -> the states this prototype registered itself
  const statesCache = new Map();   // prototype -> including inherited ones, sorted
  let serial = 0;

  function specOf(proto) {
    for (let p = proto; p !== null; p = Object.getPrototypeOf(p)) {
      const spec = specs.get(p);
      if (spec !== undefined) return spec;
    }
    return undefined;
  }

  function statesOf(proto) {
    let list = statesCache.get(proto);
    if (list !== undefined) return list;
    list = [];
    for (let p = proto; p !== null; p = Object.getPrototypeOf(p)) {
      const own = ownStates.get(p);
      if (own !== undefined) list.push(...own);
    }
    list.sort((x, y) => x.order - y.order || x.serial - y.serial);
    statesCache.set(proto, list);
    return list;
  }

  function stateEntry(obj, name) {
    return statesOf(Object.getPrototypeOf(obj)).find((e) => e.name === name);
  }

  function modelOf(obj, what) {
    const m = obj == null ? undefined : obj[kModel];
    if (m === undefined) throw new TypeError(what + ': Illegal invocation');
    return m;
  }

  // The current value of a state (initial if never written). Does not go through the getter: a
  // subclass overriding the getter does not change the value set on native
  function stateValue(obj, name) {
    const m = obj[kModel];
    if (m.values.has(name)) return m.values.get(name);
    const entry = stateEntry(obj, name);
    return entry === undefined ? undefined : entry.initial;
  }

  // How objects of this class create their native object:
  //   nativeClass  the native class name (registered with defineNativeClass)
  //   construct    (obj, page, children) => an array of constructor arguments; children are the
  //                stand-ins of the child Drawables' places ({ stateName: stand-in }), which become
  //                native objects when put into the arguments
  function defineModel(Cls, spec) {
    specs.set(Cls.prototype, spec);
  }

  // For the constructor: set up the record
  function initModel(obj) {
    Object.defineProperty(obj, kModel, { value: { values: new Map(), places: new Set() } });
  }

  // Register a state:
  //   order    the order in which it is set when creating the native object, smaller first
  //   initial  the value read when never written. Must equal the default of a newly created native
  //            object: what was never written is not set
  //   convert  (v, name, obj) => the value to store: a wrong type throws TypeError, out of range
  //            throws RangeError, a misspelled name logs a warning and returns IGNORE
  //   apply    (stand-in, value, page, obj) => sets it on one place's native object. States
  //            combined into one native call (the stroke) read the others with stateValue
  //   after    (obj, value) => changes other states after the write (solid color and gradient are
  //            mutually exclusive). Optional
  //   child    true: the value is a child Drawable (a ripple's content or mask); a change rebuilds
  //            the whole place
  //   rebuild  (obj, table of values before the write) => whether this write needs a full
  //            rebuild instead of setting on the spot (fill changing from solid color to
  //            gradient). Optional
  function defineModelState(Cls, name, spec) {
    const entry = { name, serial: serial++, ...spec };
    const proto = Cls.prototype;
    if (!ownStates.has(proto)) ownStates.set(proto, []);
    ownStates.get(proto).push(entry);
    statesCache.clear();
    Object.defineProperty(proto, name, {
      get() {
        const m = modelOf(this, name);
        return m.values.has(name) ? m.values.get(name) : entry.initial;
      },
      set(v) {
        const m = modelOf(this, name);
        const value = entry.convert(v, name, this);
        if (value === IGNORE) return;
        const before = new Map(m.values);
        m.values.set(name, value);
        if (entry.after !== undefined) entry.after(this, value);
        sync(this, entry, before);
      },
      enumerable: false,
      configurable: true,
    });
  }

  // One state changed: sync it to each place. If native rejects it (something JS did not catch):
  // restore the value, set back what was already set, and throw to the line that wrote it
  function sync(obj, entry, before) {
    const m = obj[kModel];
    if (m.places.size === 0) return;
    const rebuild = entry.child === true || (entry.rebuild !== undefined && entry.rebuild(obj, before));
    const run = (place) => {
      if (rebuild) place.rebuild();
      else entry.apply(place.standIn, stateValue(obj, entry.name), place.page, obj);
    };
    let failure = null;
    for (const place of [...m.places]) {
      // Rebuilding an earlier place may have released this one along the way (the same Drawable is
      // both content and mask)
      if (!m.places.has(place)) continue;
      try {
        run(place);
      } catch (err) {
        failure = err;
        break;
      }
    }
    if (failure === null) return;
    m.values.clear();
    for (const [k, v] of before) m.values.set(k, v);
    for (const place of [...m.places]) {
      if (!m.places.has(place)) continue;
      try {
        run(place);
      } catch (err) {
        // An error is already being reported; do not throw this one as well
      }
    }
    throw failure;
  }

  // Arguments across the bridge: stand-ins go in as handles
  function splitArgs(args) {
    const values = [];
    const handles = [];
    for (const a of args) {
      const isObject = a != null && typeof a === 'object' && a[kHandle] !== undefined;
      values.push(isObject ? null : a);
      handles.push(isObject ? a[kHandle] : 0);
    }
    return { values, handles };
  }

  // Create a place on an activity. rebuild is supplied by the user of the place: called when the
  // structure changes
  function realize(obj, page, rebuild) {
    const m = obj[kModel];
    const proto = Object.getPrototypeOf(obj);
    const spec = specOf(proto);
    const place = { obj, page, standIn: null, children: [], rebuild };
    const entries = statesOf(proto);
    try {
      // Child Drawables are created first: when their structure changes, this place is
      // rebuilt entirely
      const children = Object.create(null);
      for (const entry of entries) {
        if (entry.child !== true) continue;
        const child = stateValue(obj, entry.name);
        if (child === null) continue;
        const childPlace = realize(child, page, () => place.rebuild());
        place.children.push(childPlace);
        children[entry.name] = childPlace.standIn;
      }
      const standIn = Object.create(null);
      standIn[kOwner] = obj;
      const { values, handles } = splitArgs(spec.construct(obj, page, children));
      const handle = native.construct(spec.nativeClass, values, handles, standIn);
      if (!handle) throw new TypeError('cannot construct ' + spec.nativeClass);
      Object.defineProperty(standIn, kHandle, { value: handle });
      place.standIn = standIn;
      for (const entry of entries) {
        if (entry.child === true || !m.values.has(entry.name)) continue;
        entry.apply(standIn, m.values.get(entry.name), page, obj);
      }
    } catch (err) {
      for (const child of place.children) release(child);
      throw err;
    }
    m.places.add(place);
    return place;
  }

  function release(place) {
    place.obj[kModel].places.delete(place);
    for (const child of place.children) release(child);
    place.children = [];
  }

  // Must be a JS object of a given kind (Drawable, RenderEffect) that can create a native object
  function requireModel(v, Cls, where) {
    if (!(v instanceof Cls) || v[kModel] === undefined || specOf(Object.getPrototypeOf(v)) === undefined) {
      throw new TypeError(where + ': expected ' + aClassName(Cls) + ', got ' + describeValue(v));
    }
    return v;
  }

  // ---- A view state that holds a Drawable (or RenderEffect) ----
  //
  // defineModelSlot(ViewClass, name, { order, Cls, set }): registers a view state whose value is an
  // object of Cls or null. When set on native, a place is created on the view's activity and
  // attached with set(view's stand-in, the place's stand-in | null); the place is released when
  // replaced or when the view leaves the activity, and recreated when the density changes (units:
  // 'dp'). The image group's ImageView.drawable uses it
  const viewPlaces = new WeakMap();  // view -> Map(state name -> place)

  function dropPlace(view, name) {
    const places = viewPlaces.get(view);
    const place = places === undefined ? undefined : places.get(name);
    if (place === undefined) return;
    places.delete(name);
    release(place);
  }

  function placeInto(view, name, standIn, value, page, set) {
    let places = viewPlaces.get(view);
    if (places === undefined) viewPlaces.set(view, (places = new Map()));
    const old = places.get(name);
    if (value === null) {
      set(standIn, null);
      places.delete(name);
      if (old !== undefined) release(old);
      return;
    }
    const place = realize(value, page, () => {
      // Structure changed: if it is still this place and the view is still attached, rebuild it
      // entirely and put it back
      const current = attachedNative(view);
      if (current !== null && places.get(name) === place) placeInto(view, name, current, value, page, set);
    });
    try {
      set(standIn, place.standIn);
    } catch (err) {
      release(place);
      throw err;
    }
    places.set(name, place);
    if (old !== undefined) release(old);
  }

  function defineModelSlot(ViewCls, name, spec) {
    defineViewState(ViewCls, name, {
      order: spec.order,
      initial: null,
      units: 'dp',
      convert: (v, what) => (v == null ? null : requireModel(v, spec.Cls, what)),
      apply: (standIn, value, page, view) => placeInto(view, name, standIn, value, page, spec.set),
      release: (view) => dropPlace(view, name),
    });
  }

  // ---- The Drawable family ----

  // It is an EventTarget: animated images (the image group's AnimatedImageDrawable) dispatch
  // animationstart / animationend
  class Drawable extends EventTarget {
    constructor() {
      if (nearestNative(new.target) === Drawable) {
        throw new TypeError('Illegal constructor: Drawable is abstract and cannot be constructed; ' +
                            'use ColorDrawable, GradientDrawable or RippleDrawable');
      }
      super();
      initModel(this);
    }
  }
  defineNativeClass('Drawable', Drawable);

  // Opacity, 0–1 (Java uses 0–255). Set last: ColorDrawable overwrites it when its color is set,
  // see below
  // Opacity, 0–1 (Java uses 0–255). Set last: ColorDrawable overwrites it when its color is set,
  // see below
  defineModelState(Drawable, 'alpha', {
    order: 900,
    initial: 1,
    convert: (v, what) => unit(v, what),
    apply: (standIn, value) => nativeSet(standIn, 'alpha', Math.round(value * 255)),
  });

  function drawableLevel(v, what) {
    const n = toInteger(v, what);
    if (n < 0 || n > 10000) throw new RangeError(what + ': expected an integer between 0 and 10000, got ' + n);
    return n;
  }
  defineModelState(Drawable, 'level', {
    order: 905,
    initial: 0,
    convert: drawableLevel,
    apply: (standIn, value) => nativeSet(standIn, 'level', value),
  });

  class ColorDrawable extends Drawable {
    // The color may be omitted (fully transparent)
    constructor(color) {
      super();
      if (color !== undefined) {
        const where = "Failed to construct 'ColorDrawable'";
        colorArgument(where, color);
        this[kModel].values.set('color', toText(color));
      }
    }
  }
  defineNativeClass('ColorDrawable', ColorDrawable);
  defineModel(ColorDrawable, { nativeClass: 'ColorDrawable', construct: () => [] });
  defineModelState(ColorDrawable, 'color', {
    order: 100,
    initial: '#00000000',
    convert: colorState,
    // Java's setColor overwrites the opacity set by setAlpha, so set the opacity again after
    // the color
    apply: (standIn, value, page, d) => {
      nativeSet(standIn, 'color', argbOfText(value));
      nativeSet(standIn, 'alpha', Math.round(stateValue(d, 'alpha') * 255));
    },
  });

  // The only constructor takes no arguments (extra ones are ignored); everything is set
  // through properties
  class GradientDrawable extends Drawable {}
  defineNativeClass('GradientDrawable', GradientDrawable);
  defineModel(GradientDrawable, { nativeClass: 'GradientDrawable', construct: () => [] });

  const gradientEnum = (name, table, order, initial) => defineModelState(GradientDrawable, name, {
    order,
    initial,
    convert: (v, what) => enumProperty(table, v, what),
    apply: (standIn, value) => nativeSet(standIn, name, value),
  });
  gradientEnum('shape', 'gradientShape', 100, 'rectangle');

  // Fill: a solid color (color) or a gradient (colors), only one of them. Each gradient entry is a
  // color, or { color, offset } (offset is a 0–1 position; either all entries have it or none do)
  function fillKind(color, colors) {
    return colors !== null ? 'gradient' : color !== null ? 'solid' : 'none';
  }
  function applyFill(standIn, value, page, d) {
    const colors = stateValue(d, 'colors');
    const color = stateValue(d, 'color');
    if (colors !== null) {
      const plain = typeof colors[0] === 'string';
      nativeCall(standIn, 'setColors', [
        colors.map((stop) => argbOfText(plain ? stop : stop.color)),
        plain ? null : colors.map((stop) => stop.offset),
      ]);
    } else if (color !== null) {
      nativeSet(standIn, 'color', argbOfText(color));
    }
    // Both null (no fill): that is what a newly created native object looks like; becoming this
    // rebuilds it entirely (fillRebuild), nothing to set
  }
  // A change in the kind of fill (solid, gradient, none) rebuilds it entirely: when Java switches
  // from a gradient back to a solid color, whether the shader that draws the gradient gets cleared
  // is not documented, so we do not bet on it
  const fillRebuild = (d, before) => {
    const was = fillKind(before.has('color') ? before.get('color') : null,
                         before.has('colors') ? before.get('colors') : null);
    return was !== fillKind(stateValue(d, 'color'), stateValue(d, 'colors'));
  };
  defineModelState(GradientDrawable, 'color', {
    order: 110,
    initial: null,
    convert: (v, what) => (v == null ? null : colorState(v, what)),
    // Writing a solid color removes the gradient; writing null only removes the solid color
    after: (d, value) => { if (value !== null) d[kModel].values.set('colors', null); },
    apply: applyFill,
    rebuild: fillRebuild,
  });
  function convertColors(v, what) {
    if (v == null) return null;
    const list = toSequence(v, what);
    if (list.length < 2) throw new RangeError(what + ': a gradient needs at least 2 colors, got ' + list.length);
    const withOffsets = list[0] !== null && typeof list[0] === 'object';
    const out = [];
    let ok = true;
    for (const item of list) {
      const isStop = item !== null && typeof item === 'object';
      if (isStop !== withOffsets) {
        throw new TypeError(what + ': either every color has an offset ({ color, offset }) or none does');
      }
      const text = toText(isStop ? required(item, 'color', what) : item);
      if (isStop) {
        const offset = unit(required(item, 'offset', what), what);
        out.push(Object.freeze({ color: text, offset }));
      } else {
        out.push(text);
      }
      if (parseColor(text) === null && ok) {
        console.warn('[Nacre] ' + what + ': ' + JSON.stringify(text) + ' is not a valid color, ignored');
        ok = false;
      }
    }
    return ok ? Object.freeze(out) : IGNORE;
  }
  defineModelState(GradientDrawable, 'colors', {
    order: 111,
    initial: null,
    convert: convertColors,
    after: (d, value) => { if (value !== null) d[kModel].values.set('color', null); },
    apply: applyFill,
    rebuild: fillRebuild,
  });

  gradientEnum('gradientType', 'gradientType', 120, 'linearGradient');
  gradientEnum('orientation', 'gradientOrientation', 121, 'topBottom');

  // The center of the gradient, relative to its own size (0.5 is the middle; may be outside).
  // Native sets both with one method
  const applyCenter = (standIn, value, page, d) =>
    nativeCall(standIn, 'setGradientCenter', [stateValue(d, 'gradientCenterX'), stateValue(d, 'gradientCenterY')]);
  for (const [name, order] of [['gradientCenterX', 122], ['gradientCenterY', 123]]) {
    defineModelState(GradientDrawable, name, { order, initial: 0.5, convert: toNumber, apply: applyCenter });
  }

  // Radius of a radial gradient, dp. null means not set (the system default is 0.5 pixels)
  defineModelState(GradientDrawable, 'gradientRadius', {
    order: 124,
    initial: null,
    convert: nullable(nonNegative),
    apply: (standIn, value, page) => nativeSet(standIn, 'gradientRadius', value === null ? 0.5 : pxFloat(page, value)),
  });

  // Corner radius, dp. cornerRadii is two radii per corner (horizontal, vertical, clockwise from
  // the top left); used when not null. Writing cornerRadius makes all four corners the same and
  // sets cornerRadii back to null
  const applyCorners = (standIn, value, page, d) => {
    const radii = stateValue(d, 'cornerRadii');
    if (radii !== null) nativeSet(standIn, 'cornerRadii', radii.map((r) => pxFloat(page, r)));
    else nativeSet(standIn, 'cornerRadius', pxFloat(page, stateValue(d, 'cornerRadius')));
  };
  defineModelState(GradientDrawable, 'cornerRadius', {
    order: 130,
    initial: 0,
    convert: nonNegative,
    after: (d) => { d[kModel].values.set('cornerRadii', null); },
    apply: applyCorners,
  });
  defineModelState(GradientDrawable, 'cornerRadii', {
    order: 131,
    initial: null,
    convert: (v, what) => {
      if (v == null) return null;
      const radii = toSequence(v, what).map((r) => nonNegative(r, what));
      if (radii.length !== 8) throw new RangeError(what + ': expected 8 values, got ' + radii.length);
      return Object.freeze(radii);
    },
    apply: applyCorners,
  });

  // Ring (shape is 'ring'): inner radius and thickness, dp; null means computed from ratios
  // (Java's -1)
  for (const [name, order] of [['innerRadius', 140], ['thickness', 142]]) {
    defineModelState(GradientDrawable, name, {
      order,
      initial: null,
      convert: nullable(nonNegative),
      apply: (standIn, value, page) => nativeSet(standIn, name, value === null ? -1 : px(page, value)),
    });
  }
  for (const [name, order, initial] of [['innerRadiusRatio', 141, 3], ['thicknessRatio', 143, 9]]) {
    defineModelState(GradientDrawable, name, {
      order,
      initial,
      convert: positive,
      apply: (standIn, value) => nativeSet(standIn, name, value),
    });
  }
  defineModelState(GradientDrawable, 'useLevel', {
    order: 144,
    initial: false,
    convert: (v) => Boolean(v),
    apply: (standIn, value) => nativeSet(standIn, 'useLevel', value),
  });

  // Intrinsic size, dp; null means none (Java's -1). Native sets both with one method
  const applySize = (standIn, value, page, d) => {
    const size = (v) => (v === null ? -1 : px(page, v));
    nativeCall(standIn, 'setSize', [size(stateValue(d, 'intrinsicWidth')), size(stateValue(d, 'intrinsicHeight'))]);
  };
  for (const [name, order] of [['intrinsicWidth', 150], ['intrinsicHeight', 151]]) {
    defineModelState(GradientDrawable, name, { order, initial: null, convert: nullable(nonNegative), apply: applySize });
  }

  // Stroke: width, color, dash length and gap (dp). A width of 0 means no stroke; a dash length of
  // 0 means a solid line. Native sets all four with one method
  const applyStroke = (standIn, value, page, d) => nativeCall(standIn, 'setStroke', [
    px(page, stateValue(d, 'strokeWidth')),
    argbOfText(stateValue(d, 'strokeColor')),
    pxFloat(page, stateValue(d, 'strokeDashWidth')),
    pxFloat(page, stateValue(d, 'strokeDashGap')),
  ]);
  defineModelState(GradientDrawable, 'strokeWidth', { order: 160, initial: 0, convert: nonNegative, apply: applyStroke });
  defineModelState(GradientDrawable, 'strokeColor', { order: 161, initial: '#000000', convert: colorState, apply: applyStroke });
  defineModelState(GradientDrawable, 'strokeDashWidth', { order: 162, initial: 0, convert: nonNegative, apply: applyStroke });
  defineModelState(GradientDrawable, 'strokeDashGap', { order: 163, initial: 0, convert: nonNegative, apply: applyStroke });

  // Press effect. The constructor only takes a color (extra arguments are ignored); content and
  // mask are set through properties
  class RippleDrawable extends Drawable {
    constructor(color) {
      super();
      const where = "Failed to construct 'RippleDrawable'";
      if (arguments.length < 1) {
        throw new TypeError(where + ': 1 argument required, but only 0 present.');
      }
      colorArgument(where, color);
      this[kModel].values.set('color', toText(color));
    }
  }
  defineNativeClass('RippleDrawable', RippleDrawable);
  defineModel(RippleDrawable, {
    nativeClass: 'RippleDrawable',
    construct: (d, page, children) => [
      argbOfText(stateValue(d, 'color')),
      children.content === undefined ? null : children.content,
      children.mask === undefined ? null : children.mask,
    ],
  });
  defineModelState(RippleDrawable, 'color', {
    order: 100,
    initial: '#00000000',
    convert: colorState,
    apply: (standIn, value) => nativeSet(standIn, 'color', argbOfText(value)),
  });
  // Maximum ripple radius, dp; null means determined by the view's size (Java's RADIUS_AUTO)
  defineModelState(RippleDrawable, 'radius', {
    order: 110,
    initial: null,
    convert: nullable(nonNegative),
    apply: (standIn, value, page) => nativeSet(standIn, 'radius', value === null ? -1 : px(page, value)),
  });

  // Whether target is among d's child Drawables (at any depth)
  function contains(d, target) {
    for (const entry of statesOf(Object.getPrototypeOf(d))) {
      if (entry.child !== true) continue;
      const child = stateValue(d, entry.name);
      if (child === null) continue;
      if (child === target || contains(child, target)) return true;
    }
    return false;
  }
  // Content (drawn under the ripple) and mask (the ripple is drawn only where it is opaque)
  for (const name of ['content', 'mask']) {
    defineModelState(RippleDrawable, name, {
      order: 120,
      initial: null,
      child: true,
      convert: (v, what, d) => {
        if (v == null) return null;
        requireModel(v, Drawable, what);
        if (v === d || contains(v, d)) {
          throw new ctx.DOMException("Failed to set the '" + what + "' property on 'RippleDrawable': " +
                                     'the drawable contains this one', 'HierarchyRequestError');
        }
        return v;
      },
    });
  }

  // ---- Added to View ----

  defineModelSlot(View, 'background', {
    order: 200,  // Before padding (300): the system may change the padding when setting a background
    Cls: Drawable,
    set: (standIn, d) => nativeCall(standIn, 'setBackground', [d]),
  });
  defineModelSlot(View, 'foreground', {
    order: 210,
    Cls: Drawable,
    set: (standIn, d) => nativeCall(standIn, 'setForeground', [d]),
  });

  // Numeric states on views. dp values are converted to pixels on attach. animated: animations
  // (view.animate() and ObjectAnimator in 37-animation.js) change it on the native side, so it is a
  // state the system also changes: while attached, read native (giving the animation's intermediate
  // value); when detached, read it back into JS. Native stores a float: if it matches the JS value
  // as a float, give the JS value (0.3 does not read back as 0.30000001); otherwise convert
  // native's value
  function viewNumber(name, { initial, units, convert, animated }) {
    defineViewState(View, name, {
      order: 250,
      initial,
      units,
      convert,
      apply: (standIn, value, page) => nativeSet(standIn, name, units === 'dp' ? pxFloat(page, value) : value),
      read: animated !== true ? undefined : (standIn, page, view) => {
        const raw = nativeGet(standIn, name);
        const values = view[kView].values;
        const js = values.has(name) ? values.get(name) : initial;
        if (Math.fround(units === 'dp' ? pxFloat(page, js) : js) === raw) return js;
        return units === 'dp' ? raw / page.density : raw;
      },
    });
  }
  viewNumber('alpha', { initial: 1, convert: unit, animated: true });
  // Elevation (shadow), dp, may be negative
  viewNumber('elevation', { initial: 0, units: 'dp', convert: toNumber, animated: true });
  for (const name of ['translationX', 'translationY', 'translationZ']) {
    viewNumber(name, { initial: 0, units: 'dp', convert: toNumber, animated: true });
  }
  viewNumber('scaleX', { initial: 1, convert: toNumber, animated: true });
  viewNumber('scaleY', { initial: 1, convert: toNumber, animated: true });
  // Angle, degrees
  for (const name of ['rotation', 'rotationX', 'rotationY']) {
    viewNumber(name, { initial: 0, convert: toNumber, animated: true });
  }
  // How far the camera is from the view when rotating around the X and Y axes, dp
  viewNumber('cameraDistance', { initial: 1280, units: 'dp', convert: nonNegative });

  defineViewState(View, 'visibility', {
    order: 250,
    initial: 'visible',
    convert: (v, what) => enumProperty('visibility', v, what),
    apply: (standIn, value) => nativeSet(standIn, 'visibility', value),
  });

  // The center for scaling and rotation, { x, y } (dp, measured from the view's top left); null is
  // the view's center (follows its size)
  defineViewState(View, 'pivot', {
    order: 250,
    initial: null,
    units: 'dp',
    convert: (v, what) => {
      if (v === null || v === undefined) return null;
      if (typeof v !== 'object' && typeof v !== 'function') {
        throw new TypeError(what + ': expected an object { x, y } or null, got ' + describeValue(v));
      }
      const x = toNumber(required(v, 'x', what), what);
      const y = toNumber(required(v, 'y', what), what);
      return Object.freeze({ x, y });
    },
    apply: (standIn, value, page) => {
      if (value === null) nativeCall(standIn, 'resetPivot', []);
      else nativeCall(standIn, 'setPivot', [pxFloat(page, value.x), pxFloat(page, value.y)]);
    },
  });

  // Outline: the shape of the shadow; also used for clipping with clipToOutline
  defineViewState(View, 'outlineProvider', {
    order: 250,
    initial: 'background',
    convert: (v, what) => enumProperty('outlineProvider', v, what),
    apply: (standIn, value) => nativeSet(standIn, 'outlineProvider', value),
  });
  defineViewState(View, 'clipToOutline', {
    order: 250,
    initial: false,
    convert: (v) => Boolean(v),
    apply: (standIn, value) => nativeSet(standIn, 'clipToOutline', value),
  });
  for (const name of ['outlineAmbientShadowColor', 'outlineSpotShadowColor']) {
    defineViewState(View, name, {
      order: 250,
      initial: '#000000',
      convert: colorState,
      apply: (standIn, value) => nativeSet(standIn, name, argbOfText(value)),
    });
  }

  // ---- RenderEffect: Android 12 and later ----

  if (nativeClassCallValue('@appearance', 'hasRenderEffect', []) === true) {
    const kFactory = Symbol('RenderEffect');

    // Cannot be changed once created, and has no readable members (same as Java)
    class RenderEffect {
      constructor(token, params) {
        if (token !== kFactory) {
          throw new TypeError('Illegal constructor: use RenderEffect.createBlurEffect()');
        }
        initModel(this);
        this[kModel].params = params;
      }

      // Gaussian blur. The radius is in dp; edgeTreatment is how pixels outside the edge are
      // sampled, default 'clamp' (as Compose's blur)
      static createBlurEffect(options) {
        const where = "Failed to execute 'createBlurEffect' on 'RenderEffect'";
        if (arguments.length < 1) throw new TypeError(where + ': 1 argument required, but only 0 present.');
        if (typeof options !== 'object' || options === null) {
          throw new TypeError(where + ": parameter 1 is not of type 'object'.");
        }
        const radiusX = nonNegative(required(options, 'radiusX', where), where);
        const radiusY = nonNegative(required(options, 'radiusY', where), where);
        const edgeTreatment = options.edgeTreatment === undefined ? 'clamp'
          : enumArgument('edgeTreatment', options.edgeTreatment, 'edgeTreatment');
        return new RenderEffect(kFactory, { radiusX, radiusY, edgeTreatment });
      }
    }
    defineNativeClass('RenderEffect', RenderEffect);
    defineModel(RenderEffect, {
      nativeClass: 'RenderEffect',
      construct: (effect, page) => {
        const p = effect[kModel].params;
        return ['blur', pxFloat(page, p.radiusX), pxFloat(page, p.radiusY), p.edgeTreatment];
      },
    });

    // Adds an effect (blur) to the view; null removes it
    defineModelSlot(View, 'renderEffect', {
      order: 220,
      Cls: RenderEffect,
      set: (standIn, effect) => nativeCall(standIn, 'setRenderEffect', [effect]),
    });
  }

  Object.assign(ctx, {
    Drawable,
    colorArgument,
    colorState,
    colorText,
    defineModel,
    defineModelSlot,
    defineModelState,
    initModel,
    kModel,
    parseColor,
    requireModel,
    stateValue,
    toNumber,
  });
})
