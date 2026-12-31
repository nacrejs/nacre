// Type definitions for @nacrejs/android-barcode.
//
// CameraX live preview and bundled ML Kit barcode scanning are a capability package: without this
// package installed, these types and globals do not exist.
//
// Add this reference at the top of your entry file alongside @nacrejs/types/android:
//
//     /// <reference types="@nacrejs/types/android" />
//     /// <reference types="@nacrejs/android-barcode" />
//
// Explicitly not included: built-in scan frames or overlay widgets, video recording, photo capture,
// per-frame raw pixel streams to JS, and multiple simultaneous camera preview views.

/** Supported 1D and 2D barcode formats recognized by bundled ML Kit. */
type BarcodeFormat =
  | 'code128'
  | 'code39'
  | 'code93'
  | 'codabar'
  | 'ean13'
  | 'ean8'
  | 'itf'
  | 'upca'
  | 'upce'
  | 'qrCode'
  | 'pdf417'
  | 'aztec'
  | 'dataMatrix';

/** Structured content category inferred from the decoded barcode payload. */
type BarcodeValueType =
  | 'unknown'
  | 'contactInfo'
  | 'email'
  | 'isbn'
  | 'phone'
  | 'product'
  | 'sms'
  | 'text'
  | 'url'
  | 'wifi'
  | 'geo'
  | 'calendarEvent'
  | 'driverLicense';

/** Which camera lens `BarcodePreviewView` binds to. */
type BarcodeLensFacing = 'back' | 'front';

/** How the live camera feed scales inside `BarcodePreviewView` (`PreviewView.ScaleType`). */
type BarcodePreviewScaleType =
  | 'fillStart'
  | 'fillCenter'
  | 'fillEnd'
  | 'fitStart'
  | 'fitCenter'
  | 'fitEnd';

/** Rectangle bounds of a recognized barcode. Coordinates are dp for live preview, px for `scanBitmap`. */
interface BarcodeBoundingBox {
  readonly left: number;
  readonly top: number;
  readonly right: number;
  readonly bottom: number;
}

/** Corner point of a recognized barcode. Coordinates are dp for live preview, px for `scanBitmap`. */
interface BarcodePoint {
  readonly x: number;
  readonly y: number;
}

/** One recognized barcode returned by `BarcodeDetectEvent.barcodes` or `BarcodeScanner.scanBitmap()`. */
interface Barcode {
  readonly format: BarcodeFormat;
  readonly valueType: BarcodeValueType;
  readonly rawValue: string | null;
  readonly rawBytes: Uint8Array | null;
  readonly displayValue: string | null;
  readonly boundingBox: BarcodeBoundingBox | null;
  readonly cornerPoints: readonly BarcodePoint[] | null;
}

interface BarcodeDetectEventInit extends EventInit {
  barcodes?: readonly Barcode[];
}

/** Fired by `BarcodePreviewView` when at least one barcode is recognized in a frame. */
declare class BarcodeDetectEvent extends Event {
  constructor(type: string, eventInitDict?: BarcodeDetectEventInit);
  /** Decoded barcodes in view dp coordinates, frozen. */
  readonly barcodes: readonly Barcode[];
}

interface BarcodePreviewViewEventMap extends ViewEventMap {
  /** CameraX session bound and preview started. */
  'start': Event;
  /** CameraX session stopped (after `stop()`, detach, or activity destruction). */
  'stop': Event;
  /** At least one barcode was recognized in the current frame while `scanning` is `true`. */
  'detect': BarcodeDetectEvent;
  /** Camera start or runtime failure (`NotAllowedError`, `NotFoundError`, `OperationError`). */
  'error': ErrorEvent;
}

/**
 * A `View` backed by CameraX `PreviewView` and bundled ML Kit barcode analysis.
 *
 * Starts free like any other `View`; attach it to an activity before calling `start()`.
 * Detaching from the activity or destroying the activity automatically stops the camera.
 */
declare class BarcodePreviewView extends View {
  constructor(activity: Activity);

  /** How the preview image fills this view. Defaults to `'fillCenter'`. */
  scaleType: BarcodePreviewScaleType;
  /** Which camera to use (`'back'` or `'front'`). Defaults to `'back'`. */
  lensFacing: BarcodeLensFacing;
  /**
   * Formats to recognize, or `null` for all supported formats. Defaults to `null`.
   * Assigning an empty array or unknown format throws `TypeError`.
   */
  formats: readonly BarcodeFormat[] | null;
  /**
   * Whether incoming frames are analyzed for barcodes while running. Defaults to `true`.
   * Set to `false` to pause recognition without tearing down the live preview.
   */
  scanning: boolean;
  /** Torch (flashlight) state while running. Defaults to `false`. */
  torch: boolean;
  /** Target camera zoom ratio (`> 0`). Defaults to `1`; clamped to `[minZoomRatio, maxZoomRatio]` while running. */
  zoomRatio: number;

  /** Whether the camera session is currently active. */
  readonly running: boolean;
  /** Whether the active camera has a torch unit (`false` when stopped or unavailable). */
  readonly hasTorch: boolean;
  /** Minimum supported zoom ratio of the active camera (`1` when stopped). */
  readonly minZoomRatio: number;
  /** Maximum supported zoom ratio of the active camera (`1` when stopped). */
  readonly maxZoomRatio: number;

  /**
   * Attach CameraX preview and barcode analysis to the owning activity's lifecycle.
   * Idempotent if already running. Rejects with `InvalidStateError` when free,
   * `NotAllowedError` when `CAMERA` permission is missing, `NotFoundError` when no matching
   * camera is available, or `OperationError` on camera binding errors.
   */
  start(): Promise<void>;
  /**
   * Unbind CameraX and release camera hardware. Idempotent if not running.
   * Also happens automatically when the view detaches or its activity is destroyed.
   */
  stop(): Promise<void>;
  /**
   * Trigger autofocus and metering at `(x, y)` in this view's dp coordinates.
   * Rejects with `TypeError` for non-finite coordinates, or `InvalidStateError` when not running.
   */
  focusAt(x: number, y: number): Promise<void>;

  addEventListener<K extends keyof BarcodePreviewViewEventMap>(
    type: K,
    callback: ((event: BarcodePreviewViewEventMap[K]) => void) | null,
    options?: AddEventListenerOptions,
  ): void;
  addEventListener(type: string, callback: EventListener | null, options?: AddEventListenerOptions): void;
  removeEventListener<K extends keyof BarcodePreviewViewEventMap>(
    type: K,
    callback: ((event: BarcodePreviewViewEventMap[K]) => void) | null,
  ): void;
  removeEventListener(type: string, callback: EventListener | null): void;
}

interface BarcodeScanOptions {
  /** Formats to detect, or `null` / omitted for all supported formats. Empty array throws `TypeError`. */
  formats?: readonly BarcodeFormat[] | null;
  /** Clockwise rotation degrees applied to the bitmap before scanning (`0`, `90`, `180`, `270`). Defaults to `0`. */
  rotationDegrees?: 0 | 90 | 180 | 270;
}

/** Static-image barcode scanner backed by bundled ML Kit. Cannot be constructed with `new`. */
declare class BarcodeScanner {
  private constructor();
  /**
   * Scan barcodes in a `Bitmap` off the main thread. Bounding boxes and corner points are in bitmap pixels.
   * Rejects with `TypeError` on invalid arguments or `InvalidStateError` if the bitmap is recycled or hardware-backed.
   */
  static scanBitmap(bitmap: Bitmap, options?: BarcodeScanOptions): Promise<readonly Barcode[]>;
}
