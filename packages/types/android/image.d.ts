// Type definitions for AImageDecoder, AnimatedImageDrawable, Bitmap bulk pixels, and ImageView.cropToPadding.

type ImageDecoderSource = string | Blob | ArrayBuffer | ArrayBufferView;
type ImageDecoderAllocator = 'default' | 'software' | 'sharedMemory' | 'hardware';
type ImageDecoderMemoryPolicy = 'default' | 'lowRam';

interface ImageDecoderOptions {
  targetSize?: { width: number; height: number };
  targetSampleSize?: number;
  crop?: Rect | { left: number; top: number; right: number; bottom: number };
  allocator?: ImageDecoderAllocator;
  memorySizePolicy?: ImageDecoderMemoryPolicy;
  mutable?: boolean;
  unpremultiplied?: boolean;
  decodeAsAlphaMask?: boolean;
}

declare namespace AImageDecoder {
  class ImageInfo {
    private constructor();
    readonly width: number;
    readonly height: number;
    readonly mimeType: string;
    readonly isAnimated: boolean;
    readonly colorSpace: string | null;
  }
}

declare class AImageDecoder {
  private constructor();
  static isMimeTypeSupported(mimeType: string): boolean;
  static decodeHeader(source: ImageDecoderSource): Promise<AImageDecoder.ImageInfo>;
  static decodeBitmap(source: ImageDecoderSource, options?: ImageDecoderOptions): Promise<Bitmap>;
  static decodeDrawable(source: ImageDecoderSource, options?: ImageDecoderOptions): Promise<Drawable>;
}

interface AnimatedImageDrawableEventMap {
  animationstart: Event;
  animationend: Event;
}

declare class AnimatedImageDrawable extends Drawable {
  private constructor();
  readonly isRunning: boolean;
  repeatCount: number | 'infinite';
  start(): void;
  stop(): void;
  addEventListener<K extends keyof AnimatedImageDrawableEventMap>(
    type: K,
    callback: ((event: AnimatedImageDrawableEventMap[K]) => void) | null,
    options?: { once?: boolean },
  ): void;
  addEventListener(type: string, callback: ((event: Event) => void) | null, options?: { once?: boolean }): void;
  removeEventListener<K extends keyof AnimatedImageDrawableEventMap>(
    type: K,
    callback: ((event: AnimatedImageDrawableEventMap[K]) => void) | null,
  ): void;
  removeEventListener(type: string, callback: ((event: Event) => void) | null): void;
  dispatchEvent(event: Event): boolean;
}

type BitmapPixelsRect =
  | Rect
  | { left: number; top: number; right: number; bottom: number }
  | { x: number; y: number; width: number; height: number };

interface Bitmap {
  readonly isPremultiplied: boolean;
  getPixels(rect?: BitmapPixelsRect): Promise<Uint8ClampedArray>;
  setPixels(data: ArrayBuffer | ArrayBufferView, rect?: BitmapPixelsRect): Promise<void>;
}

interface ImageView {
  cropToPadding: boolean;
}
