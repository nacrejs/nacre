# `@nacrejs/local-authentication`

A capability package for [Nacre](https://nacrejs.github.io/nacre/), a JavaScript runtime for iOS apps: Face ID and Touch ID authentication. It provides `LAContext`. The app has it only if the project installs this package.

[Documentation](https://nacrejs.github.io/nacre/ios/api/la-context) · [中文文档](https://nacrejs.github.io/nacre/ios/zh/api/la-context)

## Install

In a Nacre project, three steps.

**1. Install the package.**

```bash
npm install https://github.com/nacrejs/nacre/releases/download/v0.2.0/nacrejs-local-authentication-0.2.0.tgz
```

**2. Bring in its types at the top of the entry file.**

```js
/// <reference types="@nacrejs/types" />
/// <reference types="@nacrejs/local-authentication" />
```

**3. Write its usage description in `nacre.config.json`.**

```json
{
  "infoPlist": {
    "NSFaceIDUsageDescription": "Used to unlock your account"
  }
}
```

`NSFaceIDUsageDescription` is the sentence iOS shows the user when the app uses Face ID for the first time. Only you can write it, so the package doesn't ship one. If it's missing, `nacre generate` stops with an error that names the key. See [Writing usage descriptions](https://nacrejs.github.io/nacre/ios/guides/project-config#writing-usage-descriptions).

**Effect**: after you regenerate `ios/` and rebuild, the app includes this capability, and `typeof LAContext !== 'undefined'` is `true`.

Without the package, its classes don't exist: reading one throws `ReferenceError`, and type checking reports it first.

For how to use it, see [`LAContext`](https://nacrejs.github.io/nacre/ios/api/la-context). For all capability packages, see [Core and capability packages](https://nacrejs.github.io/nacre/ios/api/capabilities).

## License

MIT, see `LICENSE.md`.
