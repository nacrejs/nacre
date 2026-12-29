# `@nacrejs/android`

> Node.js for servers, browsers for the web, Nacre for apps.

This package is what goes into a Nacre project's `android/` folder: the app shell template, a manifest, and the compiled Nacre runtime. It has no commands. The `nacre` command from [`@nacrejs/cli`](https://github.com/nacrejs/nacre/tree/main/packages/cli) reads it from `node_modules/@nacrejs/android` when `nacre.config.json` says `"platform": "android"`, and generates `android/`.

## Install

```bash
npm install -D \
  https://github.com/nacrejs/nacre/releases/download/v0.2.0/nacrejs-android-0.2.0.tgz \
  https://github.com/nacrejs/nacre/releases/download/v0.2.0/nacrejs-cli-0.2.0.tgz \
  https://github.com/nacrejs/nacre/releases/download/v0.2.0/nacrejs-types-0.2.0.tgz \
  esbuild typescript
```

`maven/` is a local Maven repository. It holds the runtime (`nacre:runtime`, an AAR) and, unchanged under their own coordinates, the libraries the runtime and the app shell depend on. The generated project takes these libraries from here first; versions that are not here come from Google's Maven repository and Maven Central.

To build an app with it, follow [Building an Android app](https://nacrejs.github.io/nacre/android/guides/your-own-app).

## License

[MIT](LICENSE.md). The third-party code in `maven/` is listed, with its licenses, in [THIRD-PARTY-NOTICES.md](THIRD-PARTY-NOTICES.md).
