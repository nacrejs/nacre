// Structs: CGRect / CGPoint / CGSize / NSEdgeInsets and related (macOS)
(function (ctx) {
  'use strict';

  const { define, toNumber } = ctx;

  function defineStructFields(target, fields) {
    for (const [name, value, enumerable = true] of fields) {
      Object.defineProperty(target, name, {
        enumerable,
        get: () => value,
        set() {
          throw new TypeError(
            name + ' is read-only: structs are values, assign a whole new one instead');
        },
      });
    }
    Object.preventExtensions(target);
  }

  function num(v) {
    return v === undefined ? 0 : toNumber(v, 'a struct field');
  }

  const CGPoint = define(globalThis, 'CGPoint', class CGPoint {
    constructor(x, y) {
      defineStructFields(this, [['x', num(x)], ['y', num(y)]]);
    }
    toString() { return 'CGPoint(' + this.x + ', ' + this.y + ')'; }
  });

  const CGSize = define(globalThis, 'CGSize', class CGSize {
    constructor(width, height) {
      defineStructFields(this, [['width', num(width)], ['height', num(height)]]);
    }
    toString() { return 'CGSize(' + this.width + ', ' + this.height + ')'; }
  });

  const CAFrameRateRange = define(globalThis, 'CAFrameRateRange', class CAFrameRateRange {
    constructor(minimum, maximum, preferred) {
      defineStructFields(this, [
        ['minimum', num(minimum)],
        ['maximum', num(maximum)],
        ['preferred', num(preferred === undefined ? 0 : preferred)],
      ]);
    }
    static get default() {
      return new CAFrameRateRange(0, 0, 0);
    }
    toString() {
      return 'CAFrameRateRange(' + this.minimum + ', ' + this.maximum + ', ' + this.preferred + ')';
    }
  });

  const CGRect = define(globalThis, 'CGRect', class CGRect {
    constructor(x, y, width, height) {
      defineStructFields(this, [['x', num(x)], ['y', num(y)],
                                ['width', num(width)], ['height', num(height)]]);
    }
    get origin() { return new CGPoint(this.x, this.y); }
    get size() { return new CGSize(this.width, this.height); }
    toString() {
      return 'CGRect(' + this.x + ', ' + this.y + ', ' +
             this.width + ', ' + this.height + ')';
    }
  });

  const NSEdgeInsets = define(globalThis, 'NSEdgeInsets', class NSEdgeInsets {
    constructor(top, left, bottom, right) {
      defineStructFields(this, [['top', num(top)], ['left', num(left)],
                                ['bottom', num(bottom)], ['right', num(right)]]);
    }
    toString() {
      return 'NSEdgeInsets(' + this.top + ', ' + this.left + ', ' +
             this.bottom + ', ' + this.right + ')';
    }
  });

  const NSDirectionalEdgeInsets = define(globalThis, 'NSDirectionalEdgeInsets',
    class NSDirectionalEdgeInsets {
    constructor(top, leading, bottom, trailing) {
      defineStructFields(this, [['top', num(top)], ['leading', num(leading)],
                                ['bottom', num(bottom)], ['trailing', num(trailing)]]);
    }
    toString() {
      return 'NSDirectionalEdgeInsets(' + this.top + ', ' + this.leading + ', ' +
             this.bottom + ', ' + this.trailing + ')';
    }
  });

  const NSRange = define(globalThis, 'NSRange', class NSRange {
    constructor(location, length) {
      defineStructFields(this, [['location', num(location)], ['length', num(length)]]);
    }
    toString() { return 'NSRange(' + this.location + ', ' + this.length + ')'; }
  });

  const CGAffineTransform = define(globalThis, 'CGAffineTransform',
    class CGAffineTransform {
      constructor(a, b, c, d, tx, ty) {
        defineStructFields(this, [['a', num(a)], ['b', num(b)], ['c', num(c)],
                                  ['d', num(d)], ['tx', num(tx)], ['ty', num(ty)]]);
      }
      static get identity() { return new CGAffineTransform(1, 0, 0, 1, 0, 0); }
      static scale(sx, sy) {
        const x = num(sx);
        return new CGAffineTransform(x, 0, 0, sy === undefined ? x : num(sy), 0, 0);
      }
      static translation(tx, ty) {
        return new CGAffineTransform(1, 0, 0, 1, num(tx), num(ty));
      }
      static rotation(radians) {
        const r = num(radians);
        const cos = Math.cos(r);
        const sin = Math.sin(r);
        return new CGAffineTransform(cos, sin, -sin, cos, 0, 0);
      }
      concat(other) {
        const o = structArg(other, TRANSFORM_FIELDS, 'concat');
        return new CGAffineTransform(
          this.a * o.a + this.b * o.c,
          this.a * o.b + this.b * o.d,
          this.c * o.a + this.d * o.c,
          this.c * o.b + this.d * o.d,
          this.tx * o.a + this.ty * o.c + o.tx,
          this.tx * o.b + this.ty * o.d + o.ty);
      }
      invert() {
        const det = this.a * this.d - this.b * this.c;
        if (det === 0) return null;
        return new CGAffineTransform(
          this.d / det, -this.b / det, -this.c / det, this.a / det,
          (this.c * this.ty - this.d * this.tx) / det,
          (this.b * this.tx - this.a * this.ty) / det);
      }
      get isIdentity() {
        return this.a === 1 && this.b === 0 && this.c === 0 &&
               this.d === 1 && this.tx === 0 && this.ty === 0;
      }
      toString() {
        return 'CGAffineTransform(' + this.a + ', ' + this.b + ', ' + this.c +
               ', ' + this.d + ', ' + this.tx + ', ' + this.ty + ')';
      }
    });

  const T3D = ['m11', 'm12', 'm13', 'm14', 'm21', 'm22', 'm23', 'm24',
               'm31', 'm32', 'm33', 'm34', 'm41', 'm42', 'm43', 'm44'];
  function mul4(a, b) {
    const out = new Array(16);
    for (let r = 0; r < 4; r++) {
      for (let c = 0; c < 4; c++) {
        let sum = 0;
        for (let k = 0; k < 4; k++) sum += a[r * 4 + k] * b[k * 4 + c];
        out[r * 4 + c] = sum;
      }
    }
    return out;
  }
  const fromArray = (list) => new CATransform3D(...list);
  const CATransform3D = define(globalThis, 'CATransform3D', class CATransform3D {
    constructor(m11, m12, m13, m14, m21, m22, m23, m24,
                m31, m32, m33, m34, m41, m42, m43, m44) {
      const values = [m11, m12, m13, m14, m21, m22, m23, m24,
                      m31, m32, m33, m34, m41, m42, m43, m44];
      defineStructFields(this, T3D.map((name, i) => [name, num(values[i])]));
    }
    static get identity() {
      return new CATransform3D(1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1);
    }
    get isAffine() {
      return this.m13 === 0 && this.m14 === 0 && this.m23 === 0 && this.m24 === 0 &&
             this.m31 === 0 && this.m32 === 0 && this.m33 === 1 && this.m34 === 0 &&
             this.m43 === 0 && this.m44 === 1;
    }
    get affineTransform() {
      return new CGAffineTransform(this.m11, this.m12, this.m21, this.m22, this.m41, this.m42);
    }
    toString() {
      return 'CATransform3D(' + T3D.map((f) => this[f]).join(', ') + ')';
    }
  });

  function structArg(value, fields, what) {
    if (value == null || typeof value !== 'object') {
      throw new TypeError(
        what + ' needs an object with all of: ' + fields.join(', '));
    }
    const out = {};
    for (const f of fields) {
      const n = Number(value[f]);
      if (!Number.isFinite(n)) {
        throw new TypeError(
          what + ' is missing ' + f + ', or it is not a finite number');
      }
      out[f] = n;
    }
    return out;
  }

  const RECT_FIELDS = ['x', 'y', 'width', 'height'];
  const POINT_FIELDS = ['x', 'y'];
  const SIZE_FIELDS = ['width', 'height'];
  const INSETS_FIELDS = ['top', 'left', 'bottom', 'right'];
  const TRANSFORM_FIELDS = ['a', 'b', 'c', 'd', 'tx', 'ty'];
  const TRANSFORM3D_FIELDS = T3D;
  const FRAME_RATE_FIELDS = ['minimum', 'maximum', 'preferred'];
  const toRect = (o) => (o == null ? null : new CGRect(o.x, o.y, o.width, o.height));
  const toPoint = (o) => (o == null ? null : new CGPoint(o.x, o.y));
  const toSize = (o) => (o == null ? null : new CGSize(o.width, o.height));
  const toFrameRateRange = (o) =>
    (o == null ? null : new CAFrameRateRange(o.minimum, o.maximum, o.preferred));
  const toTransform3D = (o) => (o == null ? null : fromArray(T3D.map((f) => o[f])));
  const toInsets = (o) =>
    (o == null ? null : new NSEdgeInsets(o.top, o.left, o.bottom, o.right));

  ctx.platformCloneClasses = [
    'CGPoint', 'CGSize', 'CGRect', 'NSEdgeInsets', 'NSDirectionalEdgeInsets',
    'CGAffineTransform', 'CATransform3D', 'CAFrameRateRange', 'NSRange',
  ];

  Object.assign(ctx, {
    FRAME_RATE_FIELDS,
    INSETS_FIELDS,
    POINT_FIELDS,
    RECT_FIELDS,
    SIZE_FIELDS,
    TRANSFORM3D_FIELDS,
    defineStructFields,
    mul4,
    structArg,
    toFrameRateRange,
    toInsets,
    toPoint,
    toRect,
    toSize,
    toTransform3D,
  });
})
