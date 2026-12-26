// Appearance: a view's background and foreground, opacity, visibility, elevation and shadow,
// outline and clipping, transforms and blur; the Drawable family (Drawable, ColorDrawable,
// GradientDrawable, RippleDrawable); RenderEffect (Android 12 and later).
//
// What reads back is what was written, colors included. Drawables keep their state in JS: one can
// be written while free and used on several views at once, and changes show up on every view that
// uses it.
//
// Animations also change alpha, elevation, the translations, scales and rotations: while the view
// is attached, reading them gives the current value, mid-animation included.
//
// Lengths are dp, angles are degrees, opacity is always 0–1. Colors are CSS strings (`'#rrggbb'`,
// `'#rrggbbaa'` with alpha last, `'#rgb'`, `'#rgba'`, `rgb()` / `rgba()`, `'transparent'`); a color
// that cannot be read logs a warning and leaves the value unchanged (as a property) or throws a
// `TypeError` (as a constructor argument).

// ---- Enums ----

/**
 * `view.visibility`: `'invisible'` is not drawn but still takes up its space in the layout;
 * `'gone'` is not drawn and takes up no space.
 */
type Visibility = 'visible' | 'invisible' | 'gone';

/**
 * `view.outlineProvider`: where the outline (the shape of the elevation shadow, and of the clip
 * with `clipToOutline`) comes from. `'background'` is the background's shape (a
 * `GradientDrawable`'s rounded corners, for example); `'bounds'` is the view's bounds;
 * `'paddedBounds'` is the bounds minus the padding; `'none'` is no outline (no shadow).
 */
type OutlineProvider = 'background' | 'bounds' | 'paddedBounds' | 'none';

/** `GradientDrawable.shape`. */
type GradientShape = 'rectangle' | 'oval' | 'line' | 'ring';

/** `GradientDrawable.gradientType`. */
type GradientType = 'linearGradient' | 'radialGradient' | 'sweepGradient';

/**
 * `GradientDrawable.orientation`: which way a linear gradient runs, from the first color to the
 * last (`'trBl'` is top right to bottom left).
 */
type GradientOrientation =
  | 'topBottom'
  | 'trBl'
  | 'rightLeft'
  | 'brTl'
  | 'bottomTop'
  | 'blTr'
  | 'leftRight'
  | 'tlBr';

/**
 * How a blur samples pixels beyond the view's edge (`RenderEffect.createBlurEffect()`): `'clamp'`
 * repeats the edge pixel, `'repeat'` repeats the image, `'mirror'` repeats it mirrored, `'decal'`
 * is transparent.
 */
type EdgeTreatment = 'clamp' | 'repeat' | 'mirror' | 'decal';

// ---- The Drawable family ----

/**
 * Something drawn in a view: its `background` or `foreground`. Abstract: create one of its
 * subclasses (`ColorDrawable`, `GradientDrawable`, `RippleDrawable`); a JS class extending
 * `Drawable` directly cannot be constructed either.
 */
declare abstract class Drawable extends EventTarget {
  /** Opacity, 0–1 (not Java's 0–255). Defaults to `1`. Outside 0–1 throws a `RangeError`. */
  alpha: number;
  /** Level, an integer 0–10000 (used by shapes with `useLevel`). Defaults to `0`. Outside 0–10000 throws a `RangeError`. */
  level: number;
}

/**
 * A solid color.
 *
 * ```js
 * view.background = new ColorDrawable('#336699');
 * ```
 */
declare class ColorDrawable extends Drawable {
  /** `color` omitted is fully transparent. An unreadable color throws a `TypeError`. */
  constructor(color?: string);
  /** The color. Defaults to `'#00000000'` (transparent). */
  color: string;
}

/** One color of a gradient, at a position along it. */
interface GradientColorStop {
  readonly color: string;
  /** Where along the gradient, 0–1. */
  readonly offset: number;
}

/** `GradientDrawable.cornerRadii`: two radii per corner (horizontal, vertical), clockwise from the top left, in dp. */
type CornerRadii = readonly [number, number, number, number, number, number, number, number];

/**
 * A shape (rectangle, oval, line, ring) filled with a solid color or a gradient, with rounded
 * corners and a stroke. Everything is set through properties.
 *
 * ```js
 * const card = new GradientDrawable();
 * card.color = '#ffffff';
 * card.cornerRadius = 12;
 * card.strokeWidth = 1;
 * card.strokeColor = '#dddddd';
 * view.background = card;
 * ```
 */
declare class GradientDrawable extends Drawable {
  constructor();
  /** Defaults to `'rectangle'`. */
  shape: GradientShape;
  /**
   * The solid fill color; `null` is no solid fill. Writing a color sets `colors` to `null`; writing
   * `null` leaves `colors` alone. Defaults to `null`.
   */
  color: string | null;
  /**
   * The gradient's colors (at least 2, or a `RangeError`): either all plain colors, spread evenly,
   * or all `{ color, offset }`, or a `TypeError`. Reads back frozen. Writing a gradient sets `color`
   * to `null`; `null` is no gradient. If one color is unreadable, a warning is logged and nothing
   * changes. Defaults to `null`.
   */
  colors: readonly string[] | readonly GradientColorStop[] | null;
  /** Defaults to `'linearGradient'`. */
  gradientType: GradientType;
  /** The direction of a linear gradient. Defaults to `'topBottom'`. */
  orientation: GradientOrientation;
  /** The gradient's center, relative to the drawable's width (`0.5` is the middle; may be outside 0–1). Defaults to `0.5`. */
  gradientCenterX: number;
  /** The gradient's center, relative to the drawable's height (`0.5` is the middle; may be outside 0–1). Defaults to `0.5`. */
  gradientCenterY: number;
  /** The radius of a radial gradient, in dp; `null` is not set. Defaults to `null`. */
  gradientRadius: number | null;
  /** The radius of all four corners, in dp. Writing it sets `cornerRadii` to `null`. Defaults to `0`. */
  cornerRadius: number;
  /**
   * Each corner's radii, in dp, used instead of `cornerRadius` when not `null`. Reads back frozen.
   * Defaults to `null`.
   */
  cornerRadii: CornerRadii | null;
  /** A ring's inner radius, in dp; `null` is worked out from `innerRadiusRatio`. Defaults to `null`. */
  innerRadius: number | null;
  /** A ring's inner radius as the drawable's width divided by this. Greater than 0. Defaults to `3`. */
  innerRadiusRatio: number;
  /** A ring's thickness, in dp; `null` is worked out from `thicknessRatio`. Defaults to `null`. */
  thickness: number | null;
  /** A ring's thickness as the drawable's width divided by this. Greater than 0. Defaults to `9`. */
  thicknessRatio: number;
  /** Whether drawing uses `level` (for example to draw a partial `'ring'` arc). Defaults to `false`. */
  useLevel: boolean;
  /** The size the drawable asks for, in dp; `null` is none. Defaults to `null`. */
  intrinsicWidth: number | null;
  /** The size the drawable asks for, in dp; `null` is none. Defaults to `null`. */
  intrinsicHeight: number | null;
  /** The stroke's width, in dp; `0` is no stroke. Defaults to `0`. */
  strokeWidth: number;
  /** Defaults to `'#000000'`. */
  strokeColor: string;
  /** The length of each dash, in dp; `0` is a solid line. Defaults to `0`. */
  strokeDashWidth: number;
  /** The gap between dashes, in dp. Defaults to `0`. */
  strokeDashGap: number;
}

/**
 * The ripple shown when a view is pressed, drawn over `content`.
 *
 * ```js
 * const ripple = new RippleDrawable('#00000040');
 * ripple.content = card;
 * button.background = ripple;
 * ```
 */
declare class RippleDrawable extends Drawable {
  /** An unreadable color, or none, throws a `TypeError`. */
  constructor(color: string);
  /** The ripple's color. */
  color: string;
  /** The ripple's largest radius, in dp; `null` follows the view's size. Defaults to `null`. */
  radius: number | null;
  /**
   * What is drawn under the ripple. Defaults to `null`. A drawable that contains this one throws a
   * `HierarchyRequestError` `DOMException`.
   */
  content: Drawable | null;
  /**
   * Where the ripple may be drawn: only where the mask is opaque. `null` bounds it by `content`, or
   * by the view when there is none. Defaults to `null`. A drawable that contains this one throws a
   * `HierarchyRequestError` `DOMException`.
   */
  mask: Drawable | null;
}

// ---- RenderEffect: Android 12 and later ----

/**
 * An effect drawn over a whole view (`view.renderEffect`): a blur. Cannot be changed once created,
 * and has no readable members. Created with `RenderEffect.createBlurEffect()`; JS cannot `new` it.
 * Only on Android 12 and later; on Android 11 the global `RenderEffect` does not exist.
 */
interface RenderEffect {}

interface BlurEffectOptions {
  /** The horizontal blur radius, in dp. Required. */
  radiusX: number;
  /** The vertical blur radius, in dp. Required. */
  radiusY: number;
  /** How pixels beyond the edge are sampled. Defaults to `'clamp'`. */
  edgeTreatment?: EdgeTreatment;
}

interface RenderEffectConstructor extends Function {
  readonly prototype: RenderEffect;
  /**
   * A Gaussian blur. A missing radius or an unknown `edgeTreatment` throws a `TypeError`; a negative
   * radius throws a `RangeError`.
   *
   * ```js
   * if (typeof RenderEffect !== 'undefined') {
   *   view.renderEffect = RenderEffect.createBlurEffect({ radiusX: 8, radiusY: 8 });
   * }
   * ```
   */
  createBlurEffect(options: BlurEffectOptions): RenderEffect;
}

/** `undefined` on Android 11, where the system has no RenderEffect. */
declare var RenderEffect: RenderEffectConstructor | undefined;

// ---- Added to View ----

interface View {
  /** Drawn behind the content. Defaults to `null`. */
  background: Drawable | null;
  /** Drawn over the content. Defaults to `null`. */
  foreground: Drawable | null;
  /** Opacity, 0–1. Defaults to `1`. Outside 0–1 throws a `RangeError`. */
  alpha: number;
  /** Defaults to `'visible'`. */
  visibility: Visibility;
  /**
   * How high above its parent the view floats, in dp; casts a shadow in the outline's shape. May be
   * negative. Defaults to `0`.
   */
  elevation: number;
  /** Moves the view right from where the layout put it, in dp. Defaults to `0`. */
  translationX: number;
  /** Moves the view down from where the layout put it, in dp. Defaults to `0`. */
  translationY: number;
  /** Raises the view on top of `elevation`, in dp. Defaults to `0`. */
  translationZ: number;
  /** Horizontal scale, around `pivot`. Defaults to `1`. */
  scaleX: number;
  /** Vertical scale, around `pivot`. Defaults to `1`. */
  scaleY: number;
  /** Rotation in the plane of the screen, around `pivot`, in degrees, clockwise. Defaults to `0`. */
  rotation: number;
  /** Rotation around the horizontal axis through `pivot`, in degrees. Defaults to `0`. */
  rotationX: number;
  /** Rotation around the vertical axis through `pivot`, in degrees. Defaults to `0`. */
  rotationY: number;
  /**
   * The center of scaling and rotation, in dp from the view's top left. `null` is the view's center
   * (and follows its size). Reads back frozen. Defaults to `null`.
   */
  pivot: { readonly x: number; readonly y: number } | null;
  /** How far the camera is from the view for `rotationX` and `rotationY`, in dp. Not negative. Defaults to `1280`. */
  cameraDistance: number;
  /** Where the outline comes from. Defaults to `'background'`. */
  outlineProvider: OutlineProvider;
  /** Whether the content is clipped to the outline (rounded corners, for example). Defaults to `false`. */
  clipToOutline: boolean;
  /** The color of the ambient part of the elevation shadow. Defaults to `'#000000'`. */
  outlineAmbientShadowColor: string;
  /** The color of the directional part of the elevation shadow. Defaults to `'#000000'`. */
  outlineSpotShadowColor: string;
  /**
   * An effect drawn over the whole view (a blur); `null` is none. Defaults to `null`. Android 12 and
   * later; on Android 11 views have no such property.
   */
  renderEffect?: RenderEffect | null;
}
