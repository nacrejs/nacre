// macOS native structs: read-only JS value objects; setters also accept plain objects.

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
  readonly origin: CGPoint;
  readonly size: CGSize;
}

declare class NSEdgeInsets {
  constructor(top: number, left: number, bottom: number, right: number);
  readonly top: number;
  readonly left: number;
  readonly bottom: number;
  readonly right: number;
}

declare class NSDirectionalEdgeInsets {
  constructor(top: number, leading: number, bottom: number, trailing: number);
  readonly top: number;
  readonly leading: number;
  readonly bottom: number;
  readonly trailing: number;
}

type CGPointLike = CGPoint | { x: number; y: number };
type CGSizeLike = CGSize | { width: number; height: number };
type CGRectLike = CGRect | { x: number; y: number; width: number; height: number };
type NSEdgeInsetsLike = NSEdgeInsets | { top: number; left: number; bottom: number; right: number };
type NSDirectionalEdgeInsetsLike =
  | NSDirectionalEdgeInsets
  | { top: number; leading: number; bottom: number; trailing: number };

declare class NSRange {
  constructor(location: number, length: number);
  readonly location: number;
  readonly length: number;
}
type NSRangeLike = NSRange | { location: number; length: number };

declare class CGAffineTransform {
  constructor(a: number, b: number, c: number, d: number, tx: number, ty: number);
  readonly a: number;
  readonly b: number;
  readonly c: number;
  readonly d: number;
  readonly tx: number;
  readonly ty: number;
  static readonly identity: CGAffineTransform;
  static scale(sx: number, sy?: number): CGAffineTransform;
  static translation(tx: number, ty: number): CGAffineTransform;
  static rotation(radians: number): CGAffineTransform;
  concat(other: CGAffineTransform): CGAffineTransform;
  invert(): CGAffineTransform | null;
  readonly isIdentity: boolean;
  toString(): string;
}

declare class CATransform3D {
  constructor(
    m11: number, m12: number, m13: number, m14: number,
    m21: number, m22: number, m23: number, m24: number,
    m31: number, m32: number, m33: number, m34: number,
    m41: number, m42: number, m43: number, m44: number,
  );
  readonly m11: number; readonly m12: number; readonly m13: number; readonly m14: number;
  readonly m21: number; readonly m22: number; readonly m23: number; readonly m24: number;
  readonly m31: number; readonly m32: number; readonly m33: number; readonly m34: number;
  readonly m41: number; readonly m42: number; readonly m43: number; readonly m44: number;
  static readonly identity: CATransform3D;
  readonly isAffine: boolean;
  readonly affineTransform: CGAffineTransform;
  toString(): string;
}

declare class CAFrameRateRange {
  constructor(minimum: number, maximum: number, preferred?: number);
  readonly minimum: number;
  readonly maximum: number;
  readonly preferred: number;
  static readonly default: CAFrameRateRange;
  toString(): string;
}
type CAFrameRateRangeLike =
  | CAFrameRateRange
  | { minimum: number; maximum: number; preferred?: number };
