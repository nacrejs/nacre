// Foundations of views: the free / attached mechanism, the view tree, an activity's content,
// and the most basic classes: Activity, View, ViewGroup, LinearLayout, TextView. The native
// side is ViewDomain.kt.
//
// This is one part of the built-in scripts: the whole file is a single function expression; the
// runtime compiles and runs the parts in file name order, and calls each resulting function once
// with the shared ctx.
//
// Rules:
//
// - A view starts out **free**: new takes no arguments, there is no native object, and it belongs
//   to no activity. Only when put into an activity's tree (by writing activity.contentView, or by
//   adding it to an attached parent) is it **attached**: only then is the native object created,
//   using that activity. Once taken out it is treated as free again.
// - Each view has two objects: the public object JS holds (never bound to native), and the **native
//   stand-in** created on attach (internal, bound to the native object). Once the engine's wrapper
//   is bound to a native object it cannot be swapped, and moving to another activity requires
//   creating it again, hence the split.
// - The tree is kept in JS (children, parent). On attach, native children are arranged to match the
//   JS tree.
// - State (text, padding, orientation…) is authoritative in JS: while free only JS is
//   written; while attached, writing JS also sets it on native. On attach the written states
//   are set on native in registration order. Each group registers its states in its own file
//   with ctx.defineViewState.
// - Lengths are dp; while attached they are converted to whole pixels with the activity's density;
//   when the density or system font scale changes, the whole attached tree is set again.
//
// Button is not bound: it is just a TextView with the system theme's styling, with no capability a
// TextView lacks. JS classes can extend these classes, but inheritance exists only at the JS layer
// (see nearestNative in 01-bridge.js).
(function (ctx) {
  'use strict';

  const {
    EventTarget,
    IGNORE,
    abstractOnly,
    addEventListenerOn,
    defineNativeClass,
    describeValue,
    enumProperty,
    kHandle,
    kOwner,
    kSubscribe,
    kView,
    makeWindowInsets,
    native,
    nativeCall,
    nativeClassNames,
    nativeGet,
    nativeOnly,
    nativeSet,
    nearestNative,
    notAttached,
    removeEventListenerOn,
    subscribeNative,
    toInteger,
    toText,
  } = ctx;

  // ---- Argument conversion ----

  // Number: Number(v); not a finite number throws TypeError (Web IDL's double)
  function toDouble(v, what) {
    const n = Number(v);
    if (!Number.isFinite(n)) throw new TypeError(what + ': expected a finite number, got ' + describeValue(v));
    return n;
  }

  // ---- Lengths: dp ↔ pixels ----
  //
  // Round half away from zero (symmetric for negatives); anything nonzero is at least 1 pixel, so a
  // thin line does not vanish at low density
  function px(page, dp) {
    const n = Math.round(Math.abs(dp) * page.density);
    return Math.sign(dp) * (dp !== 0 && n === 0 ? 1 : n);
  }
  // Use this for lengths Java takes as a float: no rounding, so animating translationX and the like
  // frame by frame does not stutter. Those Java takes as an int use px above
  function pxFloat(page, dp) {
    return dp * page.density;
  }
  function dp(page, pixels) {
    return pixels / page.density;
  }

  // ---- Activity record: content, density, system font scale ----

  const pages = new WeakMap();  // Activity -> { contentView, density, fontScale, standIns, pruneAt }
  // A destroyed activity: native has let go of it (or is about to), its members get values from JS,
  // contentView reads null, and no views can be put in it any more
  const destroyed = new WeakSet();

  function pageOf(activity) {
    let page = pages.get(activity);
    if (page === undefined) {
      const metrics = nativeGet(activity, '@metrics');
      // standIns: views that have had a stand-in created on this activity, held weakly (they do not
      // keep views alive). When the activity is destroyed, every view still holding a stand-in from
      // this activity drops it, including those that kept the stand-in when detached and are no
      // longer in the tree
      page = { contentView: null, density: metrics.density, fontScale: metrics.fontScale,
               standIns: new Set(), pruneAt: 64 };
      pages.set(activity, page);
      // Native reports density and system font scale changes here on the spot (the activity is
      // not recreated)
      addEventListenerOn(activity, '@metricschange', onMetricsChange);
    }
    return page;
  }

  // ---- View record ----

  function newViewState(nativeClass) {
    return {
      nativeClass,          // which native class to create on attach
      parent: null,         // parent view in JS
      children: [],         // child views in JS (only ViewGroup uses this)
      snapshot: null,       // frozen snapshot of children, set to null when the tree changes
      contentOf: null,      // which activity this is the contentView of
      activity: null,       // which activity it is attached to; null when free or detached
      standIn: null,        // stand-in: created on attach, kept when detached
      values: new Map(),    // states that have been written
      layoutPending: false, // attached, waiting for native layout (afterLayout states not set yet)
    };
  }

  function stateOf(obj, what) {
    const st = obj == null ? undefined : obj[kView];
    if (st === undefined) throw new TypeError(what + ': Illegal invocation');
    return st;
  }

  // Do something to each view in the whole subtree (including itself)
  function walk(view, fn) {
    fn(view);
    for (const child of view[kView].children) walk(child, fn);
  }

  // ---- State registration (each group uses this in its own file) ----
  //
  // defineViewState(Cls, name, { order, initial, convert, apply, units }):
  //   order    The order in which states are set on native on attach: smaller first, ties in
  //            registration order. Leave gaps: orientation 100, padding 300, text 500; background
  //            must come before padding (a background changes the padding)
  //   initial  The value read when never written. Must equal the default of a newly created native
  //            object: states that were never written are not set on native
  //   convert  (v, name) => the value to store. Converts and validates in JS on the spot: a wrong
  //            type throws right away; an invalid write in a property position (an enum name) logs
  //            a warning and returns IGNORE, leaving the value unchanged
  //   apply    (stand-in, value, activity, view) => sets it on native. Pass the stand-in to
  //            nativeSet / nativeCall; activity is { density, fontScale }; states combined into one
  //            call (the four paddings) read the others from the view
  //   units    'dp': set again when the density changes; 'sp': set again when the density or the
  //            system font scale changes; omitted: never set again
  //   release  (view, value) => when the view leaves the activity (detached, or the activity is
  //            destroyed), frees what this entry additionally holds on the native side (appearance
  //            group: the native object the background Drawable created on this activity). Omitted:
  //            nothing to free
  //   applyInitial  true: set on native using initial even if never written (on attach and on
  //            configuration changes). For native defaults that do not follow configuration
  //            changes: the font size the TextView theme gives is pixels rounded with the density
  //            and system font scale at creation time, and does not follow later system font scale
  //            changes (measured by the text group)
  //   placement true: read by the parent (the layout group's view.layout). Not set together with
  //            the other states on attach; place sets it after the native parent has arranged it,
  //            even if never written (using initial); see place
  //   read     (stand-in, activity, view) => native's current value. For states the system also
  //            changes (the touch group's isPressed): read native while attached; when detached (or
  //            the activity is destroyed), read the native value back into JS and record it only if
  //            it differs from what JS reads (a recorded value counts as written and is set on
  //            native on the next attach). While free, read the JS value
  //   afterLayout  true: can only be set after layout (the scroll group's scrollX / scrollY: before
  //            layout ScrollView clamps them to 0, measured). On attach and when set again on
  //            configuration changes, not set together with the other states; waits until this
  //            native view next finishes layout (OnLayoutChangeListener, dispatching @laidout
  //            synchronously) and then sets it; a write while attached also waits if native says it
  //            is still waiting for layout (content was just replaced). While waiting, both reads
  //            and read-backs give the JS value
  const ownStates = new Map();    // prototype -> what this prototype registered itself
  const statesCache = new Map();  // prototype -> with inherited ones, sorted (subclass refinements applied)
  // Subclass refinements of inherited states (refineViewState): prototype -> Map(name -> the
  // refined fields)
  const refinements = new Map();
  const byNameCache = new Map();  // prototype -> Map(name -> the effective entry)
  let serial = 0;

  function statesOf(proto) {
    let list = statesCache.get(proto);
    if (list !== undefined) return list;
    list = [];
    for (let p = proto; p !== null; p = Object.getPrototypeOf(p)) {
      const own = ownStates.get(p);
      if (own !== undefined) list.push(...own.map((entry) => refined(proto, entry)));
    }
    list.sort((x, y) => x.order - y.order || x.serial - y.serial);
    statesCache.set(proto, list);
    return list;
  }

  // The entry in effect on this prototype: walk up from it to the class that registered the state;
  // the nearest refinement wins
  function refined(proto, entry) {
    if (refinements.size === 0) return entry;
    for (let p = proto; p !== null && p !== entry.proto; p = Object.getPrototypeOf(p)) {
      const spec = refinements.has(p) ? refinements.get(p).get(entry.name) : undefined;
      if (spec !== undefined) return Object.assign({}, entry, spec);
    }
    return entry;
  }

  // The entry used for reads and writes: the registered one unless a subclass refined it
  function effective(view, entry) {
    if (refinements.size === 0) return entry;
    const proto = Object.getPrototypeOf(view);
    let byName = byNameCache.get(proto);
    if (byName === undefined) {
      byName = new Map(statesOf(proto).map((e) => [e.name, e]));
      byNameCache.set(proto, byName);
    }
    return byName.get(entry.name) || entry;
  }

  // refineViewState(Cls, name, { initial, read, apply, convert }): a subclass refines an inherited
  // state. Only the given fields are replaced; the rest follow the parent class's registration. Use
  // it when a subclass's default differs from the parent's (text fields are clickable by default),
  // or when the system also changes this state on the subclass (the user edits a text field's text,
  // so it must read native). Applies only to this subclass and its subclasses
  function refineViewState(Cls, name, spec) {
    const proto = Cls.prototype;
    let found = false;
    for (let p = Object.getPrototypeOf(proto); p !== null && !found; p = Object.getPrototypeOf(p)) {
      const own = ownStates.get(p);
      found = own !== undefined && own.some((e) => e.name === name);
    }
    if (!found) throw new TypeError('refineViewState: ' + Cls.name + ' inherits no view state "' + String(name) + '"');
    if (!refinements.has(proto)) refinements.set(proto, new Map());
    refinements.get(proto).set(name, spec);
    statesCache.clear();
    byNameCache.clear();
  }

  // Updates an existing view state entry defined on Cls itself (used when a later part extends a
  // state such as TextView.text accepting SpannableStringBuilder).
  function refineOwnState(Cls, name, spec) {
    const proto = Cls.prototype;
    const own = ownStates.get(proto);
    const idx = own ? own.findIndex((e) => e.name === name) : -1;
    if (idx < 0) throw new TypeError('refineOwnState: ' + Cls.name + ' has no own view state "' + String(name) + '"');
    own[idx] = Object.assign({}, own[idx], spec);
    statesCache.clear();
    byNameCache.clear();
  }

  // Set several states on native again on the spot: used when native changing one state also
  // changes others (switching a text field between single-line and multi-line makes Java change
  // maxLines / minLines). Called inside another state's apply, with the activity that apply
  // received (also works during attach). includeInitial: also set the ones never written, using
  // their defaults
  function reapplyStates(view, page, names, includeInitial) {
    const st = view[kView];
    if (st.standIn === null) return;
    for (const entry of statesOf(Object.getPrototypeOf(view))) {
      if (!names.includes(entry.name)) continue;
      const written = st.values.has(entry.name);
      if (!written && !includeInitial) continue;
      entry.apply(st.standIn, written ? st.values.get(entry.name) : entry.initial, page, view);
    }
  }

  function defineViewState(Cls, name, spec) {
    const entry = {
      proto: Cls.prototype,
      name,
      order: spec.order,
      initial: spec.initial,
      convert: spec.convert,
      apply: spec.apply,
      units: spec.units,
      release: spec.release,
      applyInitial: spec.applyInitial === true,
      placement: spec.placement === true,
      read: spec.read,
      afterLayout: spec.afterLayout === true,
      serial: serial++,
    };
    const proto = Cls.prototype;
    if (!ownStates.has(proto)) ownStates.set(proto, []);
    ownStates.get(proto).push(entry);
    statesCache.clear();
    byNameCache.clear();
    Object.defineProperty(proto, name, {
      get() {
        const st = stateOf(this, name);
        const e = effective(this, entry);
        if (e.afterLayout && st.layoutPending) return st.values.has(name) ? st.values.get(name) : e.initial;
        if (e.read !== undefined && st.activity !== null) return e.read(st.standIn, pageOf(st.activity), this);
        return st.values.has(name) ? st.values.get(name) : e.initial;
      },
      set(v) {
        const st = stateOf(this, name);
        const e = effective(this, entry);
        const value = e.convert(v, name);
        if (value === IGNORE) return;
        // Store first, then set: states combined into one call (padding) need to read the new value
        // from the view. Restore if native rejects it
        const had = st.values.has(name);
        const old = st.values.get(name);
        st.values.set(name, value);
        if (st.activity === null) return;
        if (e.afterLayout && !laidOut(this, st, false)) return;
        try {
          e.apply(st.standIn, value, pageOf(st.activity), this);
        } catch (err) {
          if (had) st.values.set(name, old);
          else st.values.delete(name);
          throw err;
        }
      },
      enumerable: false,
      configurable: true,
    });
  }

  // Set written states on native. If filter is given, only the ones it picks (on configuration
  // changes, only those related to lengths and font sizes). Each entry has its own try, which only
  // guards against our own bugs: at write time JS already checked everything per "validate on the
  // spot" (type, name, range, combination), so native should not reject a stored value. If it does,
  // JS missed checking that kind of value: log a warning and skip the entry, so attaching does not
  // stop halfway; JS then reads back what was written while the screen shows native's previous
  // look. A write rejected by native while attached throws and leaves the value unchanged (the set
  // in define)
  function applyStates(view, st, page, filter) {
    let waiting = false;
    for (const entry of statesOf(Object.getPrototypeOf(view))) {
      const written = st.values.has(entry.name);
      if (!written && !entry.applyInitial) continue;
      if (filter !== undefined && !filter(entry)) continue;
      // Those that can only be set after layout: not in this pass; wait until native next finishes
      // layout (afterLaidOut)
      if (entry.afterLayout) {
        waiting = true;
        continue;
      }
      try {
        entry.apply(st.standIn, written ? st.values.get(entry.name) : entry.initial, page, view);
      } catch (err) {
        warnSkipped('could not apply ' + entry.name + ' to ' + view.constructor.name, err);
      }
    }
    if (waiting) laidOut(view, st, true);
  }

  // ---- States that can only be set after layout (afterLayout) ----
  //
  // Returns true if this native view has been laid out and is not waiting for layout (it can be
  // set on the spot). Otherwise asks native to dispatch @laidout synchronously the next time it
  // finishes layout (once only), returns false, and records that it is waiting. force: do not ask,
  // just wait for the next one (on attach and when the density changes: whether the native view
  // has been laid out at that point does not count), and request a layout to make sure there is a
  // next one
  const waitingViews = new WeakSet();  // views that have had an @laidout listener installed

  function laidOut(view, st, force) {
    if (st.layoutPending) return false;
    let ready;
    try {
      ready = nativeCall(st.standIn, '@whenLaidOut', [force]);
    } catch (err) {
      warnSkipped('could not wait for the layout of ' + view.constructor.name, err);
      return true;
    }
    if (ready === true) return true;
    st.layoutPending = true;
    if (!waitingViews.has(view)) {
      waitingViews.add(view);
      addEventListenerOn(view, '@laidout', afterLaidOut);
    }
    return false;
  }

  // Native finished layout (still within this layout pass, before drawing): set the written states
  // that can only be set after layout
  function afterLaidOut(e) {
    const view = e.target;
    const st = view[kView];
    if (!st.layoutPending) return;
    st.layoutPending = false;
    if (st.activity === null) return;
    const page = pageOf(st.activity);
    for (const entry of statesOf(Object.getPrototypeOf(view))) {
      if (!entry.afterLayout || !st.values.has(entry.name)) continue;
      try {
        entry.apply(st.standIn, st.values.get(entry.name), page, view);
      } catch (err) {
        warnSkipped('could not apply ' + String(entry.name) + ' to ' + view.constructor.name, err);
      }
    }
  }

  // The view is about to leave the activity (still attached, stand-in still there): for states
  // the system also changes (those registered with read), read native's current value back into
  // JS. If filter is given, only the ones it picks (when the density changes, only those related
  // to lengths)
  function captureStates(view, filter) {
    const st = view[kView];
    if (st.activity === null || st.standIn === null) return;
    const page = pageOf(st.activity);
    for (const entry of statesOf(Object.getPrototypeOf(view))) {
      if (entry.read === undefined) continue;
      if (filter !== undefined && !filter(entry)) continue;
      // Still waiting for layout: native has not set it yet, so the JS value is the right one
      if (entry.afterLayout && st.layoutPending) continue;
      try {
        const value = entry.read(st.standIn, page, view);
        const current = st.values.has(entry.name) ? st.values.get(entry.name) : entry.initial;
        if (value !== current) st.values.set(entry.name, value);
      } catch (err) {
        warnSkipped('could not read ' + entry.name + ' of ' + view.constructor.name + ' back', err);
      }
    }
  }

  // The view leaves the activity: for written states registered with release, free what they
  // additionally hold on the native side
  function releaseStates(view) {
    const st = view[kView];
    for (const entry of statesOf(Object.getPrototypeOf(view))) {
      if (entry.release === undefined || !st.values.has(entry.name)) continue;
      try {
        entry.release(view, st.values.get(entry.name));
      } catch (err) {
        warnSkipped('could not release ' + entry.name + ' of ' + view.constructor.name, err);
      }
    }
  }

  // States read by the parent (placement): after a child is put into a parent and native has
  // arranged it too, set them on native according to the parent's type. Set even if never written
  // (using the initial value): when native changes parents it converts the old parent's parameters,
  // which are not the new parent's defaults. An activity's contentView has no parent; each group's
  // apply skips it itself
  const notPlacement = (entry) => !entry.placement;
  function place(view, page) {
    const st = view[kView];
    for (const entry of statesOf(Object.getPrototypeOf(view))) {
      if (!entry.placement) continue;
      try {
        entry.apply(st.standIn, st.values.has(entry.name) ? st.values.get(entry.name) : entry.initial, page, view);
      } catch (err) {
        warnSkipped('could not apply ' + entry.name + ' to ' + view.constructor.name, err);
      }
    }
  }

  function warnSkipped(what, err) {
    console.warn('[Nacre] ' + what + ' (' + (err instanceof Error ? err.name + ': ' + err.message : String(err)) +
                 '), skipped');
  }

  // ---- Stand-ins ----

  function createStandIn(view, st, activity) {
    const standIn = Object.create(null);
    standIn[kOwner] = view;
    standIn.activity = activity;
    const handle = native.construct(st.nativeClass, [null], [activity[kHandle]], standIn);
    if (!handle) throw new TypeError('cannot construct ' + st.nativeClass);
    Object.defineProperty(standIn, kHandle, { value: handle });
    st.standIn = standIn;
    rememberStandIn(activity, view);
  }

  // Record that this view has a stand-in on this activity. When the list grows, clean it up along
  // the way: views that were collected, stand-ins that no longer belong to this activity
  function rememberStandIn(activity, view) {
    const page = pageOf(activity);
    page.standIns.add(new WeakRef(view));
    if (page.standIns.size < page.pruneAt) return;
    for (const ref of page.standIns) {
      const v = ref.deref();
      const standIn = v === undefined ? null : v[kView].standIn;
      if (standIn === null || standIn.activity !== activity) page.standIns.delete(ref);
    }
    page.pruneAt = Math.max(64, page.standIns.size * 2);
  }

  // Install the listeners recorded in JS on native (on), or remove them. Each group's [kSubscribe]
  // calls subscribeNative, which subscribes on the stand-in when the view has one
  function listen(view, on) {
    for (const type of native.eventListenerTypes(view)) {
      try {
        view[kSubscribe](type, on);
      } catch (err) {
        warnSkipped('could not ' + (on ? 'add' : 'remove') + ' the "' + type + '" listener of ' +
                    view.constructor.name, err);
      }
    }
  }

  // Drop the stand-in: remove the listeners on native and take it out of its native parent. After
  // that it is collected, and the engine lets go of the native object
  function dropStandIn(view, st) {
    listen(view, false);
    try {
      nativeCall(st.standIn, '@detach', []);
    } catch (err) {
      warnSkipped('could not detach ' + view.constructor.name, err);
    }
    st.standIn = null;
  }

  // Arrange native children in this JS order
  function syncChildren(view, st) {
    try {
      nativeCall(st.standIn, '@setChildren', st.children.map((child) => child[kView].standIn));
    } catch (err) {
      warnSkipped('could not add the children of ' + view.constructor.name, err);
    }
  }

  // Take it out of its native parent (or the activity's content)
  function detachNative(view, st) {
    try {
      nativeCall(st.standIn, '@detach', []);
    } catch (err) {
      warnSkipped('could not detach ' + view.constructor.name, err);
    }
  }

  // ---- Attach ----
  //
  // The whole subtree, bottom up: create stand-ins (reuse stand-ins from the same activity, drop
  // and recreate those from other activities), set written states, arrange native children, install
  // listeners (state before events: installing click also changes clickable). Finally the caller
  // attaches the subtree's root to the activity or the attached parent, so the whole subtree is put
  // into the window only once
  function build(view, activity, page) {
    const st = view[kView];
    // Already attached to this activity (an attached view moving somewhere else): the native side
    // is fine, nothing to set again
    if (st.activity === activity) return;
    // The stand-in belongs to another activity (say it was attached on an activity that is now
    // destroyed and kept when detached): drop it and recreate it on this activity
    if (st.standIn !== null && st.standIn.activity !== activity) dropStandIn(view, st);
    const reused = st.standIn !== null;
    // A reused stand-in has its listeners removed first and installed again after the states are
    // set, so states always come before events
    if (reused) listen(view, false);
    else createStandIn(view, st, activity);
    for (const child of st.children) build(child, activity, page);
    applyStates(view, st, page, notPlacement);
    if (view[kContainer] === true && (reused || st.children.length > 0)) {
      syncChildren(view, st);
      for (const child of st.children) place(child, page);
    }
    listen(view, true);
  }

  function markAttached(view, activity) {
    walk(view, (v) => { v[kView].activity = activity; });
  }

  function markDetached(view) {
    walk(view, (v) => {
      captureStates(v);
      v[kView].activity = null;
      v[kView].layoutPending = false;
      releaseStates(v);
    });
  }

  // Take a view out of where it is now (a parent, or an activity's content). Only touches the
  // JS records
  function unlink(view, st) {
    if (st.parent !== null) {
      const pst = st.parent[kView];
      pst.children.splice(pst.children.indexOf(view), 1);
      pst.snapshot = null;
      st.parent = null;
    } else if (st.contentOf !== null) {
      pageOf(st.contentOf).contentView = null;
      st.contentOf = null;
    }
  }

  // ---- Density or system font scale changed ----

  function onMetricsChange(e) {
    const activity = e.target;
    const page = pages.get(activity);
    if (page === undefined) return;
    const metrics = nativeGet(activity, '@metrics');
    const densityChanged = metrics.density !== page.density;
    const fontScaleChanged = metrics.fontScale !== page.fontScale;
    const affected = (entry) => (entry.units === 'dp' ? densityChanged
      : entry.units === 'sp' ? densityChanged || fontScaleChanged : false);
    // States the system also changes (scroll position, translation changed by animation) are
    // first read back into JS with the old density; otherwise the resets below would set back the
    // old JS values
    if (page.contentView !== null) walk(page.contentView, (v) => captureStates(v, affected));
    page.density = metrics.density;
    page.fontScale = metrics.fontScale;
    if (page.contentView === null || (!densityChanged && !fontScaleChanged)) return;
    walk(page.contentView, (v) => applyStates(v, v[kView], page, affected));
  }

  // The activity is about to be destroyed (activitydestroy has been dispatched). After this native
  // lets go of this activity and every Java object created with it, whether or not JS still holds
  // them (NativeBridge.forgetActivity, queued behind the events already queued before the destroy).
  // So everything that is still needed is kept in JS here:
  // - The content is taken out and its stand-ins dropped; the content becomes free again and can be
  //   put into another activity and recreated. The native views go away with the activity; no need
  //   to take them apart one by one
  // - Views that kept this activity's stand-in when detached (no longer in the tree) drop it too
  // - What other groups registered with onActivityRelease: read the values at the moment of
  //   destruction (things like configuration)
  // - All native events subscribed on the activity are removed. Later subscribing and unsubscribing
  //   are only recorded in JS ([kSubscribe] checks destroyed)
  const releaseHooks = [];
  function onActivityRelease(hook) {
    releaseHooks.push(hook);
  }

  function releaseActivity(activity) {
    const page = pages.get(activity);
    if (page !== undefined) {
      const content = page.contentView;
      if (content !== null) {
        page.contentView = null;
        content[kView].contentOf = null;
        // Same as detaching (markDetached): while the stand-in is still there, free what each entry
        // additionally holds. Gesture recognizers must be released by the native view first;
        // otherwise the recognizers native keeps per view hold the activity, the activity holds
        // this view, and nothing can be released
        walk(content, (v) => {
          const st = v[kView];
          captureStates(v);
          if (st.standIn !== null) listen(v, false);
          st.activity = null;
          st.layoutPending = false;
          releaseStates(v);
          st.standIn = null;
        });
      }
      for (const ref of page.standIns) {
        const v = ref.deref();
        if (v === undefined) continue;
        const st = v[kView];
        if (st.standIn === null || st.standIn.activity !== activity) continue;
        listen(v, false);
        st.standIn = null;
      }
      page.standIns.clear();
      removeEventListenerOn(activity, '@metricschange', onMetricsChange);
      pages.delete(activity);
    }
    for (const hook of releaseHooks) {
      try {
        hook(activity);
      } catch (err) {
        warnSkipped('could not keep the last values of a destroyed Activity', err);
      }
    }
    listen(activity, false);
    destroyed.add(activity);
  }

  const isDestroyed = (activity) => destroyed.has(activity);

  // ---- Containers ----
  //
  // Views with children (kContainer is true on the prototype): ViewGroup, and the scroll views that
  // hold a single content view (not a ViewGroup in JS and without addView; see 36-scroll.js: a
  // container's limits are expressed through the shape of its API). On attach, native children are
  // arranged per the JS tree. The two below are the tree operations themselves (arguments already
  // checked); ViewGroup's addView / removeView and the scroll views' contentView both use them
  const kContainer = Symbol('container');

  // Put child into parent at position index. If child was elsewhere (under another parent, an
  // activity's content), it is moved over; when parent is attached, child's subtree is attached on
  // the spot to the same activity
  function adoptChild(parent, child, index) {
    const st = parent[kView];
    const cst = child[kView];
    const wasAttached = cst.activity !== null;
    unlink(child, cst);
    st.children.splice(index, 0, child);
    st.snapshot = null;
    cst.parent = parent;
    const activity = st.activity;
    if (activity !== null) {
      const page = pageOf(activity);
      build(child, activity, page);
      syncChildren(parent, st);
      place(child, page);
      markAttached(child, activity);
    } else if (wasAttached) {
      // Moving from an attached place to under a free parent: take it out on the native side
      detachNative(child, cst);
      markDetached(child);
    }
  }

  // Containers whose native children are added and removed by the system itself (lists: cells
  // are added, taken out and reused by the system as it scrolls). Children are still recorded in
  // the JS tree (parent, the whole subtree attached and detached together, set again when the
  // density changes), but the native side is not aligned with @setChildren (such containers do
  // not carry kContainer on their prototype). When parent is attached, child is created and its
  // placement set on the spot on the same activity, and the caller hands the native object to
  // the system. When placement is set on native, 31-layout.js hands it to the parent if the
  // parent carries kPlaceChild (the system's children cannot have their LayoutParams replaced,
  // only edited in place)
  const kPlaceChild = Symbol('placeChild');
  function adoptManagedChild(parent, child) {
    const st = parent[kView];
    const cst = child[kView];
    unlink(child, cst);
    st.children.push(child);
    st.snapshot = null;
    cst.parent = parent;
    const activity = st.activity;
    if (activity === null) return;
    const page = pageOf(activity);
    build(child, activity, page);
    place(child, page);
    markAttached(child, activity);
  }

  // Set an attached view's placement on native again: used when a container whose children the
  // system places itself has replaced its native object (a list moved to another activity), before
  // handing already created children to the new native object
  function placeView(view) {
    const st = view[kView];
    if (st.activity !== null) place(view, pageOf(st.activity));
  }

  // Take the child view child out of parent
  function dropChild(parent, child) {
    const cst = child[kView];
    unlink(child, cst);
    if (cst.activity !== null) {
      detachNative(child, cst);
      markDetached(child);
    }
  }

  // ---- A few more helpers for the groups ----

  // Returns the stand-in when attached, otherwise null. Layout values (layout results and the like)
  // are null while free
  function attachedNative(view) {
    const st = stateOf(view, 'attachedNative');
    return st.activity !== null ? st.standIn : null;
  }
  // Returns the stand-in when attached, otherwise throws InvalidStateError. For actions
  function requireAttached(view, what) {
    const st = stateOf(view, what);
    if (st.activity === null) throw notAttached(what);
    return st.standIn;
  }

  function requireView(v, what, cls) {
    if (!(v instanceof View) || v[kView] === undefined) {
      throw new TypeError("Failed to execute '" + what + "' on '" + cls + "': parameter 1 is not of type 'View'.");
    }
    return v[kView];
  }

  // ---- Activity: created by the system, cannot be new'ed ----

  // Events native actually dispatches on an activity
  const activityEvents = new Set(['windowinsetschange', '@metricschange']);

  class Activity extends EventTarget {
    constructor() {
      nativeOnly(new.target);
      super();
    }

    // Window insets (safe area): how much the status bar, navigation bar, cutout, keyboard… each
    // take up. Each read is a new snapshot. null before the window is attached to the screen (at
    // onCreate) because the system has not dispatched any yet; also null after the activity is
    // destroyed, since there is no window
    get windowInsets() {
      if (destroyed.has(this)) return null;
      const raw = nativeGet(this, 'windowInsets');
      return raw === null ? null : makeWindowInsets(raw);
    }

    // The activity's content. Writing a view attaches it: the whole tree is created on this
    // activity and the previous content is taken out; if the view was elsewhere (under another
    // parent, on another activity) it is moved over. Writing null takes it out. After the
    // activity is destroyed it reads null; writing a view throws InvalidStateError, and writing
    // null does nothing
    get contentView() {
      if (destroyed.has(this)) return null;
      return pageOf(this).contentView;
    }
    set contentView(view) {
      const next = view == null ? null : view;
      if (next !== null && (!(next instanceof View) || next[kView] === undefined)) {
        throw new TypeError("Failed to set the 'contentView' property on 'Activity': the value is not of type 'View'.");
      }
      if (destroyed.has(this)) {
        if (next === null) return;
        throw new ctx.DOMException("Failed to set the 'contentView' property on 'Activity': the activity has been destroyed",
                                   'InvalidStateError');
      }
      const page = pageOf(this);
      if (page.contentView === next) return;
      const old = page.contentView;
      if (next !== null) unlink(next, next[kView]);
      if (old !== null) {
        old[kView].contentOf = null;
        markDetached(old);
      }
      page.contentView = next;
      if (next === null) {
        nativeCall(this, '@setContent', [null]);
        return;
      }
      const st = next[kView];
      st.contentOf = this;
      build(next, this, page);
      nativeCall(this, '@setContent', [st.standIn]);
      markAttached(next, this);
    }

    // A destroyed activity no longer notifies native: native has let go of it, and no more events
    // will come
    [kSubscribe](type, on) {
      if (destroyed.has(this)) return;
      if (activityEvents.has(type)) subscribeNative(this, type, on);
    }
  }
  defineNativeClass('Activity', Activity);

  // ---- The View family ----

  // Events native actually dispatches. Other names are JS's own custom events and native need not
  // be told
  const viewEvents = new Set(['click']);

  class View extends EventTarget {
    // Takes no arguments (extra ones are ignored). It starts out free: record which native class to
    // create on attach (the nearest one on the prototype chain)
    constructor() {
      super();
      Object.defineProperty(this, kView, { value: newViewState(nativeClassNames.get(nearestNative(new.target))) });
    }

    // Which activity's tree it is attached to; null when free or detached
    get activity() { return stateOf(this, 'activity').activity; }

    // The parent view in JS: a ViewGroup, or a scroll view (this view is its contentView). An
    // activity's contentView has null as parent
    get parent() { return stateOf(this, 'parent').parent; }

    [kSubscribe](type, on) {
      if (viewEvents.has(type)) subscribeNative(this, type, on);
    }
  }
  defineNativeClass('View', View);

  // Padding: four dp values. start / end follow the layout direction (start is the left side
  // in left-to-right). Native only has one method that sets all four, so each one sets all
  // four together
  const paddingOrder = ['paddingStart', 'paddingTop', 'paddingEnd', 'paddingBottom'];
  for (const name of ['paddingTop', 'paddingBottom', 'paddingStart', 'paddingEnd']) {
    defineViewState(View, name, {
      order: 300,
      initial: 0,
      units: 'dp',
      convert: (v, what) => toDouble(v, what),
      apply: (standIn, value, page, view) => {
        nativeCall(standIn, '@padding', paddingOrder.map((n) => px(page, view[n])));
      },
    });
  }

  class ViewGroup extends View {
    constructor() {
      abstractOnly(new.target, ViewGroup);
      super();
    }

    // Children, as a frozen array. Each read returns the same array while the tree is unchanged,
    // and a new one after it changes
    get children() {
      const st = stateOf(this, 'children');
      if (st.snapshot === null) st.snapshot = Object.freeze(st.children.slice());
      return st.snapshot;
    }

    // Add a child. index is "its position after adding"; omitted means at the end. If child already
    // has a parent (or is some activity's content), it is moved over. When this view is attached,
    // child's subtree is attached on the spot to the same activity
    addView(child, options) {
      const st = stateOf(this, 'addView');
      if (arguments.length < 1) {
        throw new TypeError("Failed to execute 'addView' on 'ViewGroup': 1 argument required, but only 0 present.");
      }
      const cst = requireView(child, 'addView', 'ViewGroup');
      if (options != null && typeof options !== 'object' && typeof options !== 'function') {
        throw new TypeError("Failed to execute 'addView' on 'ViewGroup': parameter 2 is not of type 'object'.");
      }
      const o = options == null ? {} : options;
      const index = o.index === undefined ? undefined : toInteger(o.index, 'addView');
      for (let p = this; p !== null; p = p[kView].parent) {
        if (p === child) {
          throw new ctx.DOMException(
            "Failed to execute 'addView' on 'ViewGroup': the new child is this view or one of its ancestors",
            'HierarchyRequestError');
        }
      }
      const max = st.children.length - (cst.parent === this ? 1 : 0);
      const at = index === undefined ? max : index;
      if (at < 0 || at > max) {
        throw new RangeError("Failed to execute 'addView' on 'ViewGroup': index " + at +
                             ' is out of range [0, ' + max + ']');
      }
      adoptChild(this, child, at);
    }

    // Remove a child. Throws NotFoundError if it is not a child of this view
    removeView(child) {
      stateOf(this, 'removeView');
      if (arguments.length < 1) {
        throw new TypeError("Failed to execute 'removeView' on 'ViewGroup': 1 argument required, but only 0 present.");
      }
      const cst = requireView(child, 'removeView', 'ViewGroup');
      if (cst.parent !== this) {
        throw new ctx.DOMException(
          "Failed to execute 'removeView' on 'ViewGroup': the view is not a child of this view", 'NotFoundError');
      }
      dropChild(this, child);
    }

    // Remove all
    removeAllViews() {
      const st = stateOf(this, 'removeAllViews');
      const removed = st.children.slice();
      for (const child of removed) child[kView].parent = null;
      st.children.length = 0;
      st.snapshot = null;
      if (st.activity !== null) {
        syncChildren(this, st);
        for (const child of removed) markDetached(child);
      }
    }
  }
  defineNativeClass('ViewGroup', ViewGroup);
  Object.defineProperty(ViewGroup.prototype, kContainer, { value: true });

  class LinearLayout extends ViewGroup {}
  defineNativeClass('LinearLayout', LinearLayout);

  // Orientation. Native hands the names to JS at startup, so an invalid write logs a warning on the
  // spot, even while free
  defineViewState(LinearLayout, 'orientation', {
    order: 100,
    initial: 'horizontal',
    convert: (v, what) => enumProperty('orientation', v, what),
    apply: (standIn, value) => nativeSet(standIn, 'orientation', value),
  });

  class TextView extends View {}
  defineNativeClass('TextView', TextView);

  defineViewState(TextView, 'text', {
    order: 500,
    initial: '',
    convert: (v) => toText(v),
    apply: (standIn, value) => nativeSet(standIn, 'text', value),
  });

  Object.assign(ctx, {
    Activity,
    adoptChild,
    adoptManagedChild,
    attachedNative,
    defineViewState,
    dp,
    dropChild,
    isDestroyed,
    kContainer,
    kPlaceChild,
    onActivityRelease,
    pageOf,
    placeView,
    px,
    pxFloat,
    reapplyStates,
    refineOwnState,
    refineViewState,
    releaseActivity,
    requireAttached,
  });
})
