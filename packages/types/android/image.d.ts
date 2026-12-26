// Images: AImageDecoder (Android's ImageDecoder), Bitmap, BitmapDrawable, AnimatedImageDrawable and
// ImageView.
//
// Decoding always happens in the background and returns a Promise; mistakes in the arguments
// reject it too. Bitmap and AnimatedImageDrawable are values: they exist as soon as they are decoded
// and any activity can use them. Bitmap sizes are px (indices into the pixel data); lengths on
// screen are dp.

// ---- Enums ----

/** `allocator` in the decoding options: where the decoded pixels are kept. */
type ImageAllocator = 'default' | 'software' | 'sharedMemory' | 'hardware';

/** `memorySizePolicy` in the decoding options. */
type ImageMemoryPolicy = 'lowRam' | 'default';

/** `ImageView.scaleType`: how the image is fitted into the view. */
type ScaleType =
  | 'matrix'
  | 'fitXY'
  | 'fitStart'
  | 'fitCenter'
  | 'fitEnd'
  | 'center'
  | 'centerCrop'
  | 'centerInside';

/** How an image is tiled beyond its edges. `'decal'` exists from Android 12. */
type BitmapTileMode = 'clamp' | 'repeat' | 'mirror' | 'decal';

/** A blend mode: Android's PorterDuff.Mode in camel case. */
type PorterDuffMode =
  | 'clear'
  | 'src'
  | 'dst'
  | 'srcOver'
  | 'dstOver'
  | 'srcIn'
  | 'dstIn'
  | 'srcOut'
  | 'dstOut'
  | 'srcAtop'
  | 'dstAtop'
  | 'xor'
  | 'darken'
  | 'lighten'
  | 'multiply'
  | 'screen'
  | 'add'
  | 'overlay';

/** `AnimatedImageDrawable.repeatCount`'s named value: `'infinite'` plays forever. */
type RepeatCount = 'infinite';

/**
 * `Bitmap.config`: how the pixels are stored, Android's Bitmap.Config in camel case.
 * `'rgba1010102'` exists from Android 13.
 */
type BitmapConfig = 'alpha8' | 'rgb565' | 'argb4444' | 'argb8888' | 'rgbaF16' | 'hardware' | 'rgba1010102';

/**
 * `Bitmap.compress()`'s `format`: `'jpeg'` and `'webpLossy'` lose detail (`quality` sets how much),
 * `'png'` and `'webpLossless'` do not.
 */
type BitmapCompressFormat = 'jpeg' | 'png' | 'webpLossy' | 'webpLossless';

/** An area of a bitmap, in px. */
interface BitmapRect {
  x: number;
  y: number;
  width: number;
  height: number;
}

// ---- AImageDecoder ----

/**
 * Where an image comes from: a `Blob`, an `ArrayBuffer`, a typed array or `DataView` (only the range
 * it sees), or a path relative to the project's assets/.
 */
type AImageDecoderSource = Blob | ArrayBuffer | ArrayBufferView | string;

/** Decoding settings. All sizes are px. A member that is `undefined` counts as not given. */
interface AImageDecoderOptions {
  /** Decode at this size. Cannot be given together with `targetSampleSize`. */
  targetSize?: {
    /** Greater than 0. */
    width: number;
    /** Greater than 0. */
    height: number;
  };
  /**
   * Decode at 1/n of the size in each direction; an integer greater than 0. Cannot be given together
   * with `targetSize`.
   */
  targetSampleSize?: number;
  /** Decode only this area, in the size after `targetSize` or `targetSampleSize`. */
  crop?: {
    /** 0 or more. */
    x: number;
    /** 0 or more. */
    y: number;
    /** Greater than 0. */
    width: number;
    /** Greater than 0. */
    height: number;
  };
  /**
   * Where the pixels are kept. `'hardware'` (graphics memory) cannot be read with `getPixel()`.
   * Defaults to `'default'` (the system decides).
   */
  allocator?: ImageAllocator;
  /**
   * `'lowRam'` lets the system use a smaller format (an opaque image as `'rgb565'`). Defaults to
   * `'default'`.
   */
  memorySizePolicy?: ImageMemoryPolicy;
  /** Decode to a bitmap that can be changed. Not with `allocator: 'hardware'`. */
  mutableRequired?: boolean;
  /** Keep the color channels not multiplied by alpha. */
  unpremultipliedRequired?: boolean;
  /** Treat a one-channel (grayscale) image as an alpha mask. Not with `allocator: 'hardware'`. */
  decodeAsAlphaMaskEnabled?: boolean;
}

/** Decoding settings for `decodeDrawable()`: a drawable cannot be decoded as mutable. */
interface AImageDecoderDrawableOptions extends Omit<AImageDecoderOptions, 'mutableRequired'> {
  mutableRequired?: false;
}

/**
 * Decodes images (PNG, JPEG, WebP, GIF, HEIF…), Android's ImageDecoder. Only static methods; JS
 * cannot `new` it. Named AImageDecoder because the Web already has an ImageDecoder.
 *
 * ```js
 * const bitmap = await AImageDecoder.decodeBitmap('images/photo.png', { targetSize: { width: 200, height: 150 } });
 * ```
 *
 * Mistakes in the arguments reject the Promise with a `TypeError` or `RangeError`; exceptions Java
 * throws reject it with an `Error` named after the exception (`DecodeException`,
 * `FileNotFoundException`…).
 */
declare class AImageDecoder {
  private constructor();
  /** The class of `decodeHeader()`'s result. JS cannot `new` it. */
  static readonly ImageInfo: abstract new () => AImageDecoder.ImageInfo;
  /** Reads only the start of the image (size, type, whether it is animated); no pixels are decoded. */
  static decodeHeader(input: AImageDecoderSource): Promise<AImageDecoder.ImageInfo>;
  /** Decodes to one bitmap: the first frame of an animated image. */
  static decodeBitmap(input: AImageDecoderSource, options?: AImageDecoderOptions | null): Promise<Bitmap>;
  /**
   * Decodes to a drawable: an `AnimatedImageDrawable` for an animated image, otherwise a
   * `BitmapDrawable` holding the decoded bitmap.
   */
  static decodeDrawable(
    input: AImageDecoderSource,
    options?: AImageDecoderDrawableOptions | null,
  ): Promise<BitmapDrawable | AnimatedImageDrawable>;
  /** Whether this MIME type (`'image/webp'`) can be decoded. */
  static isMimeTypeSupported(mimeType: string): boolean;
}

declare namespace AImageDecoder {
  /** What `AImageDecoder.decodeHeader()` reads. A snapshot: the fields are read-only. */
  interface ImageInfo {
    /** The image's size, in px. Frozen. */
    readonly size: { readonly width: number; readonly height: number };
    /** For example `'image/png'`. */
    readonly mimeType: string;
    readonly isAnimated: boolean;
  }
}

// ---- Bitmap ----

/**
 * Decoded pixels. JS cannot `new` it; it comes from `AImageDecoder.decodeBitmap()`,
 * `Bitmap.createScaledBitmap()`, `Bitmap.createBitmap()` or `copy()`. To show one, wrap it in a
 * `BitmapDrawable`.
 *
 * Pixel data (`getPixels()`, `setPixels()`) is RGBA, one byte per channel, not premultiplied, sRGB,
 * row by row, like the Web's `ImageData.data`, whatever `config` is.
 *
 * Using a recycled bitmap throws an `InvalidStateError` `DOMException`.
 */
declare class Bitmap {
  private constructor();
  /** The width, in px. Still readable after `recycle()`. */
  readonly width: number;
  /** The height, in px. Still readable after `recycle()`. */
  readonly height: number;
  /** How the pixels are stored. `null` when it is none of the public formats. */
  readonly config: BitmapConfig | null;
  /** The bytes the pixels take. */
  readonly byteCount: number;
  /** The bytes allocated for the pixels; not less than `byteCount`. */
  readonly allocationByteCount: number;
  readonly isMutable: boolean;
  /** Whether the color channels are multiplied by alpha. `false` for an opaque image. */
  readonly isPremultiplied: boolean;
  readonly hasAlpha: boolean;
  readonly isRecycled: boolean;
  /**
   * Pixels per inch: how big the image is on screen (at 160 one pixel is 1 dp). An integer greater
   * than 0. `null` means not set: one pixel of the image is one pixel on screen.
   */
  density: number | null;
  /**
   * Reads one pixel, as `'#rrggbb'` (opaque) or `'#rrggbbaa'`. Coordinates are px. Throws a
   * `RangeError` outside the bitmap, and an `InvalidStateError` `DOMException` when the bitmap is
   * recycled or its config is `'hardware'`.
   */
  getPixel(x: number, y: number): string;
  /**
   * Reads the pixels of `rect` (the whole bitmap when not given) on a background thread. Resolves
   * with a new array of `width × height × 4` bytes. Rejects with a `RangeError` when `rect` is
   * outside the bitmap, and with an `InvalidStateError` `DOMException` when the bitmap is recycled or
   * its config is `'hardware'` (`copy()` it to `'argb8888'` first).
   */
  getPixels(rect?: BitmapRect | null): Promise<Uint8ClampedArray>;
  /**
   * Writes `data` into `rect` (the whole bitmap when not given). `data` is copied at the call; the
   * bitmap has changed when the Promise resolves. Rejects with a `RangeError` when the length of
   * `data` is not `width × height × 4` or `rect` is outside the bitmap, with a
   * `NoModificationAllowedError` `DOMException` when the bitmap is immutable, and with an
   * `InvalidStateError` `DOMException` when it is recycled or its config is `'hardware'`.
   */
  setPixels(data: Uint8ClampedArray | Uint8Array, rect?: BitmapRect | null): Promise<void>;
  /**
   * Sets one pixel to a CSS color. Coordinates are px. Throws a `RangeError` outside the bitmap, a
   * `NoModificationAllowedError` `DOMException` when the bitmap is immutable, and an
   * `InvalidStateError` `DOMException` when it is recycled or its config is `'hardware'`.
   */
  setPixel(x: number, y: number, color: string): void;
  /** Fills the whole bitmap with a CSS color. Throws like `setPixel()`. */
  eraseColor(color: string): void;
  /**
   * Copies into a new bitmap. `config` defaults to this bitmap's, `isMutable` to `false`. Throws a
   * `TypeError` for a `'hardware'` copy that is mutable.
   */
  copy(options?: { config?: BitmapConfig; isMutable?: boolean } | null): Bitmap;
  /**
   * Encodes the pixels as they are at the call into an image file, on a background thread.
   * `quality` is an integer 0–100 (decimal part truncated toward zero) and defaults to `92`; the
   * lossless formats ignore it. Resolves with a `Blob` whose `type` is `'image/jpeg'`,
   * `'image/png'` or `'image/webp'`. Rejects with `RangeError` outside 0–100, or an
   * `EncodingError` `DOMException` when Android cannot encode it.
   */
  compress(options: { format: BitmapCompressFormat; quality?: number }): Promise<Blob>;
  /**
   * Frees the pixels' memory now. Throws an `InvalidStateError` `DOMException` while a view attached
   * to an activity shows it, or while `getPixels()`, `setPixels()` or `compress()` is working on it.
   * Calling it again does nothing.
   */
  recycle(): void;
  /**
   * Scales to a new bitmap, in px. `filter` is whether to interpolate (defaults to `true`). An
   * immutable bitmap scaled to its own size comes back as is.
   */
  static createScaledBitmap(src: Bitmap, options: { width: number; height: number; filter?: boolean }): Bitmap;
  /** Copies an area into a new bitmap, in px. Throws a `RangeError` when the area is outside `src`. */
  static createBitmap(src: Bitmap, options: BitmapRect): Bitmap;
  /**
   * A new blank bitmap, fully transparent and mutable, in px. `config` defaults to `'argb8888'`
   * and cannot be `'hardware'`.
   */
  static createBitmap(options: { width: number; height: number; config?: BitmapConfig }): Bitmap;
}

// ---- Drawables ----

/** Draws a bitmap; scaled by the bitmap's `density`. */
declare class BitmapDrawable extends Drawable {
  /** `bitmap` may be `null` (draws nothing); a recycled one throws an `InvalidStateError` `DOMException`. */
  constructor(bitmap: Bitmap | null);
  /** The bitmap drawn. `null` draws nothing. */
  bitmap: Bitmap | null;
  /** Horizontal tiling. `null` means no tiling. Defaults to `null`. */
  tileModeX: BitmapTileMode | null;
  /** Vertical tiling. `null` means no tiling. Defaults to `null`. */
  tileModeY: BitmapTileMode | null;
  /** Whether to interpolate when scaling. Defaults to `true`. */
  isFilterBitmap: boolean;
}

/** The event object for each event name on an animated image. */
interface AnimatedImageDrawableEventMap {
  /** Started playing. */
  'animationstart': Event;
  /** Finished playing, or was stopped. */
  'animationend': Event;
}

/**
 * An animated image (GIF, animated WebP, HEIF). JS cannot `new` it; it comes from
 * `AImageDecoder.decodeDrawable()`. Used on several views, they all show the same frame and play
 * together.
 */
declare class AnimatedImageDrawable extends Drawable {
  private constructor();
  /**
   * How many more times to play after the first; 0 or more, or `'infinite'` to play forever.
   * Defaults to what the file says.
   */
  repeatCount: number | RepeatCount;
  readonly isRunning: boolean;
  /** Starts playing. Works when not on any view; it only moves while it is drawn. */
  start(): void;
  /** Stops playing. */
  stop(): void;

  addEventListener<K extends keyof AnimatedImageDrawableEventMap>(
    type: K,
    callback: ((event: AnimatedImageDrawableEventMap[K]) => void) | null,
    options?: AddEventListenerOptions,
  ): void;
  /** Custom events: names the runtime does not know are JS's own events, dispatched with `dispatchEvent`. */
  addEventListener(type: string, callback: EventListener | null, options?: AddEventListenerOptions): void;
  removeEventListener<K extends keyof AnimatedImageDrawableEventMap>(
    type: K,
    callback: ((event: AnimatedImageDrawableEventMap[K]) => void) | null,
  ): void;
  removeEventListener(type: string, callback: EventListener | null): void;
}

// ---- ImageView ----

/** `ImageView.colorFilter` as it reads back: a frozen copy with `mode` filled in. */
interface ImageColorFilter {
  readonly color: string;
  readonly mode: PorterDuffMode;
}

/** What `ImageView.colorFilter` takes. */
interface ImageColorFilterInit {
  color: string;
  /** How the color is blended with the image. Defaults to `'srcAtop'`. */
  mode?: PorterDuffMode;
}

/** Shows an image (any `Drawable`). */
declare class ImageView extends View {
  /** Takes no arguments. The view starts out free. */
  constructor();
  /** What it shows. `null` shows nothing. Defaults to `null`. */
  drawable: Drawable | null;
  /** Whether the view sizes itself to the image's aspect ratio. Defaults to `false`. */
  adjustViewBounds: boolean;
  /** How the image is fitted into the view. Defaults to `'fitCenter'`. */
  scaleType: ScaleType;
  /** The largest width, in dp; only takes effect with `adjustViewBounds`. `null` is unlimited. Defaults to `null`. */
  maxWidth: number | null;
  /** The largest height, in dp; only takes effect with `adjustViewBounds`. `null` is unlimited. Defaults to `null`. */
  maxHeight: number | null;
  /** The image's opacity, 0–1. Defaults to `1`. */
  imageAlpha: number;
  /** Whether the image is clipped to the padding. Defaults to `false`. */
  cropToPadding: boolean;
  /** Tints the image. `null` means no tint. Defaults to `null`. */
  get colorFilter(): ImageColorFilter | null;
  set colorFilter(value: ImageColorFilterInit | null);
}
