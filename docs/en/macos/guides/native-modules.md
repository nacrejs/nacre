# Writing a macOS Native Module

Just like on iOS, you can wrap third-party macOS frameworks or background native logic in Swift or Objective-C, build an `.xcframework`, and distribute it as an npm package. Native modules only depend on the public `Nacre` header (`import Nacre` or `#import <Nacre/Nacre.h>`).

## Package Layout

```
greeter/
├─ package.json
├─ nacre-macos.json                Manifest declaring capability & xcframework
├─ Sources/GreeterModule.swift
├─ project.yml                     XcodeGen spec for the macOS framework
└─ build.sh                        Archives into GreeterModule.xcframework
```

`nacre-macos.json`:

```json
{
  "capability": "greeter",
  "requires": { "runtimeVersion": "0.2.0" },
  "xcframework": "GreeterModule.xcframework"
}
```

## Implementing `NacreModuleProvider` in Swift

Conform to `NacreModuleProvider` and set `INFOPLIST_KEY_NSPrincipalClass` in `project.yml` to the `@objc(...)` class name:

```swift
import Foundation
import Nacre

@objc(GreeterModuleProvider)
final class GreeterModuleProvider: NSObject, NacreModuleProvider {
  static func nacreModules() -> [NacreModule] {
    let module = NacreModule(name: "greeter")
    module.addMethod("greet") { args in
      guard let name = args.first as? String, !name.isEmpty else {
        return NacreModule.error(name: "TypeError", message: "greet needs a non-empty name")
      }
      return "Hello, \(name)!"
    }
    return [module]
  }
}
```

Modules support synchronous calls (`addMethod`), Promise-based background calls (`addAsyncMethod`), and custom events (`addEvent` + `emit(_:detail:)`).

## Calling from JavaScript

Once listed in the app's `dependencies`, `nacre generate` and `nacre run` automatically embed and sign the module framework:

```js
if (application.nativeModules.has('greeter')) {
  const greeter = application.nativeModules.get('greeter');
  console.log(greeter.call('greet', 'Ada'));
}
```

See `examples/native-module/macos` for the full runnable project and Swift build script.
