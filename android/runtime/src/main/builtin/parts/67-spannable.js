// Rich text spans: SpannableStringBuilder and span classes (ForegroundColorSpan, BackgroundColorSpan,
// AbsoluteSizeSpan, RelativeSizeSpan, StyleSpan, UnderlineSpan, StrikethroughSpan, TypefaceSpan,
// ClickableSpan), plus extending TextView.text to accept SpannableStringBuilder.
// Native side is SpannableDomain.kt.
//
// This is one part of the built-in scripts: the whole file is a single function expression; the
// runtime compiles and runs the parts in file name order, and calls each resulting function once
// with the shared ctx.
(function (ctx) {
  'use strict';

  const {
    Event,
    EventTarget,
    addEventListenerOn,
    colorArgument,
    define,
    describeValue,
    dispatchEventOn,
    enumArgument,
    nativeCall,
    nativeSet,
    refineOwnState,
    requireInstance,
    toInteger,
    toNumber,
    toText,
  } = ctx;
  const { TextView, Typeface } = globalThis;

  // ---- Helpers ----

  function requireArgs(args, count, what) {
    if (args.length < count) {
      throw new TypeError("Failed to execute '" + what + "': " + count + ' argument' +
                          (count > 1 ? 's' : '') + ' required, but only ' + args.length + ' present.');
    }
  }
  const isObject = (v) => v !== null && typeof v === 'object';
  function optDictionary(v, where) {
    if (v == null) return {};
    if (!isObject(v)) throw new TypeError(where + ": options is not of type 'object', got " + describeValue(v));
    return v;
  }
  function positive(v, where) {
    const n = toNumber(v, where);
    if (n <= 0) throw new RangeError(where + ': expected a number greater than 0, got ' + n);
    return n;
  }

  // Internal span descriptor storage (non-enumerable Symbol so internal fields never leak onto objects)
  const kSpanSpec = Symbol('spanSpec');

  function makeSpan(instance, kind, spec) {
    Object.defineProperty(instance, kSpanSpec, { value: { kind, ...spec } });
  }

  // ---- Span classes ----

  class ForegroundColorSpan {
    constructor(color) {
      const where = "Failed to construct 'ForegroundColorSpan'";
      requireArgs(arguments, 1, where);
      const argb = colorArgument(where + ': color', color);
      makeSpan(this, 'foregroundColor', { color: toText(color), argb });
    }
    get color() { return this[kSpanSpec].color; }
  }
  define(globalThis, 'ForegroundColorSpan', ForegroundColorSpan);

  class BackgroundColorSpan {
    constructor(color) {
      const where = "Failed to construct 'BackgroundColorSpan'";
      requireArgs(arguments, 1, where);
      const argb = colorArgument(where + ': color', color);
      makeSpan(this, 'backgroundColor', { color: toText(color), argb });
    }
    get color() { return this[kSpanSpec].color; }
  }
  define(globalThis, 'BackgroundColorSpan', BackgroundColorSpan);

  class AbsoluteSizeSpan {
    constructor(size, options) {
      const where = "Failed to construct 'AbsoluteSizeSpan'";
      requireArgs(arguments, 1, where);
      const val = positive(size, where + ': size');
      const o = optDictionary(options, where);
      const fontScaling = o.fontScaling === undefined ? true : Boolean(o.fontScaling);
      makeSpan(this, 'absoluteSize', { size: val, fontScaling });
    }
    get size() { return this[kSpanSpec].size; }
    get fontScaling() { return this[kSpanSpec].fontScaling; }
  }
  define(globalThis, 'AbsoluteSizeSpan', AbsoluteSizeSpan);

  class RelativeSizeSpan {
    constructor(proportion) {
      const where = "Failed to construct 'RelativeSizeSpan'";
      requireArgs(arguments, 1, where);
      const val = positive(proportion, where + ': proportion');
      makeSpan(this, 'relativeSize', { proportion: val });
    }
    get proportion() { return this[kSpanSpec].proportion; }
  }
  define(globalThis, 'RelativeSizeSpan', RelativeSizeSpan);

  class StyleSpan {
    constructor(style) {
      const where = "Failed to construct 'StyleSpan'";
      requireArgs(arguments, 1, where);
      const name = enumArgument('spanStyle', style, where + ': style');
      makeSpan(this, 'style', { style: name });
    }
    get style() { return this[kSpanSpec].style; }
  }
  define(globalThis, 'StyleSpan', StyleSpan);

  class UnderlineSpan {
    constructor() {
      makeSpan(this, 'underline', {});
    }
  }
  define(globalThis, 'UnderlineSpan', UnderlineSpan);

  class StrikethroughSpan {
    constructor() {
      makeSpan(this, 'strikethrough', {});
    }
  }
  define(globalThis, 'StrikethroughSpan', StrikethroughSpan);

  class TypefaceSpan {
    constructor(typeface) {
      const where = "Failed to construct 'TypefaceSpan'";
      requireArgs(arguments, 1, where);
      requireInstance(typeface, Typeface, where + ': typeface');
      makeSpan(this, 'typeface', { typeface });
    }
    get typeface() { return this[kSpanSpec].typeface; }
  }
  define(globalThis, 'TypefaceSpan', TypefaceSpan);

  class ClickableSpan extends EventTarget {
    constructor(options) {
      const where = "Failed to construct 'ClickableSpan'";
      super();
      const o = optDictionary(options, where);
      let color = null;
      let argb = null;
      if (o.color != null) {
        argb = colorArgument(where + ': color', o.color);
        color = toText(o.color);
      }
      const isUnderlineText = o.isUnderlineText === undefined ? true : Boolean(o.isUnderlineText);
      makeSpan(this, 'clickable', { color, argb, isUnderlineText });
    }
    get color() { return this[kSpanSpec].color; }
    get isUnderlineText() { return this[kSpanSpec].isUnderlineText; }
  }
  define(globalThis, 'ClickableSpan', ClickableSpan);

  function requireSpan(span, where) {
    if (span == null || typeof span !== 'object' || span[kSpanSpec] === undefined) {
      throw new TypeError(where + ': expected a span object, got ' + describeValue(span));
    }
    return span;
  }

  // ---- SpannableStringBuilder ----

  const kBuilder = Symbol('spannableStringBuilder');

  function builderState(obj, where) {
    const st = obj == null ? undefined : obj[kBuilder];
    if (st === undefined) throw new TypeError(where + ': Illegal invocation');
    return st;
  }

  function checkRange(start, end, length, where) {
    if (start < 0 || end < 0 || start > length || end > length) {
      throw new RangeError(where + ': range [' + start + ', ' + end + '] is out of bounds [0, ' + length + ']');
    }
    if (start > end) {
      throw new RangeError(where + ': start (' + start + ') is greater than end (' + end + ')');
    }
  }

  // Computes the updated boundary position matching AOSP SpannableStringBuilder#updatedIntervalBound.
  function updatedIntervalBound(pos, repStart, repEnd, repLen, isPoint) {
    if (pos < repStart) return pos;
    if (pos > repEnd) return pos + (repLen - (repEnd - repStart));
    // Pure insertion: only POINT advances across newly inserted characters.
    if (repStart === repEnd) return isPoint ? repStart + repLen : repStart;
    if (repLen === 0) return repStart;
    if (isPoint) return pos > repStart ? repStart + repLen : repStart;
    return pos === repEnd ? repStart + repLen : repStart;
  }

  // Adjusts existing span [start, end] markers when replacing [repStart, repEnd] with replacement of length repLen,
  // matching Android SpannableStringBuilder#change boundary and SPAN_EXCLUSIVE_EXCLUSIVE removal rules.
  function adjustSpans(entries, repStart, repEnd, repLen) {
    if (repEnd === repStart && repLen === 0) return entries;
    const textIsRemoved = repLen === 0;
    const keep = [];
    for (const entry of entries) {
      // Only exclusiveExclusive spans collapse to removal inside [repStart, repEnd] (AOSP removeSpansForChange).
      if (repEnd > repStart &&
          entry.flags === 'exclusiveExclusive' &&
          entry.start >= repStart &&
          entry.start < repEnd &&
          entry.end <= repEnd &&
          (textIsRemoved || entry.start > repStart || entry.end < repEnd)) {
        continue;
      }
      const startIsPoint = entry.flags.startsWith('exclusive');
      const endIsPoint = entry.flags.endsWith('Inclusive');
      const s = updatedIntervalBound(entry.start, repStart, repEnd, repLen, startIsPoint);
      const e = Math.max(s, updatedIntervalBound(entry.end, repStart, repEnd, repLen, endIsPoint));
      entry.start = s;
      entry.end = e;
      keep.push(entry);
    }
    return keep;
  }

  class SpannableStringBuilder {
    constructor(text) {
      Object.defineProperty(this, kBuilder, {
        value: {
          text: text === undefined ? '' : toText(text),
          entries: [], // [{ span, start, end, flags }]
        },
      });
    }

    get length() { return builderState(this, 'length').text.length; }
    toString() { return builderState(this, 'toString').text; }

    append(text, spans, flags) {
      const where = "Failed to execute 'append' on 'SpannableStringBuilder'";
      requireArgs(arguments, 1, where);
      const st = builderState(this, where);
      const str = toText(text);
      const flagName = flags === undefined ? 'exclusiveExclusive' : enumArgument('spanFlag', flags, where + ': flags');
      const list = spans == null ? [] : (Array.isArray(spans) ? spans : [spans]);
      for (const s of list) requireSpan(s, where + ': span');
      const start = st.text.length;
      const end = start + str.length;
      st.entries = adjustSpans(st.entries, start, start, str.length);
      st.text += str;
      for (const s of list) this.setSpan(s, start, end, flagName);
      return this;
    }

    insert(whereIdx, text) {
      const where = "Failed to execute 'insert' on 'SpannableStringBuilder'";
      requireArgs(arguments, 2, where);
      const idx = toInteger(whereIdx, where + ': where');
      const st = builderState(this, where);
      checkRange(idx, idx, st.text.length, where);
      const str = toText(text);
      st.entries = adjustSpans(st.entries, idx, idx, str.length);
      st.text = st.text.slice(0, idx) + str + st.text.slice(idx);
      return this;
    }

    delete(startIdx, endIdx) {
      const where = "Failed to execute 'delete' on 'SpannableStringBuilder'";
      requireArgs(arguments, 2, where);
      const start = toInteger(startIdx, where + ': start');
      const end = toInteger(endIdx, where + ': end');
      const st = builderState(this, where);
      checkRange(start, end, st.text.length, where);
      st.entries = adjustSpans(st.entries, start, end, 0);
      st.text = st.text.slice(0, start) + st.text.slice(end);
      return this;
    }

    replace(startIdx, endIdx, text) {
      const where = "Failed to execute 'replace' on 'SpannableStringBuilder'";
      requireArgs(arguments, 3, where);
      const start = toInteger(startIdx, where + ': start');
      const end = toInteger(endIdx, where + ': end');
      const st = builderState(this, where);
      checkRange(start, end, st.text.length, where);
      const str = toText(text);
      st.entries = adjustSpans(st.entries, start, end, str.length);
      st.text = st.text.slice(0, start) + str + st.text.slice(end);
      return this;
    }

    setSpan(span, startIdx, endIdx, flags) {
      const where = "Failed to execute 'setSpan' on 'SpannableStringBuilder'";
      requireArgs(arguments, 3, where);
      const st = builderState(this, where);
      requireSpan(span, where + ': span');
      const start = toInteger(startIdx, where + ': start');
      const end = toInteger(endIdx, where + ': end');
      checkRange(start, end, st.text.length, where);
      const flagName = flags === undefined ? 'exclusiveExclusive' : enumArgument('spanFlag', flags, where + ': flags');
      const existing = st.entries.find((e) => e.span === span);
      if (existing !== undefined) {
        existing.start = start;
        existing.end = end;
        existing.flags = flagName;
      } else {
        st.entries.push({ span, start, end, flags: flagName });
      }
      return this;
    }

    removeSpan(span) {
      const where = "Failed to execute 'removeSpan' on 'SpannableStringBuilder'";
      requireArgs(arguments, 1, where);
      const st = builderState(this, where);
      st.entries = st.entries.filter((e) => e.span !== span);
      return this;
    }

    clearSpans() {
      const st = builderState(this, "Failed to execute 'clearSpans' on 'SpannableStringBuilder'");
      st.entries.length = 0;
      return this;
    }

    clear() {
      const st = builderState(this, "Failed to execute 'clear' on 'SpannableStringBuilder'");
      st.text = '';
      st.entries.length = 0;
      return this;
    }

    getSpans(options) {
      const where = "Failed to execute 'getSpans' on 'SpannableStringBuilder'";
      const st = builderState(this, where);
      const o = optDictionary(options, where);
      const start = o.start === undefined ? 0 : toInteger(o.start, where + '.start');
      const end = o.end === undefined ? st.text.length : toInteger(o.end, where + '.end');
      checkRange(start, end, st.text.length, where);
      const out = [];
      for (const e of st.entries) {
        // Intersects [start, end]: matches Android Spanned.getSpans behavior
        if (e.start > end || e.end < start) continue;
        if (e.start !== e.end && start !== end && (e.end === start || e.start === end)) continue;
        out.push(e.span);
      }
      return Object.freeze(out);
    }

    getSpanStart(span) {
      requireArgs(arguments, 1, 'getSpanStart');
      const st = builderState(this, 'getSpanStart');
      const found = st.entries.find((e) => e.span === span);
      return found === undefined ? -1 : found.start;
    }

    getSpanEnd(span) {
      requireArgs(arguments, 1, 'getSpanEnd');
      const st = builderState(this, 'getSpanEnd');
      const found = st.entries.find((e) => e.span === span);
      return found === undefined ? -1 : found.end;
    }

    getSpanFlags(span) {
      requireArgs(arguments, 1, 'getSpanFlags');
      const st = builderState(this, 'getSpanFlags');
      const found = st.entries.find((e) => e.span === span);
      return found === undefined ? null : found.flags;
    }
  }
  define(globalThis, 'SpannableStringBuilder', SpannableStringBuilder);

  // ---- TextView integration ----

  const clickableMaps = new WeakMap(); // TextView -> Map<id, ClickableSpan>
  const hookedViews = new WeakSet();   // TextViews with @spanclick relay installed
  const linkedStandIns = new WeakSet(); // Native stand-ins that currently hold ClickableSpan link movement
  let nextClickId = 1;

  ctx.hasClickableSpans = (view) => {
    const text = view.text;
    if (!(text instanceof SpannableStringBuilder)) return false;
    return text[kBuilder].entries.some((e) => e.span[kSpanSpec].kind === 'clickable');
  };

  function onSpanClick(e) {
    const map = clickableMaps.get(this);
    const id = e.detail && e.detail.id;
    const span = map === undefined ? undefined : map.get(id);
    if (span !== undefined) dispatchEventOn(span, new Event('click'));
  }

  function applyRichText(standIn, value, page, view) {
    if (typeof value === 'string') {
      clickableMaps.delete(view);
      const hadLink = linkedStandIns.delete(standIn);
      nativeSet(standIn, 'text', value);
      if (hadLink) nativeCall(standIn, '@clearSpanLink', []);
      if (ctx.syncTextViewClickable !== undefined) ctx.syncTextViewClickable(view);
      return;
    }
    const st = value[kBuilder];
    const spans = [];
    const objects = [];
    const clickMap = new Map();
    const viewScaling = view.fontScaling !== false;

    for (const entry of st.entries) {
      const spec = entry.span[kSpanSpec];
      const payload = {
        kind: spec.kind,
        start: entry.start,
        end: entry.end,
        flags: entry.flags,
      };
      switch (spec.kind) {
        case 'foregroundColor':
        case 'backgroundColor':
          payload.color = spec.argb;
          break;
        case 'absoluteSize': {
          const scale = (spec.fontScaling && viewScaling) ? page.density * page.fontScale : page.density;
          payload.sizePx = Math.max(1, Math.round(spec.size * scale));
          break;
        }
        case 'relativeSize':
          payload.proportion = spec.proportion;
          break;
        case 'style':
          payload.style = spec.style;
          break;
        case 'typeface':
          // First two slots of args are [text, spans], so native handles start at index 2
          payload.objIndex = 2 + objects.length;
          objects.push(spec.typeface);
          break;
        case 'clickable': {
          const id = nextClickId++;
          payload.id = id;
          payload.color = spec.argb;
          payload.underline = spec.isUnderlineText;
          clickMap.set(id, entry.span);
          break;
        }
      }
      spans.push(payload);
    }

    if (clickMap.size > 0) {
      if (!hookedViews.has(view)) {
        addEventListenerOn(view, '@spanclick', onSpanClick);
        hookedViews.add(view);
      }
      clickableMaps.set(view, clickMap);
      linkedStandIns.add(standIn);
    } else {
      clickableMaps.delete(view);
      linkedStandIns.delete(standIn);
    }
    nativeCall(standIn, '@setSpannable', [st.text, spans, ...objects]);
    if (ctx.syncTextViewClickable !== undefined) ctx.syncTextViewClickable(view);
  }

  refineOwnState(TextView, 'text', {
    units: 'sp',
    convert: (v) => (v instanceof SpannableStringBuilder ? v : toText(v)),
    apply: applyRichText,
    release: (view) => { clickableMaps.delete(view); },
  });
})
