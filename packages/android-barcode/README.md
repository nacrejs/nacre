# @nacrejs/android-barcode

CameraX live camera preview and bundled ML Kit barcode scanning for Nacre on Android (`BarcodePreviewView` and `BarcodeScanner`).

Part of [Nacre](https://github.com/nacrejs/nacre).

## Install

```bash
npm install https://github.com/nacrejs/nacre/releases/download/v0.2.0/nacrejs-android-barcode-0.2.0.tgz
```

## Usage

Install `@nacrejs/android-barcode` alongside `@nacrejs/android` and `@nacrejs/types`, then reference the global declarations at the top of your entry file:

```js
/// <reference types="@nacrejs/types/android" />
/// <reference types="@nacrejs/android-barcode" />
```

See the [Barcode guide](../../docs/en/android/guides/barcode.md) for permissions, CameraX preview lifecycle, and static bitmap scanning.
