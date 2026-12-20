// Bridge: wrappers for native objects, the ownership mirror, the bridge channels, argument
// conversion
//
// This is one part of the built-in script: the whole file is a single function expression. The
// runtime compiles and runs the parts in file-name order, then calls each resulting function once
// with the shared ctx.
(function (ctx) {
  'use strict';

  const { define, kHandle, kListeners, native } = ctx;

  const nativeClasses = Object.create(null);
  // Reverse lookup: class -> native class name. Construction uses it to tell whether the class
  // being `new`ed is one of the runtime's own
  const nativeClassNames = new WeakMap();

  function handleOf(obj) {
    if (obj == null) return undefined;
    const h = obj[kHandle];
    if (h !== undefined) return h;
    return typeof native.handleOf === 'function' ? native.handleOf(obj) : undefined;
  }

  function extendNativePrototype(Cls, Extension) {
    const descs = Object.getOwnPropertyDescriptors(Extension.prototype);
    delete descs.constructor;
    Object.defineProperties(Cls.prototype, descs);
  }

  function defineNativeClass(name, cls) {
    if (typeof native.markLegacyClass === 'function') native.markLegacyClass(cls);
    nativeClasses[name] = cls;
    nativeClassNames.set(cls, name);
    define(globalThis, name, cls);
    return cls;
  }

  // Reading and writing native properties. Values are JSON-encoded, so strings, numbers, booleans,
  // arrays and dictionaries all get through.
  // That way adding a property doesn't touch C++; it only takes one more line in the iOS dispatch
  // table.
  function nativeGet(obj, name) {
    return JSON.parse(native.getProp(handleOf(obj), name));
  }
  // When a write fails, the native layer throws by itself; nothing to do here. The native layer
  // also builds the error message: the list of allowed values lives in its table, and it knows
  // which property of which class it is. A table indexed by property name would collide
  // (UIControl.state and UIGestureRecognizer.state are two unrelated enums).
  function nativeSet(obj, name, value) {
    // An enum property was given a value it doesn't recognize: native doesn't throw, it hands the
    // message back and leaves the value unchanged. Print it as a warning, the same as a bad color.
    // Other errors are still thrown by setProp itself.
    // The value is passed as is and the engine reads it (not JSON.stringify: that path drops a
    // leading U+FEFF, and a lone surrogate makes the whole parse fail)
    const warning = native.setProp(handleOf(obj), name, value);
    if (warning !== undefined) console.warn('[Nacre] ' + warning + ', ignored');
  }
  function nativeGetObject(obj, name) {
    const result = native.getObjProp(handleOf(obj), name);
    return result === undefined ? null : result;
  }
  function nativeCallAsync(obj, name, args) {
    const { values, handles } = splitArgs(args, name);
    return native.callAsync(handleOf(obj), name, values, handles);
  }
  // A property whose value is a native object. Per Web IDL, objects are not converted. null /
  // undefined mean "none"; any other value must be a native object. Otherwise strings, numbers and
  // the like would be taken as handle 0, native would receive nil and silently clear the property
  // (label.font = 'Helvetica')
  function nativeSetObject(obj, name, value) {
    const h = handleOf(value);
    if (value != null && h === undefined) {
      rejectUnbacked(value, name);
      throw new TypeError(name + ' needs a native object or null, got ' + describeValue(value));
    }
    native.setObjProp(handleOf(obj), name, value == null ? 0 : h);
  }
  function nativeCallVoid(obj, name) {
    native.callVoid(handleOf(obj), name);
  }

  // ---- Ownership mirror ----
  //
  // JS wrappers of native objects are weak (SetWeak in Engine). Once a wrapper is collected,
  // reading the object back from native gives a **new wrapper built from the native class name**:
  // an ES subclass instance turns back into the base class, and all JS state and event listeners on
  // the wrapper are lost (EmitObjectEvent goes the same way).
  //
  // The fix is to reproduce native ownership edges on the JS side: if native object A holds B, then
  // A's wrapper also holds B's wrapper. That way every native object reachable from application has
  // a live wrapper. Native uses reference counting, where weak edges exist to break cycles; V8 is a
  // tracing GC where cycles cost nothing, so edge strength has to be decided by what V8 needs, not
  // copied from native.
  //
  // A WeakMap is used instead of a property on the wrapper: it is completely invisible to JS
  // (getOwnPropertySymbols can't list it either), and when the owner dies its whole record dies
  // with it.
  //
  // The cost is that objects may be kept alive too long: we don't see UIKit changing the native
  // tree itself (popping a controller and so on). But it **only ever keeps an extra reference and
  // never gives a wrong answer**: every read goes to native, and this table only serves as a GC
  // root. Reading subviews / scenes rebuilds the whole level from the native truth, fixing
  // whichever level is touched.
  const ownership = new WeakMap();  // owner wrapper -> Map(edge name -> wrapper | array of wrappers)

  function ownSlot(owner) {
    let slot = ownership.get(owner);
    if (!slot) ownership.set(owner, (slot = new Map()));
    return slot;
  }
  // Single-value edge: owner.name holds value
  function own(owner, name, value) {
    if (owner != null) {
      if (value == null) {
        const slot = ownership.get(owner);
        if (slot) slot.delete(name);
      } else {
        ownSlot(owner).set(name, value);
      }
    }
    return value;
  }
  // Multi-value edge: rebuild the whole level from the native truth
  function ownAll(owner, name, values) {
    if (owner != null) ownSlot(owner).set(name, Array.prototype.slice.call(values));
    return values;
  }
  // Multi-value edge: add one
  function ownOne(owner, name, value) {
    if (owner == null || value == null) return;
    const slot = ownSlot(owner);
    const list = slot.get(name);
    if (!list) slot.set(name, [value]);
    else if (!list.includes(value)) list.push(value);
  }
  // Multi-value edge: remove one
  function disown(owner, name, value) {
    const slot = owner == null ? undefined : ownership.get(owner);
    const list = slot === undefined ? undefined : slot.get(name);
    if (!list) return;
    const i = list.indexOf(value);
    if (i >= 0) list.splice(i, 1);
  }
  // Object properties that are ownership edges. The only difference from nativeGetObject /
  // nativeSetObject is that the edge is recorded. Back edges don't go through here: superview,
  // window and windowScene aren't owning on the native side either, and their other end is already
  // covered by an ownership edge upstream.
  // Asks only the mirror, without crossing the bridge. For properties where reading back from
  // native yields a different object: CAShapeLayer.path stores a CGPath and every read wraps a
  // fresh UIBezierPath, while JS still has the object it wrote. Returning that one from the mirror
  // keeps the identity stable.
  // Returns undefined when the mirror has nothing (the wrapper was collected and rebuilt); the
  // caller decides what to do.
  function ownedValue(owner, name) {
    const slot = owner == null ? undefined : ownership.get(owner);
    return slot === undefined ? undefined : slot.get(name);
  }
  function nativeGetOwned(obj, name) {
    return own(obj, name, nativeGetObject(obj, name));
  }

  // All subscription hooks of native classes go through here: tell native when listeners for an
  // event type go from none to some, or from some to none. It only notifies and **does not touch
  // the object's lifetime**.
  // Names starting with @ are internal events the runtime uses itself (see the event entry point);
  // users cannot subscribe to them
  function subscribeNative(target, type, on) {
    requireNative(target, 'addEventListener');
    if (type.charCodeAt(0) === 64 /* @ */) {
      throw new TypeError('addEventListener has no value "' + type +
                          '"; names starting with @ are reserved for the runtime');
    }
    native.subscribe(handleOf(target), type, on);
  }
  function nativeSetOwned(obj, name, value) {
    nativeSetObject(obj, name, value);
    own(obj, name, value);
  }
  // Anchors. On the native side NSLayoutAnchor holds its item **weakly**, and on iOS it can't even
  // be read back (NSLayoutAnchor.item is marked API_UNAVAILABLE(ios)). So this back edge can only
  // be recorded at the moment the anchor is handed out. Measured: leaving it out doesn't give stale
  // data, it gives a **SIGSEGV**: if JS keeps only the anchor and the view's wrapper is collected,
  // building and activating a constraint with that anchor makes the process segfault.
  function anchorOf(owner, name) {
    requireNative(owner, name);
    const anchor = nativeGetObject(owner, name);
    own(anchor, 'item', owner);
    return anchor;
  }
  // A constraint strongly holds the anchors at both ends (native copies them; measured: an
  // immutable anchor returns itself), and each anchor holds its view, so one constraint keeps both
  // views alive.
  function constraintOf(result, first, second) {
    own(result, 'firstAnchor', first);
    own(result, 'secondAnchor', second);
    return result;
  }

  // When the parent changes, native automatically detaches the view from the old parent, and the
  // mirror has to follow. Returns null when there is no native object: such a view isn't in any
  // tree yet.

  // ---- Argument conversion: following Web IDL ----
  //
  // The API layer accepts loosely and converts here to the type native wants; native only validates
  // and never converts. The conversion must happen on the JS side: once a value has gone through
  // JSON, NaN / Infinity / undefined have all become null and native can no longer tell what they
  // were.
  function describeValue(v) {
    if (typeof v === 'string') return JSON.stringify(v);
    if (v !== null && typeof v === 'object') return Array.isArray(v) ? 'an array' : 'an object';
    if (typeof v === 'function') return 'a function';
    return String(v);   // undefined / null / NaN / Infinity / true
  }
  // Numbers. If Number() yields a finite number, use it: '0.5' is 0.5, null is 0, true is 1,
  // consistent with audio.volume = …. Throw only when it can't (undefined, 'abc', {})
  function toNumber(v, what) {
    const n = Number(v);
    if (!Number.isFinite(n)) {
      throw new TypeError(what + ' must be a finite number, got ' + describeValue(v));
    }
    return n;
  }
  // Integers (indices, counts). Truncated toward zero. This **does not follow** the old Web
  // interfaces, which treat NaN as 0 and wrap around at 32 bits; the Web's own newer interfaces
  // throw as well
  function toInteger(v, what) {
    return Math.trunc(toNumber(v, what)) + 0;   // + 0 turns -0 into 0
  }
  // Booleans. JS truthiness, so 'false' is true, consistent with button.disabled
  function toBoolean(v) {
    return Boolean(v);
  }
  // Non-nullable strings. 5 becomes '5', consistent with setAttribute. null and undefined give the
  // empty string: ordinary Web strings get the literals 'null' / 'undefined', a well-known pitfall;
  // this follows the kind where input.value = null gives ''
  function toText(v) {
    return v == null ? '' : String(v);
  }
  // Nullable strings. null and undefined both mean "none", consistent with textContent
  function toTextOrNull(v) {
    return v == null ? null : String(v);
  }
  // "A number, or a name": 'system' for spacing, 'required' for priority. Strings that look like
  // numbers are converted as numbers; the rest go to native as is, to be recognized as names
  function toNumberOrName(v, what) {
    if (typeof v === 'string') {
      const n = Number(v);
      return v.trim() !== '' && Number.isFinite(n) ? n : v;
    }
    return toNumber(v, what);
  }
  // Nullable array of numbers
  function toNumbersOrNull(v, what) {
    if (v == null) return null;
    if (typeof v !== 'object' || typeof v[Symbol.iterator] !== 'function') {
      throw new TypeError(what + ' must be an array of numbers or null, got ' + describeValue(v));
    }
    return Array.from(v, (item, i) => toNumber(item, what + '[' + i + ']'));
  }

  function superviewOf(view) {
    if (handleOf(view) === undefined) return null;
    return nativeGetObject(view, 'superview');
  }
  // The same thing on the page side: which controller is its parent now
  function parentControllerOf(vc) {
    if (handleOf(vc) === undefined) return null;
    return nativeGetObject(vc, 'parentViewController');
  }
  // The same thing on the gesture recognizer side: which view it is attached to now
  function gestureViewOf(recognizer) {
    if (handleOf(recognizer) === undefined) return null;
    return nativeGetObject(recognizer, 'view');
  }
  // Methods with arguments. selector is the full ObjC selector; each method rebuilds it from the JS
  // form "first part + options".
  // Object arguments are left as null in the JSON, and their handles are passed separately at the
  // same indices.
  // Looks like a native object but has no handle: the native object hasn't been created yet. A
  // subclass builds its native object at construction like the class it extends (see
  // constructNative), so only one source is left:
  //   new UIWindow()   not yet bound to a scene
  // If it weren't rejected it would take the "plain value" path, the handle would be 0, native
  // would receive nil and then **silently do nothing**; measured, that's exactly what happens to
  // parent.addSubview(subclass instance). It is the same kind of error as a read-only property
  // failing silently, so it throws as well.
  //
  // The test is "a class registered by the runtime is on the prototype chain", not instanceof
  // NSObject: the upper-layer classes (WebSocket, Network…) extend EventTarget directly and don't
  // go through NSObject
  function isNativeClassInstance(value) {
    if (value === null || typeof value !== 'object') return false;
    if (typeof native.isPlatformObject === 'function' && native.isPlatformObject(value)) return true;
    if (typeof ctx.EventTarget === 'function' && value instanceof ctx.EventTarget) return true;
    for (let p = Object.getPrototypeOf(value); p !== null; p = Object.getPrototypeOf(p)) {
      if (nativeClassNames.has(p.constructor)) return true;
    }
    return false;
  }
  function rejectUnbacked(value, where) {
    if (isNativeClassInstance(value)) {
      const name = (value.constructor && value.constructor.name) || 'object';
      throw new TypeError(
        where + ': ' + name + ' has no native object yet, so it cannot be passed as an argument');
    }
  }
  function splitArgs(args, where) {
    const list = args || [];
    const values = [];
    const handles = [];
    for (const a of list) {
      const h = handleOf(a);
      const isObject = h !== undefined;
      if (!isObject) rejectUnbacked(a, where || 'call');
      values.push(isObject ? null : a);
      handles.push(isObject ? h : 0);
    }
    return { values, handles };
  }
  function nativeCall(obj, selector, args) {
    requireNative(obj, selector);
    const { values, handles } = splitArgs(args, selector);
    return JSON.parse(
      native.call(handleOf(obj), selector, values, handles));
  }
  function nativeCallObject(obj, selector, args) {
    requireNative(obj, selector);
    const { values, handles } = splitArgs(args, selector);
    const result =
      native.callObj(handleOf(obj), selector, values, handles);
    return result === undefined ? null : result;
  }
  // Writable property holding an array of native objects. The value is passed as one handle per
  // element, the same path as array arguments to methods
  function nativeSetObjectArray(obj, name, values) {
    requireNative(obj, name);
    const list = Array.from(values || []);
    const handles = list.map((v) => {
      const h = handleOf(v);
      if (v == null) return 0;
      if (h === undefined) rejectUnbacked(v, name);
      return h || 0;
    });
    native.setObjArray(handleOf(obj), name, handles);
  }
  function nativeGetObjectArray(obj, name) {
    requireNative(obj, name);
    return native.getObjArray(handleOf(obj), name);
  }
  // Methods that return an array of native objects. Argument rules are the same as nativeCall
  function nativeCallObjectArray(obj, selector, args) {
    requireNative(obj, selector);
    const { values, handles } = splitArgs(args, selector);
    return native.callObjArray(handleOf(obj), selector, values, handles);
  }
  // Class methods with arguments, such as UIFont.systemFontOfSize(17)
  function nativeClassCall(className, selector, args) {
    const { values, handles } = splitArgs(args, className + '.' + selector);
    const result =
      native.classCall(className, selector, values, handles);
    return result === undefined ? null : result;
  }
  // Class methods whose return value is not a native object, such as CATransaction.begin()
  function nativeClassCallValue(className, selector, args) {
    const { values, handles } = splitArgs(args, className + '.' + selector);
    return JSON.parse(
      native.classCallValue(className, selector, values, handles));
  }
  // Class-level properties (ObjC's @property(class, readonly)). There is no instance; the class
  // name locates it.
  function nativeClassObject(className, name) {
    const result = native.classObjProp(className, name);
    return result === undefined ? null : result;
  }
  // Constructing a native object from JS: `this` exists first, then native creates the object and
  // binds it to `this`. The opposite direction from the wrapper factory, where the native object
  // exists first and the JS wrapper is built afterwards.
  function constructNative(wrapper, builtAs, className, args) {
    // Called once for every class in the constructor chain; only the level of the native class
    // nearest to the class being `new`ed builds anything. For `class Card extends UIView`, that is
    // UIView: native builds a plain UIView, and the Card instance is its wrapper.
    // A new class just copies this line, without having to decide "will another class extend it"; a
    // rule like that was once missed (UINavigationController) and once copied wrong (UIButton).
    if (nativeClasses[className] !== nearestNative(builtAs)) return;
    // Split the same way as the method channel: scalars go into values, objects into handles, with
    // null left in values at object positions. Passing only handles would make it impossible to
    // `new` a class that takes strings or numbers (CAMediaTimingFunction, the spring's
    // perceptual-duration initializer and WebSocket's url all need that)
    const { values, handles } = splitArgs(args, 'new ' + className);
    const handle = native.construct(className, values, handles, wrapper);
    // If it can't be built, throw rather than leave an empty shell without a handle: every later
    // touch of such an object reports "not connected to a scene yet", which hides that the real
    // cause was this construction step
    if (!handle) {
      throw new TypeError('cannot construct ' + className + ' with these arguments');
    }
    Object.defineProperty(wrapper, kHandle, { value: handle });
  }

  // Construction is allowed only when native creates the object. Used for objects the system hands
  // out (scenes, sessions).
  // Before the native object exists, no access other than windowScene has any fact to go on; rather
  // than return a made-up value, throw.
  // "No native object" comes in two kinds with completely different causes, so they are reported
  // separately:
  //   went through a constructor, not bound yet  -> only new UIWindow() waiting for a scene;
  //                                                 a **legitimate** state
  //   never went through any constructor         -> made by Object.create(X.prototype): right
  //                                                 prototype chain, no internal state at all.
  //                                                 Chrome reports Illegal invocation for this,
  //                                                 and we match it
  // The test is kListeners: it is installed by EventTarget's constructor (and by the wrapper
  // factory) and is missing on objects that bypassed construction.
  function requireNative(obj, what) {
    if (handleOf(obj) !== undefined) return;
    if (obj[kListeners] === undefined &&
        !(typeof native.isPlatformObject === 'function' && native.isPlatformObject(obj))) {
      throw new TypeError(what + ': Illegal invocation');
    }
    throw new TypeError(
      what + ': this object is not connected to a scene yet, so no native object exists');
  }

  // Subclassing native classes lives in the JS layer only: native always builds the native class
  // nearest on the prototype chain, and the native world has no type for the JS subclass. Methods a
  // subclass overrides only take effect for JS's own calls; the system never calls them, and
  // anything the system has to tell JS goes through events and the override points. So native
  // holds no JS objects.
  //
  // The native class nearest to cls on the prototype chain (cls itself if it is a native class)
  function nearestNative(cls) {
    let c = cls;
    while (typeof c === 'function' && !nativeClassNames.has(c)) c = Object.getPrototypeOf(c);
    return typeof c === 'function' ? c : undefined;
  }
  // The name of that class, for error messages: a subclass of a class that can't be new'd is
  // reported under the native class's name
  function nativeNameOf(newTarget) {
    return nativeClassNames.get(nearestNative(newTarget)) || 'this class';
  }

  // Classes that only the runtime's wrapper factory can build (UIColor, CALayer, scenes…). The
  // factory doesn't go through the constructor, so this throws unconditionally.
  function nativeOnly(newTarget) {
    throw new TypeError(
      'Illegal constructor: ' + nativeNameOf(newTarget) + ' is created by the runtime, not by new');
  }

  // Empty shells in the inheritance chain: there is no usable init on the ObjC side, so they can't
  // be constructed directly, but they must not block constructible subclasses. Inside a subclass's
  // super(), new.target is the subclass; a JS subclass of the shell itself has nothing to build
  // either.
  function shellOnly(newTarget, cls, name) {
    if (nearestNative(newTarget) === cls) {
      throw new TypeError('Illegal constructor: ' + name + ' cannot be constructed');
    }
  }

  // ---- Structs ----
  // In ObjC structs are passed by value, and `view.frame.x = 10` is a compile error (it would
  // modify a temporary copy). JS has no value types; with a plain object this line would **silently
  // do nothing**, so every field is defined as an accessor with a setter, and assigning throws.
  // Object.freeze isn't used: freezing only throws in strict mode, and the user's JS is an ordinary
  // script.

  // ---- Blocks: a piece of JS that native runs right away ----
  //
  // UIKit has a family of APIs that take a block and run it inside the call (UIView animation's
  // animations, performWithoutAnimation). JS functions can't cross the bridge, so the function is
  // registered under a number that is passed over, and native calls back by that number inside its
  // block (NacreCallBlock).
  const blocks = new Map();
  let nextBlock = 1;
  // once: unregister automatically after the first call (for things like animation-completion
  // notifications, which native calls only once)
  function registerBlock(fn, once) {
    const id = nextBlock++;
    blocks.set(id, { fn, once: once === true });
    return id;
  }
  function releaseBlock(id) { blocks.delete(id); }
  native.setBlockSink(function (id, argsJSON) {
    const entry = blocks.get(id);
    // The number has already been unregistered: a late call from native, ignore it
    if (entry === undefined) return;
    if (entry.once) blocks.delete(id);
    const args = JSON.parse(argsJSON);
    entry.fn(...(Array.isArray(args) ? args : []));
  });
  // The run-right-away kind: invoke(id) calls native, native calls back fn inside it, and when
  // invoke returns fn has already finished; the number is unregistered right after.
  //
  // An exception thrown by fn **reaches the caller unchanged**, the same effect as throwing inside
  // [].forEach. It can't pass through the native layer directly (UIKit's block sits in between), so
  // it is caught here and rethrown after native returns
  function callWithBlock(fn, invoke) {
    let failed = false;
    let failure;
    const id = registerBlock(function () {
      try {
        fn.apply(undefined, arguments);
      } catch (err) {
        failed = true;
        failure = err;
      }
    });
    try {
      invoke(id);
    } finally {
      releaseBlock(id);
    }
    if (failed) throw failure;
  }

  // What this part provides to the others
  Object.assign(ctx, {
    anchorOf,
    callWithBlock,
    constraintOf,
    constructNative,
    defineNativeClass,
    describeValue,
    disown,
    extendNativePrototype,
    gestureViewOf,
    handleOf,
    nativeCall,
    nativeCallAsync,
    nativeCallObject,
    nativeCallObjectArray,
    nativeCallVoid,
    nativeClassCall,
    nativeClassCallValue,
    nativeClassNames,
    nativeClassObject,
    nativeClasses,
    nativeGet,
    nativeGetObject,
    nativeGetObjectArray,
    nativeGetOwned,
    nearestNative,
    nativeNameOf,
    nativeOnly,
    nativeSet,
    nativeSetObject,
    nativeSetObjectArray,
    registerBlock,
    releaseBlock,
    nativeSetOwned,
    own,
    ownAll,
    ownOne,
    ownedValue,
    parentControllerOf,
    requireNative,
    shellOnly,
    subscribeNative,
    superviewOf,
    toBoolean,
    toInteger,
    toNumber,
    toNumberOrName,
    toNumbersOrNull,
    toText,
    toTextOrNull,
  });
})
