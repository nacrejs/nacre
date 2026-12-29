# `@nacrejs/app-tracking-transparency`

A capability package for [Nacre](https://nacrejs.github.io/nacre/), a JavaScript runtime for iOS apps: tracking authorization and the advertising identifier. It provides `ATTrackingManager` and `ASIdentifierManager`. The app has it only if the project installs this package.

[Documentation](https://nacrejs.github.io/nacre/ios/api/app-tracking-transparency) · [中文文档](https://nacrejs.github.io/nacre/ios/zh/api/app-tracking-transparency)

## Install

In a Nacre project, three steps.

**1. Install the package.**

```bash
npm install https://github.com/nacrejs/nacre/releases/download/v0.2.0/nacrejs-app-tracking-transparency-0.2.0.tgz
```

**2. Bring in its types at the top of the entry file.**

```js
/// <reference types="@nacrejs/types" />
/// <reference types="@nacrejs/app-tracking-transparency" />
```

**3. Write its usage description in `nacre.config.json`.**

```json
{
  "infoPlist": {
    "NSUserTrackingUsageDescription": "Used to show you more relevant ads"
  }
}
```

`NSUserTrackingUsageDescription` is the sentence iOS shows the user when the app asks for permission to track. Only you can write it, so the package doesn't ship one. If it's missing, `nacre generate` stops with an error that names the key. See [Writing usage descriptions](https://nacrejs.github.io/nacre/ios/guides/project-config#writing-usage-descriptions).

**Effect**: after you regenerate `ios/` and rebuild, the app includes this capability, and `typeof ATTrackingManager !== 'undefined'` is `true`.

Without the package, its classes don't exist: reading one throws `ReferenceError`, and type checking reports it first.

For how to use it, see [Tracking authorization and advertising identifier](https://nacrejs.github.io/nacre/ios/api/app-tracking-transparency). For all capability packages, see [Core and capability packages](https://nacrejs.github.io/nacre/ios/api/capabilities).

## License

MIT, see `LICENSE.md`.
