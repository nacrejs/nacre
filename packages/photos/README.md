# `@nacrejs/photos`

A capability package for [Nacre](https://nacrejs.github.io/nacre/), a JavaScript runtime for iOS apps: picking images from the photo library and saving images to it. It provides `PHPickerViewController`, `PHPhotoLibrary` and the classes around them. The app has it only if the project installs this package.

[Documentation](https://nacrejs.github.io/nacre/ios/api/photos) · [中文文档](https://nacrejs.github.io/nacre/ios/zh/api/photos)

Picking images needs no permission, but the usage description is required as soon as the package is installed.

## Install

In a Nacre project, three steps.

**1. Install the package.**

```bash
npm install https://github.com/nacrejs/nacre/releases/download/v0.2.0/nacrejs-photos-0.2.0.tgz
```

**2. Bring in its types at the top of the entry file.**

```js
/// <reference types="@nacrejs/types" />
/// <reference types="@nacrejs/photos" />
```

**3. Write its usage description in `nacre.config.json`.**

```json
{
  "infoPlist": {
    "NSPhotoLibraryAddUsageDescription": "Used to save images to your photo library"
  }
}
```

`NSPhotoLibraryAddUsageDescription` is the sentence iOS shows the user when the app first asks to add images to the photo library. Only you can write it, so the package doesn't ship one. If it's missing, `nacre generate` stops with an error that names the key. See [Writing usage descriptions](https://nacrejs.github.io/nacre/ios/guides/project-config#writing-usage-descriptions).

**Effect**: after you regenerate `ios/` and rebuild, the app includes this capability, and `typeof PHPickerViewController !== 'undefined'` is `true`.

Without the package, its classes don't exist: reading one throws `ReferenceError`, and type checking reports it first.

For how to use it, see [Photo library](https://nacrejs.github.io/nacre/ios/api/photos). For all capability packages, see [Core and capability packages](https://nacrejs.github.io/nacre/ios/api/capabilities).

## License

MIT, see `LICENSE.md`.
