// Vector drawing: Canvas (backed by a mutable software Bitmap), Paint, Path, and Shader
// (LinearGradient, RadialGradient, SweepGradient, BitmapShader).
//
// Coordinates and lengths are in px (matching Bitmap's pixel grid). Colors use CSS syntax.

// ---- Enums ----

/** How primitives are drawn by a `Paint`. */
type PaintStyle = 'fill' | 'stroke' | 'fillAndStroke';

/** How line endings are capped when `style` strokes. */
type PaintCap = 'butt' | 'round' | 'square';

/** How line segments join when `style` strokes. */
type PaintJoin = 'miter' | 'round' | 'bevel';

/** Horizontal text alignment relative to the draw origin in `Canvas.drawText()`. */
type PaintAlign = 'left' | 'center' | 'right';

/** How self-intersecting or nested contours of a `Path` are filled. */
type PathFillType = 'winding' | 'evenOdd' | 'inverseWinding' | 'inverseEvenOdd';

/** Winding direction for shapes added to a `Path`. */
type PathDirection = 'cw' | 'ccw';

/** Boolean combination operations on `Path.op()`. */
type PathOp = 'difference' | 'intersect' | 'union' | 'xor' | 'reverseDifference';

// ---- Dictionaries & Structs ----

/** A rectangle in px. */
interface CanvasRect {
  left: number;
  top: number;
  right: number;
  bottom: number;
}

/** A frozen rectangle returned from `Path.computeBounds()`. */
interface FrozenCanvasRect {
  readonly left: number;
  readonly top: number;
  readonly right: number;
  readonly bottom: number;
}

/** Vertical metrics of a `Paint`'s current typeface and `textSize`, in px. */
interface PaintFontMetrics {
  readonly top: number;
  readonly ascent: number;
  readonly descent: number;
  readonly bottom: number;
  readonly leading: number;
}

/** Drop-shadow settings for `Paint.setShadowLayer()`. */
interface PaintShadowOptions {
  /** Blur radius, in px. Must be `0` or more. */
  radius: number;
  /** Horizontal offset, in px. */
  dx: number;
  /** Vertical offset, in px. */
  dy: number;
  /** Shadow color in CSS syntax. */
  color: string;
}

interface LinearGradientOptions {
  x0: number;
  y0: number;
  x1: number;
  y1: number;
  /** At least two CSS colors or `{ color, offset }` stops (`offset` in `0`–`1`). */
  colors: readonly string[] | readonly GradientColorStop[];
  /** Defaults to `'clamp'`. */
  tileMode?: BitmapTileMode;
}

interface RadialGradientOptions {
  centerX: number;
  centerY: number;
  /** Must be greater than `0`. */
  radius: number;
  /** At least two CSS colors or `{ color, offset }` stops (`offset` in `0`–`1`). */
  colors: readonly string[] | readonly GradientColorStop[];
  /** Defaults to `'clamp'`. */
  tileMode?: BitmapTileMode;
}

interface SweepGradientOptions {
  centerX: number;
  centerY: number;
  /** At least two CSS colors or `{ color, offset }` stops (`offset` in `0`–`1`). */
  colors: readonly string[] | readonly GradientColorStop[];
}

// ---- Shaders ----

/** Abstract base class for paint shaders. Construct one of its concrete subclasses. */
declare abstract class Shader {}

/** Linear gradient shader between two points. */
declare class LinearGradient extends Shader {
  constructor(options: LinearGradientOptions);
}

/** Radial gradient shader spreading outward from `(centerX, centerY)`. */
declare class RadialGradient extends Shader {
  constructor(options: RadialGradientOptions);
}

/** Sweep (angular) gradient shader around `(centerX, centerY)`. */
declare class SweepGradient extends Shader {
  constructor(options: SweepGradientOptions);
}

/** Samples pixels from a `Bitmap` to fill or stroke geometry. */
declare class BitmapShader extends Shader {
  /** Throws an `InvalidStateError` `DOMException` if `bitmap` has been recycled. */
  constructor(
    bitmap: Bitmap,
    options?: {
      /** Horizontal tiling beyond bitmap edges. Defaults to `'clamp'`. */
      tileModeX?: BitmapTileMode;
      /** Vertical tiling beyond bitmap edges. Defaults to `'clamp'`. */
      tileModeY?: BitmapTileMode;
    },
  );
}

// ---- Paint ----

/** Style, color, shader, stroke, blend and font settings used when drawing onto a `Canvas`. */
declare class Paint {
  constructor();
  /** Color in CSS syntax (`#rrggbb` or `#rrggbbaa` when read back). Defaults to `'#000000'`. */
  color: string;
  /** Opacity from `0` to `1`. Synchronized with `color`'s alpha channel. Defaults to `1`. */
  alpha: number;
  /** Fill/stroke mode. Defaults to `'fill'`. */
  style: PaintStyle;
  /** Stroke thickness, in px (`0` or more). Defaults to `0`. */
  strokeWidth: number;
  /** Cap style at ends of stroked paths. Defaults to `'butt'`. */
  strokeCap: PaintCap;
  /** Join style at corners of stroked paths. Defaults to `'miter'`. */
  strokeJoin: PaintJoin;
  /** Miter limit ratio (`0` or more). Defaults to `4`. */
  strokeMiter: number;
  /** Whether edges are smoothed. Follows Android's default (`true` on modern Android). */
  isAntiAlias: boolean;
  /** Whether colors are dithered when downsampling precision. Defaults to `false`. */
  isDither: boolean;
  /** Whether drawn bitmaps are bilinear-filtered when scaled. Follows Android's default (`true` on modern Android). */
  isFilterBitmap: boolean;
  /** Gradient or bitmap shader used instead of solid color, or `null`. Defaults to `null`. */
  shader: Shader | null;
  /** Porter-Duff blend mode applied on draw, or `null` for default `'srcOver'`. Defaults to `null`. */
  blendMode: PorterDuffMode | null;
  /** Font size for `drawText()`, in px (greater than `0`). Defaults to `12`. */
  textSize: number;
  /** Horizontal alignment relative to the `x` coordinate passed to `drawText()`. Defaults to `'left'`. */
  textAlign: PaintAlign;
  /** Font face for text drawing, or `null` for the default typeface. Defaults to `null`. */
  typeface: Typeface | null;
  /** Extra spacing between characters, in ems. Defaults to `0`. */
  letterSpacing: number;
  /** Synthesizes bold glyphs when the typeface has no bold weight. Defaults to `false`. */
  isFakeBoldText: boolean;
  /** Draws an underline beneath text. Defaults to `false`. */
  isUnderlineText: boolean;
  /** Draws a line through text. Defaults to `false`. */
  isStrikeThruText: boolean;

  /** Returns the advance width of `text` in px. */
  measureText(text: string): number;
  /** Returns frozen vertical font metrics for the current typeface and `textSize`. */
  getFontMetrics(): PaintFontMetrics;
  /** Adds a drop shadow below drawn shapes/text, or clears it when passed `null`. */
  setShadowLayer(options: PaintShadowOptions | null): void;
  /** Restores all fields to their initial defaults. */
  reset(): void;
}

// ---- Path ----

/** Multi-contour 2D vector path of lines, curves and geometric primitives in px. */
declare class Path {
  /** Creates an empty path, or copies `src` when provided. */
  constructor(src?: Path);
  /** How nested or overlapping contours determine interior regions. Defaults to `'winding'`. */
  fillType: PathFillType;
  /** Whether the path contains any contours or points. */
  readonly isEmpty: boolean;

  /** Clears lines and curves while keeping `fillType`. */
  reset(): void;
  /** Clears lines and curves while keeping internal storage for reuse. */
  rewind(): void;
  /** Closes the current contour by drawing a line back to its start. */
  close(): void;
  moveTo(x: number, y: number): void;
  rMoveTo(dx: number, dy: number): void;
  lineTo(x: number, y: number): void;
  rLineTo(dx: number, dy: number): void;
  quadTo(x1: number, y1: number, x2: number, y2: number): void;
  rQuadTo(dx1: number, dy1: number, dx2: number, dy2: number): void;
  cubicTo(x1: number, y1: number, x2: number, y2: number, x3: number, y3: number): void;
  rCubicTo(dx1: number, dy1: number, dx2: number, dy2: number, dx3: number, dy3: number): void;
  arcTo(rect: CanvasRect, startAngle: number, sweepAngle: number, options?: { forceMoveTo?: boolean }): void;
  addRect(rect: CanvasRect, options?: { direction?: PathDirection }): void;
  /** Adds a rounded rectangle using a uniform radius, `[rx, ry]`, or 8 per-corner radii. */
  addRoundRect(rect: CanvasRect, radii: number | readonly number[], options?: { direction?: PathDirection }): void;
  addOval(rect: CanvasRect, options?: { direction?: PathDirection }): void;
  addCircle(x: number, y: number, radius: number, options?: { direction?: PathDirection }): void;
  addArc(rect: CanvasRect, startAngle: number, sweepAngle: number): void;
  addPath(src: Path, options?: { dx?: number; dy?: number }): void;
  offset(dx: number, dy: number): void;
  /** Replaces this path with the boolean result of `this <op> other`. */
  op(other: Path, op: PathOp): boolean;
  /** Returns the tight bounding box of the path as a frozen rectangle. */
  computeBounds(): FrozenCanvasRect;
}

// ---- Canvas ----

/**
 * Software 2D drawing surface backed by a mutable, non-hardware `Bitmap` in px coordinates.
 * Drawing operations automatically invalidate views currently showing the backing bitmap.
 */
declare class Canvas {
  /**
   * Binds a canvas to `bitmap`. Throws `NoModificationAllowedError` if immutable, and
   * `InvalidStateError` if recycled or `'hardware'`.
   */
  constructor(bitmap: Bitmap);
  readonly width: number;
  readonly height: number;
  readonly saveCount: number;

  save(): number;
  saveLayer(paint: Paint | null, bounds?: CanvasRect | null): number;
  restore(): void;
  restoreToCount(saveCount: number): void;
  translate(dx: number, dy: number): void;
  scale(sx: number, sy: number, options?: { px?: number; py?: number }): void;
  rotate(degrees: number, options?: { px?: number; py?: number }): void;
  skew(sx: number, sy: number): void;
  clipRect(rect: CanvasRect): boolean;
  clipOutRect(rect: CanvasRect): boolean;
  clipPath(path: Path): boolean;
  clipOutPath(path: Path): boolean;
  drawColor(color: string, options?: { mode?: PorterDuffMode }): void;
  drawPoint(x: number, y: number, paint: Paint): void;
  drawLine(startX: number, startY: number, stopX: number, stopY: number, paint: Paint): void;
  drawRect(rect: CanvasRect, paint: Paint): void;
  drawRoundRect(rect: CanvasRect, rx: number, ry: number, paint: Paint): void;
  drawCircle(cx: number, cy: number, radius: number, paint: Paint): void;
  drawOval(rect: CanvasRect, paint: Paint): void;
  drawArc(rect: CanvasRect, startAngle: number, sweepAngle: number, useCenter: boolean, paint: Paint): void;
  drawPath(path: Path, paint: Paint): void;
  /** Throws an `InvalidStateError` `DOMException` if `bitmap` is recycled or `'hardware'`. */
  drawBitmap(bitmap: Bitmap, left: number, top: number, paint?: Paint | null): void;
  /** Throws an `InvalidStateError` `DOMException` if `bitmap` is recycled or `'hardware'`. */
  drawBitmapRect(bitmap: Bitmap, src: BitmapRect | null, dst: CanvasRect, paint?: Paint | null): void;
  drawText(text: string, x: number, y: number, paint: Paint): void;
  drawTextOnPath(text: string, path: Path, paint: Paint, options?: { hOffset?: number; vOffset?: number }): void;
}
