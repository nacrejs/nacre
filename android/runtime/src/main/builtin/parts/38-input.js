// Text input: EditText (extends TextView), and focus on View (focusable, isFocused, focus(),
// blur(), the focus / blur events). The native side is InputDomain.kt and NacreEditText.kt.
//
// This is one part of the built-in scripts: the whole file is a single function expression; the
// runtime compiles and runs the parts in file name order, and calls each resulting function once
// with the shared ctx.
//
// Following the general rules for binding classes:
// - Settings are all states (authoritative in JS, writable even while free); text and selection,
//   which the user changes, are states the system also changes: read native while attached, read
//   back into JS when detached. isFocused is a layout value (null while free); focus() and blur()
//   are actions (throw InvalidStateError while free).
// - Java's inputType / imeOptions are bitmasks; here they are split into several states that each
//   say one thing (inputType, isMultiline, autoCapitalize, isAutoCorrectEnabled,
//   isSuggestionsEnabled, imeAction), and native combines them on attach.
// - Java's two switches setFocusable / setFocusableInTouchMode are entangled (turning on the second
//   also turns on the first, turning off the first also turns off the second), so they are combined
//   into one focusable whose four values are the four reachable combinations.
//
// Further rules:
// - The selection is one state, selection: { start, end } (UTF-16 indices)
// - The action key (and the hardware enter key) is the imeaction event (ImeActionEvent, carrying
//   action), dispatched synchronously; preventDefault() skips the system's default action
// - beforeinput (BeforeInputEvent: start, end, data, isComposing) is dispatched synchronously and
//   is cancelable; it is not cancelable while the input method is composing; only user input
//   dispatches it, writing text from code does not
// - Text inputs are tappable by default: without default styling Java's EditText cannot get focus
//   by touch (measured), so the runtime sets it to focusableInTouchMode when creating it
(function (ctx) {
  'use strict';

  const {
    Activity,
    Event,
    attachedNative,
    colorState,
    define,
    defineEventClass,
    defineNativeClass,
    defineViewState,
    describeValue,
    enumProperty,
    isDestroyed,
    kSubscribe,
    kView,
    nativeCall,
    nativeCallObject,
    nativeGet,
    nativeSet,
    parseColor,
    reapplyStates,
    refineViewState,
    requireAttached,
    subscribeNative,
    toInteger,
    toText,
    toTextOrNull,
  } = ctx;
  const { View, TextView } = globalThis;

  // ---- Focus on View ----

  // Whether it can get focus: 'auto' (Java's FOCUSABLE_AUTO: if clickable it can get focus from the
  // keyboard and arrow keys), 'notFocusable', 'focusable' (keyboard and arrow keys can, tapping on
  // a touchscreen cannot), 'focusableInTouchMode' (tapping on a touchscreen can too). Ordered after
  // the text group's isTextSelectable (580): selectability changes these two switches along the
  // way, and a written focusable takes precedence
  defineViewState(View, 'focusable', {
    order: 805,
    initial: 'auto',
    convert: (v, what) => enumProperty('focusable', v, what),
    apply: (standIn, value) => nativeSet(standIn, 'focusable', value),
  });

  // Whether it has focus now: a layout value, null while free
  Object.defineProperty(View.prototype, 'isFocused', {
    get() {
      const standIn = attachedNative(this);
      return standIn === null ? null : nativeGet(standIn, 'isFocused');
    },
    enumerable: false,
    configurable: true,
  });

  // Currently focused JS view in this activity (Activity.getCurrentFocus()); null if none or
  // outside JS views
  Object.defineProperty(Activity.prototype, 'currentFocus', {
    get() {
      if (isDestroyed(this)) return null;
      const found = nativeCallObject(this, '@currentFocus', []);
      return found !== null && found[kView] !== undefined ? found : null;
    },
    enumerable: false,
    configurable: true,
  });

  // Currently focused JS view inside this view's subtree (View.findFocus()); null while free or if
  // none
  define(View.prototype, 'findFocus', function findFocus() {
    const standIn = attachedNative(this);
    if (standIn === null) return null;
    const found = nativeCallObject(standIn, 'findFocus', []);
    return found !== null && found[kView] !== undefined ? found : null;
  });

  // Take focus: true if it got it. When a text input gets focus (with showSoftInputOnFocus true),
  // the keyboard appears
  define(View.prototype, 'focus', function focus() {
    return nativeCall(requireAttached(this, 'focus'), 'focus', []);
  });
  // Give up focus (when it or a view inside it has focus). If the focus given up is a text input's,
  // the keyboard is hidden
  define(View.prototype, 'blur', function blur() {
    nativeCall(requireAttached(this, 'blur'), 'blur', []);
  });

  // focus / blur are reported to native, everything else goes to the original one
  const focusTypes = new Set(['focus', 'blur']);
  const baseSubscribe = View.prototype[kSubscribe];
  define(View.prototype, kSubscribe, function (type, on) {
    if (focusTypes.has(type)) subscribeNative(this, type, on);
    else baseSubscribe.call(this, type, on);
  });

  // ---- Event classes ----

  // The user is about to change the input's content: replace the range [start, end) with data
  // (UTF-16 indices; data is the empty string for deletions). Dispatched synchronously before the
  // change; cancelable when not composing
  defineEventClass('BeforeInputEvent', Event, {
    start: ['integer', 0],
    end: ['integer', 0],
    data: ['string', ''],
    isComposing: ['boolean', false],
  });
  // The action key on the keyboard was pressed (or the hardware enter key). action is the action
  // the system reports (an imeAction name; 'unspecified' for hardware enter)
  defineEventClass('ImeActionEvent', Event, {
    action: ['string', 'unspecified'],
  });

  // ---- EditText ----

  // Takes no arguments and starts out free (10-view.js's View records that an EditText is created
  // on attach)
  class EditText extends TextView {}
  defineNativeClass('EditText', EditText);

  // A few inherited states differ on text inputs: the user changes text (read native while
  // attached); clickable and long-clickable by default (measured); focusable by tapping by default
  refineViewState(EditText, 'text', {
    convert: (v) => toText(v),
    apply: (standIn, value) => nativeSet(standIn, 'text', value),
    read: (standIn) => nativeGet(standIn, 'text'),
    release: undefined,
    units: undefined,
  });
  refineViewState(EditText, 'isClickable', { initial: true });
  refineViewState(EditText, 'isLongClickable', { initial: true });
  refineViewState(EditText, 'focusable', { initial: 'focusableInTouchMode' });

  // After writing text the caret goes back to 0 (that is what Java does, measured): while free, the
  // selection JS records goes back to 0 too
  {
    const textState = Object.getOwnPropertyDescriptor(TextView.prototype, 'text');
    Object.defineProperty(EditText.prototype, 'text', {
      get: textState.get,
      set(v) {
        textState.set.call(this, v);
        this[kView].values.delete('selection');
      },
      enumerable: false,
      configurable: true,
    });
  }

  // Selection: { start, end }, UTF-16 indices, frozen. A caret has start equal to end
  const NO_SELECTION = Object.freeze({ start: 0, end: 0 });
  function selectionValue(v, what) {
    if (v === null || typeof v !== 'object') {
      throw new TypeError(what + ': expected an object like { start, end }, got ' + describeValue(v));
    }
    if (v.start === undefined || v.end === undefined) throw new TypeError(what + ': start and end are both required');
    const start = toInteger(v.start, what + '.start');
    const end = toInteger(v.end, what + '.end');
    if (start < 0 || end < 0) throw new RangeError(what + ': ' + start + ', ' + end + ' has a negative index');
    if (start > end) throw new RangeError(what + ': start ' + start + ' is after end ' + end);
    return Object.freeze({ start, end });
  }
  defineViewState(EditText, 'selection', {
    order: 610,
    initial: NO_SELECTION,
    convert: selectionValue,
    apply: (standIn, value) => nativeCall(standIn, '@select', [value.start, value.end]),
    read: (standIn) => {
      const [start, end] = nativeGet(standIn, 'selection');
      return Object.freeze({ start, end });
    },
  });
  // Clamped to the current content length when written (Java throws when out of range)
  {
    const state = Object.getOwnPropertyDescriptor(EditText.prototype, 'selection');
    Object.defineProperty(EditText.prototype, 'selection', {
      get: state.get,
      set(v) {
        const value = selectionValue(v, 'selection');
        const length = this.text.length;
        state.set.call(this, { start: Math.min(value.start, length), end: Math.min(value.end, length) });
      },
      enumerable: false,
      configurable: true,
    });
  }

  // The hint shown when there is no content; null means none
  defineViewState(EditText, 'hint', {
    order: 600,
    initial: null,
    convert: (v) => toTextOrNull(v),
    apply: (standIn, value) => nativeSet(standIn, 'hint', value),
  });
  // The hint color (measured as #00000099 without default styling)
  defineViewState(EditText, 'hintTextColor', {
    order: 600,
    initial: '#00000099',
    convert: colorState,
    apply: (standIn, value) => nativeSet(standIn, 'hintTextColor', parseColor(value)),
  });

  // The kind of input and several switches: native combines them into Java's inputType. Ordered
  // after the text group's maxLines / minLines (570): for single-line Java changes them to 1, and
  // single-line wins; when switching back to multi-line Java leaves minLines = 1, so the values JS
  // recorded are set again The non-password kinds in the text class: isMultiline only takes effect
  // for them
  const multilineTypes = new Set(['text', 'uri', 'email', 'emailSubject', 'shortMessage', 'longMessage', 'personName',
                                  'postalAddress', 'webEditText', 'filter', 'phonetic', 'webEmail']);
  const isMultilineNow = (view) => view.isMultiline && multilineTypes.has(view.inputType);
  function applyInputType(standIn, value, page, view) {
    nativeCall(standIn, '@inputType',
               [view.inputType, view.isMultiline, view.autoCapitalize, view.isAutoCorrectEnabled, view.isSuggestionsEnabled]);
    if (isMultilineNow(view)) reapplyStates(view, page, ['maxLines', 'minLines'], true);
  }
  defineViewState(EditText, 'inputType', {
    order: 600,
    initial: 'text',
    convert: (v, what) => enumProperty('inputType', v, what),
    apply: applyInputType,
  });
  // Multi-line (Java is multi-line without default styling, measured). Only takes effect for
  // text-class, non-password inputType values; all others are single-line
  defineViewState(EditText, 'isMultiline', {
    order: 600,
    initial: true,
    convert: (v) => Boolean(v),
    apply: applyInputType,
  });
  defineViewState(EditText, 'autoCapitalize', {
    order: 600,
    initial: 'none',
    convert: (v, what) => enumProperty('autoCapitalize', v, what),
    apply: applyInputType,
  });
  defineViewState(EditText, 'isAutoCorrectEnabled', {
    order: 600,
    initial: false,
    convert: (v) => Boolean(v),
    apply: applyInputType,
  });
  defineViewState(EditText, 'isSuggestionsEnabled', {
    order: 600,
    initial: true,
    convert: (v) => Boolean(v),
    apply: applyInputType,
  });
  // The action key on the keyboard
  defineViewState(EditText, 'imeAction', {
    order: 600,
    initial: 'unspecified',
    convert: (v, what) => enumProperty('imeAction', v, what),
    apply: (standIn, value) => nativeSet(standIn, 'imeAction', value),
  });
  // How many characters (UTF-16 code units) the user can type at most; null is unlimited. Only
  // limits user input; text written from code is not truncated (same as the Web)
  defineViewState(EditText, 'maxLength', {
    order: 600,
    initial: null,
    convert: (v, what) => {
      if (v == null) return null;
      const n = toInteger(v, what);
      if (n < 0) throw new RangeError(what + ': ' + n + ' is negative; expected 0 or more');
      return n;
    },
    apply: (standIn, value) => nativeSet(standIn, 'maxLength', value),
  });
  // Whether the keyboard appears when it gets focus (by tapping it or by focus())
  defineViewState(EditText, 'showSoftInputOnFocus', {
    order: 600,
    initial: true,
    convert: (v) => Boolean(v),
    apply: (standIn, value) => nativeSet(standIn, 'showSoftInputOnFocus', value),
  });
  defineViewState(EditText, 'isCursorVisible', {
    order: 600,
    initial: true,
    convert: (v) => Boolean(v),
    apply: (standIn, value) => nativeSet(standIn, 'isCursorVisible', value),
  });

  // The text input's events are reported to native; everything else goes to TextView's (looked up
  // at call time, so later parts' changes are picked up)
  const editTextEvents = new Set(['beforeinput', 'input', 'selectionchange', 'imeaction']);
  define(EditText.prototype, kSubscribe, function (type, on) {
    if (editTextEvents.has(type)) subscribeNative(this, type, on);
    else TextView.prototype[kSubscribe].call(this, type, on);
  });
})
