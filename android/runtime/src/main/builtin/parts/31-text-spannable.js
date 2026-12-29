// Extended TextView/EditText properties and SpannableStringBuilder helpers.
(function (ctx) {
  'use strict';

  const { define } = ctx;
  const { EditText, SpannableStringBuilder, TextView } = globalThis;

  // ---------- 1. TextView wrappers ----------

  const setAutoSizeJson = TextView.prototype._setAutoSizeJson;
  const setTextLocalesJson = TextView.prototype._setTextLocalesJson;
  delete TextView.prototype._setAutoSizeJson;
  delete TextView.prototype._setTextLocalesJson;

  const autoSizeDesc = Object.getOwnPropertyDescriptor(TextView.prototype, 'autoSize');
  Object.defineProperty(TextView.prototype, 'autoSize', {
    get() {
      const v = autoSizeDesc.get.call(this);
      if (v === null || v === undefined) return null;
      if (Array.isArray(v.sizes)) Object.freeze(v.sizes);
      return Object.freeze(v);
    },
    set(value) {
      if (value !== null && value !== undefined && (typeof value !== 'object' || Array.isArray(value))) {
        throw new TypeError('autoSize must be an object or null');
      }
      setAutoSizeJson.call(this, value == null ? 'null' : JSON.stringify(value));
    },
    enumerable: true,
    configurable: true,
  });

  const shadowDesc = Object.getOwnPropertyDescriptor(TextView.prototype, 'textShadow');
  Object.defineProperty(TextView.prototype, 'textShadow', {
    get() {
      return Object.freeze(shadowDesc.get.call(this));
    },
    enumerable: true,
    configurable: true,
  });

  const textLocalesDesc = Object.getOwnPropertyDescriptor(TextView.prototype, 'textLocales');
  Object.defineProperty(TextView.prototype, 'textLocales', {
    get() {
      const v = textLocalesDesc.get.call(this);
      return v === null ? null : Object.freeze(v);
    },
    set(value) {
      if (value !== null && value !== undefined && !Array.isArray(value)) {
        throw new TypeError('textLocales must be an array of strings or null');
      }
      setTextLocalesJson.call(this, value == null ? 'null' : JSON.stringify(value));
    },
    enumerable: true,
    configurable: true,
  });

  const textDesc = Object.getOwnPropertyDescriptor(TextView.prototype, 'text');
  if (textDesc && typeof textDesc.set === 'function') {
    Object.defineProperty(TextView.prototype, 'text', {
      get: textDesc.get,
      set(value) {
        if (value instanceof SpannableStringBuilder) {
          this.setSpannableText(value);
          return;
        }
        textDesc.set.call(this, value);
      },
      enumerable: true,
      configurable: true,
    });
  }

  // ---------- 2. EditText wrappers ----------

  const setSelectionRange = EditText.prototype._setSelectionRange;
  const setImeHintLocalesJson = EditText.prototype._setImeHintLocalesJson;
  delete EditText.prototype._setSelectionRange;
  delete EditText.prototype._setImeHintLocalesJson;

  const selectionDesc = Object.getOwnPropertyDescriptor(EditText.prototype, 'selection');
  Object.defineProperty(EditText.prototype, 'selection', {
    get() {
      return Object.freeze(selectionDesc.get.call(this));
    },
    set(value) {
      if (value === null || typeof value !== 'object') {
        throw new TypeError('selection must be an object { start, end }');
      }
      const s = Number(value.start);
      const e = Number(value.end);
      if (!Number.isInteger(s) || !Number.isInteger(e)) {
        throw new RangeError('selection start and end must be integers');
      }
      setSelectionRange.call(this, s, e);
    },
    enumerable: true,
    configurable: true,
  });

  const imeLocalesDesc = Object.getOwnPropertyDescriptor(EditText.prototype, 'imeHintLocales');
  Object.defineProperty(EditText.prototype, 'imeHintLocales', {
    get() {
      const v = imeLocalesDesc.get.call(this);
      return v === null ? null : Object.freeze(v);
    },
    set(value) {
      if (value !== null && value !== undefined && !Array.isArray(value)) {
        throw new TypeError('imeHintLocales must be an array of strings or null');
      }
      setImeHintLocalesJson.call(this, value == null ? 'null' : JSON.stringify(value));
    },
    enumerable: true,
    configurable: true,
  });

  // ---------- 3. SpannableStringBuilder helpers ----------

  const appendRaw = SpannableStringBuilder.prototype._appendRaw;
  const getSpansRaw = SpannableStringBuilder.prototype._getSpansRaw;
  delete SpannableStringBuilder.prototype._appendRaw;
  delete SpannableStringBuilder.prototype._getSpansRaw;

  define(SpannableStringBuilder.prototype, 'append', function append(text, spans, flags) {
    if (!(this instanceof SpannableStringBuilder)) {
      throw new TypeError('append: Illegal invocation');
    }
    const str = String(text);
    let arr = [];
    if (spans !== undefined && spans !== null) {
      arr = Array.isArray(spans) ? spans : [spans];
    }
    const flag = flags === undefined || flags === null ? 'exclusiveExclusive' : String(flags);
    return appendRaw.call(this, str, arr, flag);
  });

  define(SpannableStringBuilder.prototype, 'getSpans', function getSpans(options) {
    if (!(this instanceof SpannableStringBuilder)) {
      throw new TypeError('getSpans: Illegal invocation');
    }
    let start = 0;
    let end = this.length;
    if (options !== undefined && options !== null) {
      if (typeof options !== 'object') {
        throw new TypeError('getSpans: options must be an object');
      }
      if (options.start !== undefined) {
        start = Number(options.start);
        if (!Number.isInteger(start)) throw new RangeError('getSpans: start must be an integer');
      }
      if (options.end !== undefined) {
        end = Number(options.end);
        if (!Number.isInteger(end)) throw new RangeError('getSpans: end must be an integer');
      }
    }
    return Object.freeze(getSpansRaw.call(this, start, end));
  });
})
