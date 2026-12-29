# Scanning barcodes and QR codes

This guide covers using `@nacrejs/android-barcode` on Android for two tasks: placing a live camera preview on screen to scan 1D barcodes and QR codes, and decoding barcodes offline from an existing `Bitmap`.

Under the hood it uses AndroidX CameraX (`PreviewView` + `ImageAnalysis`) and the bundled ML Kit barcode scanning model (no dependency on Google Play Services; works offline). Installing the package adds `BarcodePreviewView`, `BarcodeScanner`, and `BarcodeDetectEvent` to the global object.

A few characteristics:

- **No built-in scan box or overlay widget**: `BarcodePreviewView` is a regular [`View`](../api/view.md). Place it inside a `FrameLayout` or `ConstraintLayout`, then compose your own frame, animations, torch button, and gallery button on top.
- **Static image decoding built in**: `BarcodeScanner.scanBitmap()` decodes an existing `Bitmap` on a background thread (for example, an image chosen from [the photo picker](photos.md)) without opening the camera.
- **Lifecycle-aware hardware cleanup**: Moving to background and returning to foreground are managed through the owning `Activity` lifecycle; detaching the view or destroying the activity automatically stops the camera.

## Setup

### 1. Install the package

Install `@nacrejs/android-barcode` in your project:

```sh
npm install -D https://github.com/nacrejs/nacre/releases/download/v0.2.0/nacrejs-android-barcode-0.2.0.tgz
```

Then reference its type declarations at the top of your entry file:

```js
/// <reference types="@nacrejs/types/android" />
/// <reference types="@nacrejs/android-barcode" />
```

### 2. Camera permission

The package manifest already declares `android.permission.CAMERA` (no CLI customization or manual `<uses-permission>` is required), though Android 6+ still requires requesting permission at runtime before starting the camera:

```js
if (application.checkSelfPermission('android.permission.CAMERA') !== 'granted') {
  const result = await activity.requestPermissions(['android.permission.CAMERA']);
  if (result['android.permission.CAMERA'] !== 'granted') return;
}
```

See [Requesting runtime permissions](permissions.md) for details. Calling `preview.start()` without `CAMERA` permission rejects with `NotAllowedError` and dispatches an `error` event.

## Recommended practices

- **Limit `formats` to what you need.** By default `formats` is `null` and scans all 13 supported formats; if you only scan QR codes, set `formats = ['qrCode']` for faster detection and fewer false positives.
- **Use `scanning = false` to pause recognition without flickering.** While waiting for a network request or confirmation dialog, setting `preview.scanning = false` stops frame decoding immediately while keeping the live preview visible instead of tearing down and reopening the camera; call `await preview.stop()` once you no longer need the camera.
- **Read `detect` coordinates directly in dp.** Live preview results map `boundingBox` and `cornerPoints` through CameraX into `BarcodePreviewView` dp coordinates, whereas `BarcodeScanner.scanBitmap()` returns raw bitmap px coordinates.

## Live camera scanning

The example below places a full-screen `BarcodePreviewView` inside a `FrameLayout` with a torch toggle on top, and pauses decoding via `scanning = false` as soon as a barcode is found:

```js
application.addEventListener('activitycreate', (e) => {
  const activity = e.activity;
  const root = new FrameLayout(activity);
  root.layoutParams = new LayoutParams(LayoutParams.MATCH_PARENT, LayoutParams.MATCH_PARENT);

  const preview = new BarcodePreviewView();
  preview.scaleType = 'fillCenter';
  preview.formats = ['qrCode', 'ean13'];
  root.addView(preview, new FrameLayoutParams(LayoutParams.MATCH_PARENT, LayoutParams.MATCH_PARENT));

  const torchButton = new TextView(activity);
  torchButton.text = 'Torch';
  const torchLp = new FrameLayoutParams(
    LayoutParams.WRAP_CONTENT,
    LayoutParams.WRAP_CONTENT,
    Gravity.TOP | Gravity.END,
  );
  torchLp.setMargins(0, 48, 24, 0);
  torchButton.addEventListener('click', () => {
    if (preview.hasTorch) preview.torch = !preview.torch;
  });
  root.addView(torchButton, torchLp);

  preview.addEventListener('detect', (evt) => {
    const code = evt.barcodes[0];
    preview.scanning = false;
    console.log(code.format, code.rawValue, code.boundingBox);
  });

  preview.addEventListener('error', (evt) => {
    console.warn('camera error:', evt.message);
  });

  activity.setContentView(root);

  (async () => {
    const perm = await activity.requestPermissions(['android.permission.CAMERA']);
    if (perm['android.permission.CAMERA'] !== 'granted') return;
    await preview.start();
  })();
});
```

Member overview:

- **Configurable states** (can be set before attaching): `scaleType` (default `'fillCenter'`), `lensFacing` (`'back' | 'front'`, default `'back'`), `formats` (`BarcodeFormat[] | null`; an empty array throws `TypeError`), `scanning` (`boolean`, default `true`), `torch` (`boolean`, default `false`), and `zoomRatio` (positive number, default `1`).
- **Read-only live properties**: `running`, `hasTorch`, `minZoomRatio`, `maxZoomRatio`. When stopped, `hasTorch` is `false` and the zoom limits fall back to `1`.
- **Methods**: `start()` (binds CameraX asynchronously; idempotent when already running), `stop()` (unbinds and releases camera hardware; idempotent when stopped), and `focusAt(x, y)` (triggers autofocus and metering at view dp coordinates).
- **Events**: `'start'`, `'stop'`, `'detect'` (`BarcodeDetectEvent`), and `'error'` (`ErrorEvent`).

## Scanning static images (`Bitmap`)

When scanning an image picked from the user's gallery without opening the camera, call `BarcodeScanner.scanBitmap()` off the main thread:

```js
const uris = await activity.pickVisualMedia({ mediaType: 'imageOnly' });
if (uris.length > 0) {
  const blob = await application.contentResolver.read(uris[0]);
  const bitmap = await AImageDecoder.decodeBitmap(blob, { allocator: 'software' });
  const codes = await BarcodeScanner.scanBitmap(bitmap, { formats: ['qrCode'] });
  for (const code of codes) {
    console.log(code.format, code.rawValue, code.rawBytes);
  }
}
```

Passing a recycled `Bitmap` or a `HARDWARE`-config `Bitmap` rejects with `InvalidStateError`; decode images with `{ allocator: 'software' }` when intending to scan them. You may also pass `rotationDegrees` (`0`, `90`, `180`, or `270`) to match the image orientation.

## Explicit non-goals

- **No built-in scan box, laser line, or gallery button widgets**: compose regular `View` overlays directly in the parent container.
- **No video recording, still capture, or per-frame pixel streams to JS**: camera frames stay in native memory and go straight to ML Kit.
- **No multiple simultaneous camera previews**: do not call `start()` on multiple `BarcodePreviewView` instances concurrently in the same process.
