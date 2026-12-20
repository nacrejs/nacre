// Colors: the upper-layer form is a string
//
// This is one part of the built-in script: the whole file is a single function expression. The
// runtime compiles and runs the parts in file-name order, then calls each resulting function once
// with the shared ctx.
(function (ctx) {
  'use strict';

  const {
    nativeCall,
    nativeClassCall,
  } = ctx;

  // UIColor itself is now registered natively in NacreColorGen.mm / NacreBatch1BBridge.mm.
  // Keep colorArg / colorString temporarily for unmigrated controls until Batch 2.
  const UIColor = globalThis.UIColor;
  const COLOR_CONSTANTS = [
    'blackColor', 'darkGrayColor', 'lightGrayColor', 'whiteColor', 'grayColor',
    'redColor', 'greenColor', 'blueColor', 'cyanColor', 'yellowColor',
    'magentaColor', 'orangeColor', 'purpleColor', 'brownColor', 'clearColor',
    'systemRedColor', 'systemGreenColor', 'systemBlueColor', 'systemOrangeColor',
    'systemYellowColor', 'systemPinkColor', 'systemPurpleColor', 'systemTealColor',
    'systemIndigoColor', 'systemBrownColor', 'systemMintColor', 'systemCyanColor',
    'systemGrayColor', 'systemGray2Color', 'systemGray3Color', 'systemGray4Color',
    'systemGray5Color', 'systemGray6Color',
    'labelColor', 'secondaryLabelColor', 'tertiaryLabelColor', 'quaternaryLabelColor',
    'placeholderTextColor', 'separatorColor', 'opaqueSeparatorColor', 'linkColor',
    'systemBackgroundColor', 'secondarySystemBackgroundColor',
    'tertiarySystemBackgroundColor',
    'systemGroupedBackgroundColor', 'secondarySystemGroupedBackgroundColor',
    'tertiarySystemGroupedBackgroundColor',
    'systemFillColor', 'secondarySystemFillColor', 'tertiarySystemFillColor',
    'quaternarySystemFillColor',
  ];


  // ---------- Colors: strings in the upper layer ----------
  //
  // Properties read and write strings. The `UIColor` class is still global (constants only, not
  // instantiable), and setters accept both. **Parsing happens on the JS side** (pure text
  // processing); what crosses the bridge is a normalized spec.
  //
  // Two weak tables are each other's inverse:
  //   colorDecls  wrapper -> string used to write it   makes "valid input comes back as is" work
  //   colorPool   string  -> WeakRef<wrapper>          the same string is always the same object
  // The key is on the **color**, not the view, so however many views a color is given to it is
  // still that string; the declaration is lost only when every holder is gone, and then nobody can
  // read it anyway.
  const colorDecls = new WeakMap();
  const colorPool = new Map();
  // Fallback lookup by **value**. Measured: properties like UIView.backgroundColor don't read back
  // the same object for plain RGB colors; UIKit normalizes them itself (the same thing as
  // layer.borderColor going through CGColor). So storing declarations by object identity alone
  // isn't enough; a value-based layer is needed as a backstop.
  // The cost is that different spellings of the same color value share one declaration, and the
  // last one written wins.
  const colorByValue = new Map();
  function colorValueKey(spec) {
    if (spec.kind === 'rgba') {
      const q = (v) => Math.round(v * 1e6);
      return 'rgba:' + q(spec.r) + ',' + q(spec.g) + ',' + q(spec.b) + ',' + q(spec.a);
    }
    // Semantic colors **don't go into** this table: what they synthesize is already the canonical
    // short name, so no fallback is needed.
    // If they did, then after someone wrote the full name 'systemRedColor' once, every later place
    // that writes a UIColor object directly would read back that spelling; there should be no such
    // crosstalk
    return null;   // semantic colors, dynamic colors and anything inexpressible are all left out
  }
  // Colors that can't be expressed (unnamed dynamic colors, pattern colors, HDR) round-trip through
  // a code name.
  // Strong references: the getter hands them out, so they must be assignable back. Measured: this
  // should never trigger
  const opaqueColors = new Map();
  const opaqueIds = new WeakMap();
  let opaqueNext = 1;
  const colorPoolCleanup =
    typeof FinalizationRegistry === 'function'
      ? new FinalizationRegistry((text) => {
          const ref = colorPool.get(text);
          if (ref !== undefined && ref.deref() === undefined) colorPool.delete(text);
        })
      : null;

  // Short name <-> constant name: 'systemBackground' <-> 'systemBackgroundColor'.
  // The same attitude as enums' "drop the prefix, lowercase the first letter": the string is a
  // shorthand written for people.
  //
  // **Only short names are accepted.** The full name 'systemPinkColor' is invalid and handled as
  // such (warning + keep the old value). Accepting both spellings would force an exception to
  // "valid input comes back as is" for semantic colors, and since semantic colors are shared
  // singletons, remembering one caller's spelling would leak to everyone who reads it
  const colorShortToFull = new Map();
  const colorFullToShort = new Map();
  for (const full of COLOR_CONSTANTS) {
    const short = full.endsWith('Color') ? full.slice(0, -5) : full;
    colorShortToFull.set(short, full);
    colorFullToShort.set(full, short);
  }

  function colorWarn(what, text) {
    let hint = '';
    // If what was written looks like a name (no # and no parentheses), list the usable names, the
    // same attitude as listing the allowed values for a wrong enum. If it was '#GGG', don't list
    // them: the user isn't asking "which names exist" then
    if (typeof text === 'string' && /^[A-Za-z][A-Za-z0-9]*$/.test(text)) {
      hint = '; expected a color name, one of: ' +
             [...colorFullToShort.values()].join(' / ');
    }
    console.warn('[Nacre] ' + what + ': ' + JSON.stringify(text) +
                 ' is not a valid color, ignored' + hint);
  }

  // Splits on top-level commas by bracket depth: light-dark(rgb(1,2,3), #000) has commas inside
  function splitTopLevel(text) {
    const parts = [];
    let depth = 0;
    let start = 0;
    for (let i = 0; i < text.length; i++) {
      const c = text[i];
      if (c === '(') depth++;
      else if (c === ')') depth--;
      else if (c === ',' && depth === 0) { parts.push(text.slice(start, i)); start = i + 1; }
    }
    parts.push(text.slice(start));
    return parts.map((p) => p.trim());
  }

  /** 0-255 or a percentage -> 0..1 */
  function colorChannel(token) {
    const t = token.trim();
    if (t.endsWith('%')) {
      const n = Number(t.slice(0, -1));
      return Number.isFinite(n) ? n / 100 : null;
    }
    const n = Number(t);
    return Number.isFinite(n) ? n / 255 : null;
  }
  /** 0-1 or a percentage */
  function colorAlpha(token) {
    const t = token.trim();
    if (t.endsWith('%')) {
      const n = Number(t.slice(0, -1));
      return Number.isFinite(n) ? n / 100 : null;
    }
    const n = Number(t);
    return Number.isFinite(n) ? n : null;
  }

  /** String -> spec; null if unrecognized */
  function parseColorText(text) {
    const t = String(text).trim();
    if (t === '') return null;

    // The CSS keyword: fully transparent, case-insensitive as in CSS. Same effect as the color name
    // clear, but it goes the rgba way, so it reads back as the original text written
    if (t.toLowerCase() === 'transparent') return { kind: 'rgba', r: 0, g: 0, b: 0, a: 0 };

    if (t[0] === '#') {
      const hex = t.slice(1);
      if (!/^[0-9a-fA-F]+$/.test(hex)) return null;
      const expand = (c) => parseInt(c + c, 16) / 255;
      const pair = (i) => parseInt(hex.slice(i, i + 2), 16) / 255;
      if (hex.length === 3 || hex.length === 4) {
        return { kind: 'rgba', r: expand(hex[0]), g: expand(hex[1]), b: expand(hex[2]),
                 a: hex.length === 4 ? expand(hex[3]) : 1 };
      }
      if (hex.length === 6 || hex.length === 8) {
        return { kind: 'rgba', r: pair(0), g: pair(2), b: pair(4),
                 a: hex.length === 8 ? pair(6) : 1 };
      }
      return null;
    }

    const call = /^([a-z-]+)\s*\((.*)\)$/is.exec(t);
    if (call) {
      const fn = call[1].toLowerCase();
      const inner = call[2];
      if (fn === 'rgb' || fn === 'rgba') {
        // Both the comma form and the space form are accepted; in the space form alpha comes after
        // /
        let tokens;
        if (inner.includes(',')) {
          tokens = splitTopLevel(inner);
        } else {
          const bySlash = inner.split('/');
          tokens = bySlash[0].trim().split(/\s+/);
          if (bySlash.length > 1) tokens.push(bySlash[1].trim());
        }
        if (tokens.length !== 3 && tokens.length !== 4) return null;
        const r = colorChannel(tokens[0]);
        const g = colorChannel(tokens[1]);
        const b = colorChannel(tokens[2]);
        const a = tokens.length === 4 ? colorAlpha(tokens[3]) : 1;
        if (r === null || g === null || b === null || a === null) return null;
        return { kind: 'rgba', r, g, b, a };
      }
      if (fn === 'light-dark') {
        const parts = splitTopLevel(inner);
        if (parts.length !== 2) return null;
        const light = parseColorText(parts[0]);
        const dark = parseColorText(parts[1]);
        if (light === null || dark === null) return null;
        return { kind: 'lightDark', light, dark };
      }
      if (fn === 'asset') {
        const name = inner.trim();
        return name === '' ? null : { kind: 'asset', name };
      }
      if (fn === 'native') {
        const id = Number(inner.trim());
        return Number.isInteger(id) ? { kind: 'native', id } : null;
      }
      return null;
    }

    const full = colorShortToFull.get(t);
    return full === undefined ? null : { kind: 'name', name: full };
  }

  /** String -> UIColor; null if unrecognized. The same string is always the same object */
  function colorFromString(text) {
    const cached = colorPool.get(text);
    if (cached !== undefined) {
      const hit = cached.deref();
      if (hit !== undefined) return hit;
      colorPool.delete(text);
    }
    const spec = parseColorText(text);
    if (spec === null) return null;
    if (spec.kind === 'native') {
      return opaqueColors.get(spec.id) || null;
    }
    const color = nativeClassCall('UIColor', 'nacreFromSpec', [spec]);
    if (color === null) return null;
    // Semantic colors **don't record a declaration**. They are native singletons, so state recorded
    // on them is global state.
    // And there's no need: only short names are accepted, so the synthesized short name is exactly
    // what you wrote
    if (spec.kind !== 'name') {
      colorDecls.set(color, text);
      const key = colorValueKey(spec);
      if (key !== null) colorByValue.set(key, text);
    }
    colorPool.set(text, new WeakRef(color));
    if (colorPoolCleanup) colorPoolCleanup.register(color, text);
    return color;
  }

  function colorTextForSpec(spec, color) {
    if (spec.kind === 'name') return colorFullToShort.get(spec.name) || spec.name;
    if (spec.kind === 'rgba') {
      const byte = (v) => Math.round(Math.min(1, Math.max(0, v)) * 255);
      if (spec.a >= 1) {
        const hex = (v) => byte(v).toString(16).padStart(2, '0');
        return '#' + hex(spec.r) + hex(spec.g) + hex(spec.b);
      }
      return 'rgba(' + byte(spec.r) + ', ' + byte(spec.g) + ', ' + byte(spec.b) + ', ' +
             Math.round(spec.a * 1000) / 1000 + ')';
    }
    // Inexpressible. Give it a code name, which guarantees the round trip and honestly says "this
    // can't be written out"
    let id = opaqueIds.get(color);
    if (id === undefined) {
      id = opaqueNext++;
      opaqueIds.set(color, id);
      opaqueColors.set(id, color);
    }
    return 'native(' + id + ')';
  }

  /** UIColor -> string. The string used when writing it comes back as is */
  function colorString(color) {
    if (color === null || color === undefined) return null;
    const decl = colorDecls.get(color);
    if (decl !== undefined) return decl;
    // Colors native supplies itself (UIKit defaults, inherited tintColor…) have no declared string;
    // synthesize one from its facts and record it, so the next read doesn't cross the bridge
    const spec = nativeCall(color, 'nacreSpec', []);
    // Object identity is lost, so look up by value once more; this rescues plain colors UIKit has
    // normalized
    const key = colorValueKey(spec);
    const byValue = key === null ? undefined : colorByValue.get(key);
    const text = byValue !== undefined ? byValue : colorTextForSpec(spec, color);
    colorDecls.set(color, text);
    return text;
  }

  /**
   * Color arguments. undefined means "invalid, don't write": by design it **doesn't throw**, but
   * prints a warning. Staying fully silent would mean "a typo reads back as the old value with no
   * hint at all", exactly the kind of error this project works to eliminate.
   */
  function colorArg(value, what) {
    if (value === null || value === undefined) return null;
    if (value instanceof UIColor) return value;
    if (typeof value !== 'string') { colorWarn(what, value); return undefined; }
    const color = colorFromString(value);
    if (color === null) { colorWarn(what, value); return undefined; }
    return color;
  }

  // A scene's persistent identity. The system destroys and recreates scene objects, while the
  // session lives longer; persistentIdentifier tells whether it is "the same window as before".

  // What this part provides to the others
  Object.assign(ctx, { colorArg, colorString });
})
