// Vector drawing: Canvas (backed by a mutable software Bitmap), Paint, Path, and Shader
// (LinearGradient, RadialGradient, SweepGradient, BitmapShader). Coordinates and lengths are px;
// colors use CSS strings; native side is DrawingDomain.kt.
//
// This is one part of the built-in scripts: the whole file is a single function expression; the
// runtime compiles and runs the parts in file name order, and calls each resulting function once
// with the shared ctx.
(function (ctx) {
  'use strict';

  const {
    DOMException,
    abstractOnly,
    colorArgument,
    defineNativeClass,
    describeValue,
    enumArgument,
    enumNames,
    nativeCall,
    nativeGet,
    nativeSet,
    own,
    parseColor,
    requireInstance,
    toInteger,
    toNumber,
    toText,
    constructNative,
    colorText,
  } = ctx;
  const { Bitmap, Typeface } = globalThis;

  // ---- Argument and property conversion helpers ----

  function requireArgs(args, count, what) {
    if (args.length < count) {
      throw new TypeError("Failed to execute '" + what + "': " + count + ' argument' +
                          (count > 1 ? 's' : '') + ' required, but only ' + args.length + ' present.');
    }
  }
  const isObject = (v) => v !== null && typeof v === 'object';
  function dictionary(v, where) {
    if (!isObject(v)) throw new TypeError(where + ': expected an object, got ' + describeValue(v));
    return v;
  }
  function optDictionary(v, where) {
    if (v == null) return {};
    if (!isObject(v)) throw new TypeError(where + ": options is not of type 'object', got " + describeValue(v));
    return v;
  }
  function required(dict, key, where) {
    const v = dict[key];
    if (v === undefined) throw new TypeError(where + ': required member ' + key + ' is undefined.');
    return v;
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
  function unit(v, where) {
    const n = toNumber(v, where);
    if (n < 0 || n > 1) throw new RangeError(where + ': expected a number between 0 and 1, got ' + n);
    return n;
  }
  function positiveInteger(v, where) {
    const n = toInteger(v, where);
    if (n <= 0) throw new RangeError(where + ': expected an integer greater than 0, got ' + n);
    return n;
  }
  function toSequence(v, where) {
    if (v === null || typeof v !== 'object' || typeof v[Symbol.iterator] !== 'function') {
      throw new TypeError(where + ': expected an array, got ' + describeValue(v));
    }
    return Array.from(v);
  }
  function warnUnknownEnum(table, v, what) {
    const name = String(v);
    const allowed = enumNames(table);
    if (allowed.includes(name)) return name;
    console.warn('[Nacre] ' + what + ' has no value ' + JSON.stringify(name) + '; expected one of: ' +
                 allowed.join(' / ') + ', ignored');
    return null;
  }
  function canvasRect(v, where) {
    const r = dictionary(v, where);
    return [
      toNumber(required(r, 'left', where), where + '.left'),
      toNumber(required(r, 'top', where), where + '.top'),
      toNumber(required(r, 'right', where), where + '.right'),
      toNumber(required(r, 'bottom', where), where + '.bottom'),
    ];
  }
  function bitmapSrcRect(v, where) {
    const r = dictionary(v, where);
    const x = toInteger(required(r, 'x', where), where + '.x');
    const y = toInteger(required(r, 'y', where), where + '.y');
    const width = positiveInteger(required(r, 'width', where), where + '.width');
    const height = positiveInteger(required(r, 'height', where), where + '.height');
    return [x, y, x + width, y + height];
  }
  function parseGradientColors(raw, where) {
    const list = toSequence(raw, where + '.colors');
    if (list.length < 2) throw new RangeError(where + ': colors needs at least 2 entries, got ' + list.length);
    const first = list[0];
    const hasOffsets = isObject(first);
    const colors = [];
    const offsets = hasOffsets ? [] : null;
    for (let i = 0; i < list.length; i++) {
      const item = list[i];
      if (isObject(item) !== hasOffsets) {
        throw new TypeError(where + ': either every entry in colors has an offset ({ color, offset }) or none does');
      }
      if (hasOffsets) {
        colors.push(colorArgument(where + '.colors[' + i + '].color', required(item, 'color', where + '.colors[' + i + ']')));
        offsets.push(unit(required(item, 'offset', where + '.colors[' + i + ']'), where + '.colors[' + i + '].offset'));
      } else {
        colors.push(colorArgument(where + '.colors[' + i + ']', item));
      }
    }
    return { colors, offsets };
  }
  function requireUsableBitmap(b, where) {
    requireInstance(b, Bitmap, where);
    if (b.isRecycled) throw new DOMException(where + ': the bitmap has been recycled', 'InvalidStateError');
    return b;
  }
  function requireWritableBitmap(b, where) {
    requireUsableBitmap(b, where);
    if (b.config === 'hardware') {
      throw new DOMException(where + ": a bitmap with config 'hardware' cannot be drawn into", 'InvalidStateError');
    }
    if (!b.isMutable) {
      throw new DOMException(where + ': the bitmap is immutable; copy({ isMutable: true }) it first',
                             'NoModificationAllowedError');
    }
    return b;
  }
  function requireSourceBitmap(b, where) {
    requireUsableBitmap(b, where);
    if (b.config === 'hardware') {
      throw new DOMException(where + ": software Canvas cannot draw a bitmap with config 'hardware'",
                             'InvalidStateError');
    }
    return b;
  }

  // ---- Shaders ----

  class Shader {
    constructor() {
      abstractOnly(new.target, Shader);
    }
  }
  defineNativeClass('Shader', Shader);

  class LinearGradient extends Shader {
    constructor(options) {
      const where = "Failed to construct 'LinearGradient'";
      requireArgs(arguments, 1, where);
      const o = dictionary(options, where);
      const x0 = toNumber(required(o, 'x0', where), where + '.x0');
      const y0 = toNumber(required(o, 'y0', where), where + '.y0');
      const x1 = toNumber(required(o, 'x1', where), where + '.x1');
      const y1 = toNumber(required(o, 'y1', where), where + '.y1');
      const { colors, offsets } = parseGradientColors(required(o, 'colors', where), where);
      const tileMode = o.tileMode === undefined ? 'clamp' : enumArgument('bitmapTileMode', o.tileMode, where + '.tileMode');
      super();
      constructNative(this, new.target, 'LinearGradient', [x0, y0, x1, y1, colors, offsets, tileMode]);
    }
  }
  defineNativeClass('LinearGradient', LinearGradient);

  class RadialGradient extends Shader {
    constructor(options) {
      const where = "Failed to construct 'RadialGradient'";
      requireArgs(arguments, 1, where);
      const o = dictionary(options, where);
      const cx = toNumber(required(o, 'centerX', where), where + '.centerX');
      const cy = toNumber(required(o, 'centerY', where), where + '.centerY');
      const radius = positive(required(o, 'radius', where), where + '.radius');
      const { colors, offsets } = parseGradientColors(required(o, 'colors', where), where);
      const tileMode = o.tileMode === undefined ? 'clamp' : enumArgument('bitmapTileMode', o.tileMode, where + '.tileMode');
      super();
      constructNative(this, new.target, 'RadialGradient', [cx, cy, radius, colors, offsets, tileMode]);
    }
  }
  defineNativeClass('RadialGradient', RadialGradient);

  class SweepGradient extends Shader {
    constructor(options) {
      const where = "Failed to construct 'SweepGradient'";
      requireArgs(arguments, 1, where);
      const o = dictionary(options, where);
      const cx = toNumber(required(o, 'centerX', where), where + '.centerX');
      const cy = toNumber(required(o, 'centerY', where), where + '.centerY');
      const { colors, offsets } = parseGradientColors(required(o, 'colors', where), where);
      super();
      constructNative(this, new.target, 'SweepGradient', [cx, cy, colors, offsets]);
    }
  }
  defineNativeClass('SweepGradient', SweepGradient);

  class BitmapShader extends Shader {
    constructor(bitmap, options) {
      const where = "Failed to construct 'BitmapShader'";
      requireArgs(arguments, 1, where);
      requireUsableBitmap(bitmap, where);
      const o = optDictionary(options, where);
      const tileModeX = o.tileModeX === undefined ? 'clamp'
        : enumArgument('bitmapTileMode', o.tileModeX, where + '.tileModeX');
      const tileModeY = o.tileModeY === undefined ? 'clamp'
        : enumArgument('bitmapTileMode', o.tileModeY, where + '.tileModeY');
      super();
      constructNative(this, new.target, 'BitmapShader', [bitmap, tileModeX, tileModeY]);
      own(this, 'bitmap', bitmap);
    }
  }
  defineNativeClass('BitmapShader', BitmapShader);

  // ---- Paint ----

  const kShader = Symbol('shader');
  const kTypeface = Symbol('typeface');
  const kBlendMode = Symbol('blendMode');

  class Paint {
    constructor() {
      constructNative(this, new.target, 'Paint', []);
      this[kShader] = null;
      this[kTypeface] = null;
      this[kBlendMode] = null;
    }

    get color() { return colorText(nativeGet(this, 'color')); }
    set color(v) {
      const text = toText(v);
      const argb = parseColor(text);
      if (argb === null) {
        console.warn('[Nacre] Paint.color: ' + JSON.stringify(text) + ' is not a valid color, ignored');
        return;
      }
      nativeSet(this, 'color', argb);
    }

    get alpha() { return nativeGet(this, 'alpha') / 255; }
    set alpha(v) { nativeSet(this, 'alpha', Math.round(unit(v, 'Paint.alpha') * 255)); }

    get style() { return nativeGet(this, 'style'); }
    set style(v) {
      const name = warnUnknownEnum('paintStyle', v, 'Paint.style');
      if (name !== null) nativeSet(this, 'style', name);
    }

    get strokeWidth() { return nativeGet(this, 'strokeWidth'); }
    set strokeWidth(v) { nativeSet(this, 'strokeWidth', nonNegative(v, 'Paint.strokeWidth')); }

    get strokeCap() { return nativeGet(this, 'strokeCap'); }
    set strokeCap(v) {
      const name = warnUnknownEnum('paintCap', v, 'Paint.strokeCap');
      if (name !== null) nativeSet(this, 'strokeCap', name);
    }

    get strokeJoin() { return nativeGet(this, 'strokeJoin'); }
    set strokeJoin(v) {
      const name = warnUnknownEnum('paintJoin', v, 'Paint.strokeJoin');
      if (name !== null) nativeSet(this, 'strokeJoin', name);
    }

    get strokeMiter() { return nativeGet(this, 'strokeMiter'); }
    set strokeMiter(v) { nativeSet(this, 'strokeMiter', nonNegative(v, 'Paint.strokeMiter')); }

    get isAntiAlias() { return nativeGet(this, 'isAntiAlias'); }
    set isAntiAlias(v) { nativeSet(this, 'isAntiAlias', Boolean(v)); }

    get isDither() { return nativeGet(this, 'isDither'); }
    set isDither(v) { nativeSet(this, 'isDither', Boolean(v)); }

    get isFilterBitmap() { return nativeGet(this, 'isFilterBitmap'); }
    set isFilterBitmap(v) { nativeSet(this, 'isFilterBitmap', Boolean(v)); }

    get shader() { return this[kShader]; }
    set shader(v) {
      if (v !== null && !(v instanceof Shader)) {
        throw new TypeError('Paint.shader: expected a Shader or null, got ' + describeValue(v));
      }
      nativeCall(this, 'setShader', [v]);
      this[kShader] = v;
      own(this, 'shader', v);
    }

    get blendMode() { return this[kBlendMode]; }
    set blendMode(v) {
      if (v === null) {
        nativeSet(this, 'blendMode', null);
        this[kBlendMode] = null;
        return;
      }
      const name = warnUnknownEnum('porterDuffMode', v, 'Paint.blendMode');
      if (name === null) return;
      nativeSet(this, 'blendMode', name);
      this[kBlendMode] = name;
    }

    get textSize() { return nativeGet(this, 'textSize'); }
    set textSize(v) { nativeSet(this, 'textSize', positive(v, 'Paint.textSize')); }

    get textAlign() { return nativeGet(this, 'textAlign'); }
    set textAlign(v) {
      const name = warnUnknownEnum('paintAlign', v, 'Paint.textAlign');
      if (name !== null) nativeSet(this, 'textAlign', name);
    }

    get typeface() { return this[kTypeface]; }
    set typeface(v) {
      if (v !== null && !(v instanceof Typeface)) {
        throw new TypeError('Paint.typeface: expected a Typeface or null, got ' + describeValue(v));
      }
      nativeCall(this, 'setTypeface', [v]);
      this[kTypeface] = v;
      own(this, 'typeface', v);
    }

    get letterSpacing() { return nativeGet(this, 'letterSpacing'); }
    set letterSpacing(v) { nativeSet(this, 'letterSpacing', toNumber(v, 'Paint.letterSpacing')); }

    get isFakeBoldText() { return nativeGet(this, 'isFakeBoldText'); }
    set isFakeBoldText(v) { nativeSet(this, 'isFakeBoldText', Boolean(v)); }

    get isUnderlineText() { return nativeGet(this, 'isUnderlineText'); }
    set isUnderlineText(v) { nativeSet(this, 'isUnderlineText', Boolean(v)); }

    get isStrikeThruText() { return nativeGet(this, 'isStrikeThruText'); }
    set isStrikeThruText(v) { nativeSet(this, 'isStrikeThruText', Boolean(v)); }

    measureText(text) {
      requireArgs(arguments, 1, 'Paint.measureText');
      return nativeCall(this, 'measureText', [toText(text)]);
    }

    getFontMetrics() {
      return Object.freeze(nativeCall(this, 'getFontMetrics', []));
    }

    setShadowLayer(options) {
      const where = "Failed to execute 'setShadowLayer' on 'Paint'";
      requireArgs(arguments, 1, where);
      if (options === null) {
        nativeCall(this, 'setShadowLayer', [null]);
        return;
      }
      const o = dictionary(options, where);
      const radius = nonNegative(required(o, 'radius', where), where + '.radius');
      const dx = toNumber(required(o, 'dx', where), where + '.dx');
      const dy = toNumber(required(o, 'dy', where), where + '.dy');
      const color = colorArgument(where + '.color', required(o, 'color', where));
      nativeCall(this, 'setShadowLayer', [radius, dx, dy, color]);
    }

    reset() {
      nativeCall(this, 'reset', []);
      this[kShader] = null;
      this[kTypeface] = null;
      this[kBlendMode] = null;
      own(this, 'shader', null);
      own(this, 'typeface', null);
    }
  }
  defineNativeClass('Paint', Paint);

  // ---- Path ----

  function requirePath(v, where) {
    return requireInstance(v, Path, where);
  }
  function pathDirectionArg(options, where) {
    const o = optDictionary(options, where);
    return o.direction === undefined ? 'cw' : enumArgument('pathDirection', o.direction, where + '.direction');
  }

  class Path {
    constructor(src) {
      const where = "Failed to construct 'Path'";
      if (src !== undefined) requirePath(src, where);
      constructNative(this, new.target, 'Path', src === undefined ? [] : [src]);
    }

    get fillType() { return nativeGet(this, 'fillType'); }
    set fillType(v) {
      const name = warnUnknownEnum('pathFillType', v, 'Path.fillType');
      if (name !== null) nativeSet(this, 'fillType', name);
    }

    get isEmpty() { return nativeGet(this, 'isEmpty'); }

    reset() { nativeCall(this, 'reset', []); }
    rewind() { nativeCall(this, 'rewind', []); }
    close() { nativeCall(this, 'close', []); }

    moveTo(x, y) {
      const where = "Failed to execute 'moveTo' on 'Path'";
      requireArgs(arguments, 2, where);
      nativeCall(this, 'moveTo', [toNumber(x, where + '.x'), toNumber(y, where + '.y')]);
    }
    rMoveTo(dx, dy) {
      const where = "Failed to execute 'rMoveTo' on 'Path'";
      requireArgs(arguments, 2, where);
      nativeCall(this, 'rMoveTo', [toNumber(dx, where + '.dx'), toNumber(dy, where + '.dy')]);
    }
    lineTo(x, y) {
      const where = "Failed to execute 'lineTo' on 'Path'";
      requireArgs(arguments, 2, where);
      nativeCall(this, 'lineTo', [toNumber(x, where + '.x'), toNumber(y, where + '.y')]);
    }
    rLineTo(dx, dy) {
      const where = "Failed to execute 'rLineTo' on 'Path'";
      requireArgs(arguments, 2, where);
      nativeCall(this, 'rLineTo', [toNumber(dx, where + '.dx'), toNumber(dy, where + '.dy')]);
    }
    quadTo(x1, y1, x2, y2) {
      const where = "Failed to execute 'quadTo' on 'Path'";
      requireArgs(arguments, 4, where);
      nativeCall(this, 'quadTo', [toNumber(x1, where), toNumber(y1, where), toNumber(x2, where), toNumber(y2, where)]);
    }
    rQuadTo(dx1, dy1, dx2, dy2) {
      const where = "Failed to execute 'rQuadTo' on 'Path'";
      requireArgs(arguments, 4, where);
      nativeCall(this, 'rQuadTo', [toNumber(dx1, where), toNumber(dy1, where), toNumber(dx2, where), toNumber(dy2, where)]);
    }
    cubicTo(x1, y1, x2, y2, x3, y3) {
      const where = "Failed to execute 'cubicTo' on 'Path'";
      requireArgs(arguments, 6, where);
      nativeCall(this, 'cubicTo', [
        toNumber(x1, where), toNumber(y1, where),
        toNumber(x2, where), toNumber(y2, where),
        toNumber(x3, where), toNumber(y3, where),
      ]);
    }
    rCubicTo(dx1, dy1, dx2, dy2, dx3, dy3) {
      const where = "Failed to execute 'rCubicTo' on 'Path'";
      requireArgs(arguments, 6, where);
      nativeCall(this, 'rCubicTo', [
        toNumber(dx1, where), toNumber(dy1, where),
        toNumber(dx2, where), toNumber(dy2, where),
        toNumber(dx3, where), toNumber(dy3, where),
      ]);
    }
    arcTo(rect, startAngle, sweepAngle, options) {
      const where = "Failed to execute 'arcTo' on 'Path'";
      requireArgs(arguments, 3, where);
      const o = optDictionary(options, where);
      nativeCall(this, 'arcTo', [
        ...canvasRect(rect, where + '.rect'),
        toNumber(startAngle, where + '.startAngle'),
        toNumber(sweepAngle, where + '.sweepAngle'),
        Boolean(o.forceMoveTo),
      ]);
    }
    addRect(rect, options) {
      const where = "Failed to execute 'addRect' on 'Path'";
      requireArgs(arguments, 1, where);
      nativeCall(this, 'addRect', [...canvasRect(rect, where + '.rect'), pathDirectionArg(options, where)]);
    }
    addRoundRect(rect, radii, options) {
      const where = "Failed to execute 'addRoundRect' on 'Path'";
      requireArgs(arguments, 2, where);
      let list;
      if (typeof radii === 'number') {
        const r = nonNegative(radii, where + '.radii');
        list = [r, r];
      } else {
        list = toSequence(radii, where + '.radii').map((n, i) => nonNegative(n, where + '.radii[' + i + ']'));
        if (list.length !== 2 && list.length !== 8) {
          throw new RangeError(where + ': expected 2 or 8 radii, got ' + list.length);
        }
      }
      nativeCall(this, 'addRoundRect', [...canvasRect(rect, where + '.rect'), list, pathDirectionArg(options, where)]);
    }
    addOval(rect, options) {
      const where = "Failed to execute 'addOval' on 'Path'";
      requireArgs(arguments, 1, where);
      nativeCall(this, 'addOval', [...canvasRect(rect, where + '.rect'), pathDirectionArg(options, where)]);
    }
    addCircle(x, y, radius, options) {
      const where = "Failed to execute 'addCircle' on 'Path'";
      requireArgs(arguments, 3, where);
      nativeCall(this, 'addCircle', [
        toNumber(x, where + '.x'),
        toNumber(y, where + '.y'),
        nonNegative(radius, where + '.radius'),
        pathDirectionArg(options, where),
      ]);
    }
    addArc(rect, startAngle, sweepAngle) {
      const where = "Failed to execute 'addArc' on 'Path'";
      requireArgs(arguments, 3, where);
      nativeCall(this, 'addArc', [
        ...canvasRect(rect, where + '.rect'),
        toNumber(startAngle, where + '.startAngle'),
        toNumber(sweepAngle, where + '.sweepAngle'),
      ]);
    }
    addPath(src, options) {
      const where = "Failed to execute 'addPath' on 'Path'";
      requireArgs(arguments, 1, where);
      requirePath(src, where);
      const o = optDictionary(options, where);
      const dx = o.dx === undefined ? 0 : toNumber(o.dx, where + '.dx');
      const dy = o.dy === undefined ? 0 : toNumber(o.dy, where + '.dy');
      nativeCall(this, 'addPath', [src, dx, dy]);
    }
    offset(dx, dy) {
      const where = "Failed to execute 'offset' on 'Path'";
      requireArgs(arguments, 2, where);
      nativeCall(this, 'offset', [toNumber(dx, where + '.dx'), toNumber(dy, where + '.dy')]);
    }
    op(other, op) {
      const where = "Failed to execute 'op' on 'Path'";
      requireArgs(arguments, 2, where);
      requirePath(other, where);
      return nativeCall(this, 'op', [other, enumArgument('pathOp', op, where + '.op')]);
    }
    computeBounds() {
      return Object.freeze(nativeCall(this, 'computeBounds', []));
    }
  }
  defineNativeClass('Path', Path);

  // ---- Canvas ----

  const kTargetBitmap = Symbol('targetBitmap');

  function requirePaint(p, where) {
    return requireInstance(p, Paint, where);
  }
  function optionalPaint(p, where) {
    if (p == null) return null;
    return requirePaint(p, where);
  }
  function checkCanvasTarget(canvas, where) {
    requireWritableBitmap(canvas[kTargetBitmap], where);
  }

  class Canvas {
    constructor(bitmap) {
      const where = "Failed to construct 'Canvas'";
      requireArgs(arguments, 1, where);
      requireWritableBitmap(bitmap, where);
      constructNative(this, new.target, 'Canvas', [bitmap]);
      this[kTargetBitmap] = bitmap;
      own(this, 'bitmap', bitmap);
    }

    get width() { return nativeGet(this, 'width'); }
    get height() { return nativeGet(this, 'height'); }
    get saveCount() { return nativeGet(this, 'saveCount'); }

    save() {
      checkCanvasTarget(this, 'Canvas.save');
      return nativeCall(this, 'save', []);
    }
    saveLayer(paint, bounds) {
      const where = "Failed to execute 'saveLayer' on 'Canvas'";
      requireArgs(arguments, 1, where);
      checkCanvasTarget(this, where);
      const p = optionalPaint(paint, where);
      const rectArgs = bounds == null ? [null] : canvasRect(bounds, where + '.bounds');
      return nativeCall(this, 'saveLayer', [p, ...rectArgs]);
    }
    restore() {
      checkCanvasTarget(this, 'Canvas.restore');
      nativeCall(this, 'restore', []);
    }
    restoreToCount(saveCount) {
      const where = "Failed to execute 'restoreToCount' on 'Canvas'";
      requireArgs(arguments, 1, where);
      checkCanvasTarget(this, where);
      const count = positiveInteger(saveCount, where + '.saveCount');
      nativeCall(this, 'restoreToCount', [count]);
    }
    translate(dx, dy) {
      const where = "Failed to execute 'translate' on 'Canvas'";
      requireArgs(arguments, 2, where);
      checkCanvasTarget(this, where);
      nativeCall(this, 'translate', [toNumber(dx, where + '.dx'), toNumber(dy, where + '.dy')]);
    }
    scale(sx, sy, options) {
      const where = "Failed to execute 'scale' on 'Canvas'";
      requireArgs(arguments, 2, where);
      checkCanvasTarget(this, where);
      const o = optDictionary(options, where);
      const args = [toNumber(sx, where + '.sx'), toNumber(sy, where + '.sy')];
      if (o.px !== undefined || o.py !== undefined) {
        args.push(
          o.px === undefined ? 0 : toNumber(o.px, where + '.px'),
          o.py === undefined ? 0 : toNumber(o.py, where + '.py'),
        );
      } else {
        args.push(null);
      }
      nativeCall(this, 'scale', args);
    }
    rotate(degrees, options) {
      const where = "Failed to execute 'rotate' on 'Canvas'";
      requireArgs(arguments, 1, where);
      checkCanvasTarget(this, where);
      const o = optDictionary(options, where);
      const args = [toNumber(degrees, where + '.degrees')];
      if (o.px !== undefined || o.py !== undefined) {
        args.push(
          o.px === undefined ? 0 : toNumber(o.px, where + '.px'),
          o.py === undefined ? 0 : toNumber(o.py, where + '.py'),
        );
      } else {
        args.push(null);
      }
      nativeCall(this, 'rotate', args);
    }
    skew(sx, sy) {
      const where = "Failed to execute 'skew' on 'Canvas'";
      requireArgs(arguments, 2, where);
      checkCanvasTarget(this, where);
      nativeCall(this, 'skew', [toNumber(sx, where + '.sx'), toNumber(sy, where + '.sy')]);
    }

    clipRect(rect) {
      const where = "Failed to execute 'clipRect' on 'Canvas'";
      requireArgs(arguments, 1, where);
      checkCanvasTarget(this, where);
      return nativeCall(this, 'clipRect', canvasRect(rect, where + '.rect'));
    }
    clipOutRect(rect) {
      const where = "Failed to execute 'clipOutRect' on 'Canvas'";
      requireArgs(arguments, 1, where);
      checkCanvasTarget(this, where);
      return nativeCall(this, 'clipOutRect', canvasRect(rect, where + '.rect'));
    }
    clipPath(path) {
      const where = "Failed to execute 'clipPath' on 'Canvas'";
      requireArgs(arguments, 1, where);
      checkCanvasTarget(this, where);
      return nativeCall(this, 'clipPath', [requirePath(path, where)]);
    }
    clipOutPath(path) {
      const where = "Failed to execute 'clipOutPath' on 'Canvas'";
      requireArgs(arguments, 1, where);
      checkCanvasTarget(this, where);
      return nativeCall(this, 'clipOutPath', [requirePath(path, where)]);
    }

    drawColor(color, options) {
      const where = "Failed to execute 'drawColor' on 'Canvas'";
      requireArgs(arguments, 1, where);
      checkCanvasTarget(this, where);
      const argb = colorArgument(where + '.color', color);
      const o = optDictionary(options, where);
      const mode = o.mode === undefined ? 'srcOver' : enumArgument('porterDuffMode', o.mode, where + '.mode');
      nativeCall(this, 'drawColor', [argb, mode]);
    }
    drawPoint(x, y, paint) {
      const where = "Failed to execute 'drawPoint' on 'Canvas'";
      requireArgs(arguments, 3, where);
      checkCanvasTarget(this, where);
      nativeCall(this, 'drawPoint', [toNumber(x, where + '.x'), toNumber(y, where + '.y'), requirePaint(paint, where)]);
    }
    drawLine(startX, startY, stopX, stopY, paint) {
      const where = "Failed to execute 'drawLine' on 'Canvas'";
      requireArgs(arguments, 5, where);
      checkCanvasTarget(this, where);
      nativeCall(this, 'drawLine', [
        toNumber(startX, where + '.startX'),
        toNumber(startY, where + '.startY'),
        toNumber(stopX, where + '.stopX'),
        toNumber(stopY, where + '.stopY'),
        requirePaint(paint, where),
      ]);
    }
    drawRect(rect, paint) {
      const where = "Failed to execute 'drawRect' on 'Canvas'";
      requireArgs(arguments, 2, where);
      checkCanvasTarget(this, where);
      nativeCall(this, 'drawRect', [...canvasRect(rect, where + '.rect'), requirePaint(paint, where)]);
    }
    drawRoundRect(rect, rx, ry, paint) {
      const where = "Failed to execute 'drawRoundRect' on 'Canvas'";
      requireArgs(arguments, 4, where);
      checkCanvasTarget(this, where);
      nativeCall(this, 'drawRoundRect', [
        ...canvasRect(rect, where + '.rect'),
        nonNegative(rx, where + '.rx'),
        nonNegative(ry, where + '.ry'),
        requirePaint(paint, where),
      ]);
    }
    drawCircle(cx, cy, radius, paint) {
      const where = "Failed to execute 'drawCircle' on 'Canvas'";
      requireArgs(arguments, 4, where);
      checkCanvasTarget(this, where);
      nativeCall(this, 'drawCircle', [
        toNumber(cx, where + '.cx'),
        toNumber(cy, where + '.cy'),
        nonNegative(radius, where + '.radius'),
        requirePaint(paint, where),
      ]);
    }
    drawOval(rect, paint) {
      const where = "Failed to execute 'drawOval' on 'Canvas'";
      requireArgs(arguments, 2, where);
      checkCanvasTarget(this, where);
      nativeCall(this, 'drawOval', [...canvasRect(rect, where + '.rect'), requirePaint(paint, where)]);
    }
    drawArc(rect, startAngle, sweepAngle, useCenter, paint) {
      const where = "Failed to execute 'drawArc' on 'Canvas'";
      requireArgs(arguments, 5, where);
      checkCanvasTarget(this, where);
      nativeCall(this, 'drawArc', [
        ...canvasRect(rect, where + '.rect'),
        toNumber(startAngle, where + '.startAngle'),
        toNumber(sweepAngle, where + '.sweepAngle'),
        Boolean(useCenter),
        requirePaint(paint, where),
      ]);
    }
    drawPath(path, paint) {
      const where = "Failed to execute 'drawPath' on 'Canvas'";
      requireArgs(arguments, 2, where);
      checkCanvasTarget(this, where);
      nativeCall(this, 'drawPath', [requirePath(path, where), requirePaint(paint, where)]);
    }
    drawBitmap(bitmap, left, top, paint) {
      const where = "Failed to execute 'drawBitmap' on 'Canvas'";
      requireArgs(arguments, 3, where);
      checkCanvasTarget(this, where);
      requireSourceBitmap(bitmap, where);
      nativeCall(this, 'drawBitmap', [
        bitmap,
        toNumber(left, where + '.left'),
        toNumber(top, where + '.top'),
        optionalPaint(paint, where),
      ]);
    }
    drawBitmapRect(bitmap, src, dst, paint) {
      const where = "Failed to execute 'drawBitmapRect' on 'Canvas'";
      requireArgs(arguments, 3, where);
      checkCanvasTarget(this, where);
      requireSourceBitmap(bitmap, where);
      const srcArgs = src == null ? [null, null, null, null] : bitmapSrcRect(src, where + '.src');
      nativeCall(this, 'drawBitmapRect', [
        bitmap,
        ...srcArgs,
        ...canvasRect(dst, where + '.dst'),
        optionalPaint(paint, where),
      ]);
    }
    drawText(text, x, y, paint) {
      const where = "Failed to execute 'drawText' on 'Canvas'";
      requireArgs(arguments, 4, where);
      checkCanvasTarget(this, where);
      nativeCall(this, 'drawText', [
        toText(text),
        toNumber(x, where + '.x'),
        toNumber(y, where + '.y'),
        requirePaint(paint, where),
      ]);
    }
    drawTextOnPath(text, path, paint, options) {
      const where = "Failed to execute 'drawTextOnPath' on 'Canvas'";
      requireArgs(arguments, 3, where);
      checkCanvasTarget(this, where);
      const o = optDictionary(options, where);
      const hOffset = o.hOffset === undefined ? 0 : toNumber(o.hOffset, where + '.hOffset');
      const vOffset = o.vOffset === undefined ? 0 : toNumber(o.vOffset, where + '.vOffset');
      nativeCall(this, 'drawTextOnPath', [
        toText(text),
        requirePath(path, where),
        hOffset,
        vOffset,
        requirePaint(paint, where),
      ]);
    }
  }
  defineNativeClass('Canvas', Canvas);
})
