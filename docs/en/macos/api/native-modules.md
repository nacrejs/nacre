# `nativeModules` (Native Module Interface)

`application.nativeModules` gives JavaScript access to custom Swift or Objective-C `NacreModule` implementations embedded in the app.

## `NativeModules` Collection

| Member | Type | Description |
| --- | --- | --- |
| `names` | `readonly string[]` | Registered module names |
| `has(name)` | `boolean` | Whether a module is embedded in the current app |
| `get(name)` | `NativeModule` | Return the module object or throw `TypeError` when missing |

## `NativeModule` Instance (extends `EventTarget`)

| Member | Description |
| --- | --- |
| `name` / `methods.sync` / `methods.async` | Module name plus declared sync and async method names |
| `call(method, ...args)` | Synchronous native call; native `NSError` becomes a thrown JS error |
| `callAsync(method, ...args)` | Asynchronous native call returning a `Promise` |
| `addEventListener(type, listener)` | Listen for custom events emitted natively (`event.detail` holds the payload) |
