// iOS native symbols. See the notes in types/ios.d.ts for the rules.
//
// Structs. They read as read-only JS objects; writes also accept plain objects.

// ---------------------------------------------------------------------------
// Structs
// ---------------------------------------------------------------------------
//
// Fields are **read-only**: in ObjC, view.frame.x = 10 is a compile error (it would change the
// returned temporary copy), and representing it as a writable object would make it silently do
// nothing. Here writing throws TypeError.
//
// To change one, assign a whole new value: view.frame = new CGRect(0, 0, 100, 50)

declare class CGPoint {
  constructor(x: number, y: number);
  readonly x: number;
  readonly y: number;
}

declare class CGSize {
  constructor(width: number, height: number);
  readonly width: number;
  readonly height: number;
}

declare class CGRect {
  constructor(x: number, y: number, width: number, height: number);
  readonly x: number;
  readonly y: number;
  readonly width: number;
  readonly height: number;
  /** Nested access, matching ObjC's {CGPoint origin; CGSize size;}. */
  readonly origin: CGPoint;
  readonly size: CGSize;
}

declare class UIEdgeInsets {
  constructor(top: number, left: number, bottom: number, right: number);
  readonly top: number;
  readonly left: number;
  readonly bottom: number;
  readonly right: number;
}

/**
 * Insets with direction, in points.
 *
 * The only difference from `UIEdgeInsets` is left and right: `leading` is the side where text
 * starts (left in left-to-right languages), `trailing` the side where it ends. In right-to-left
 * languages the two are swapped.
 */
declare class NSDirectionalEdgeInsets {
  constructor(top: number, leading: number, bottom: number, trailing: number);
  readonly top: number;
  readonly leading: number;
  readonly bottom: number;
  readonly trailing: number;
}

// Wide on write, narrow on read: a plain object works when assigning (accepted if all fields are
// there; one missing throws), but reads always return the struct class. So setters take Like and
// getters return the class itself.
type CGPointLike = CGPoint | { x: number; y: number };
type CGSizeLike = CGSize | { width: number; height: number };
type CGRectLike =
  | CGRect
  | { x: number; y: number; width: number; height: number };
/**
 * The desired frame rate range, for `CADisplayLink.preferredFrameRateRange`.
 *
 * All three set to 0 (the default) means follow the hardware. `preferred` is "what is wanted
 * most".
 */
declare class CAFrameRateRange {
  constructor(minimum: number, maximum: number, preferred?: number);
  readonly minimum: number;
  readonly maximum: number;
  readonly preferred: number;
}

type CAFrameRateRangeLike =
  | CAFrameRateRange
  | { minimum: number; maximum: number; preferred: number };

type UIEdgeInsetsLike =
  | UIEdgeInsets
  | { top: number; left: number; bottom: number; right: number };

type NSDirectionalEdgeInsetsLike =
  | NSDirectionalEdgeInsets
  | { top: number; leading: number; bottom: number; trailing: number };

/**
 * A 2D vector. Fields are read-only; writing one throws `TypeError`.
 *
 * When writing, a plain object with both fields also works: `{ dx: 0, dy: 2 }`.
 */
declare class CGVector {
  /** Omitted fields are 0. */
  constructor(dx?: number, dy?: number);
  readonly dx: number;
  readonly dy: number;
}
type CGVectorLike = CGVector | { dx: number; dy: number };

declare class NSRange {
  constructor(location: number, length: number);
  readonly location: number;
  readonly length: number;
}
type NSRangeLike = NSRange | { location: number; length: number };

/**
 * A 2×3 affine matrix.
 *
 * ```
 * | a  b  0 |
 * | c  d  0 |
 * | tx ty 1 |
 * ```
 *
 * On the ObjC side it is built by a set of C functions (`CGAffineTransformMakeScale` and the
 * like), but those functions are pure arithmetic, so the static factories here are computed in
 * JS without crossing the bridge.
 *
 * As with other structs, **fields are read-only**; to change it, replace it with a new one.
 */
declare class CGAffineTransform {
  constructor(a: number, b: number, c: number, d: number, tx: number, ty: number);
  readonly a: number;
  readonly b: number;
  readonly c: number;
  readonly d: number;
  readonly tx: number;
  readonly ty: number;

  /** The identity matrix: changes nothing. */
  static readonly identity: CGAffineTransform;
  /** Scale. With one argument both axes are the same. */
  static scale(sx: number, sy?: number): CGAffineTransform;
  /** Translation. */
  static translation(tx: number, ty: number): CGAffineTransform;
  /** Rotation, in **radians**, not degrees (consistent with Core Graphics). */
  static rotation(radians: number): CGAffineTransform;

  /**
   * Applies this transform first, then other; equivalent to `CGAffineTransformConcat(self, other)`.
   */
  concat(other: CGAffineTransform): CGAffineTransform;
  /** The inverse matrix. `null` when not invertible (determinant 0). */
  invert(): CGAffineTransform | null;
  readonly isIdentity: boolean;
  toString(): string;
}
