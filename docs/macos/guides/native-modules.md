# 写自己的 macOS 原生模块

与 iOS 一样，你可以用 Swift 或 ObjC 编写第三方原生 SDK 封装或高性能后台逻辑，编译成 `GreeterModule.xcframework` 并作为 npm 包接入任何 Nacre macOS 项目。原生模块只需要使用公开头文件 `import Nacre`（或 `#import <Nacre/Nacre.h>`）。

## 包结构

```
greeter/
├─ package.json
├─ nacre-macos.json                清单：声明 capability 与 xcframework
├─ Sources/GreeterModule.swift
├─ project.yml                     macOS Framework XcodeGen 描述
└─ build.sh                        编译为 GreeterModule.xcframework
```

其中 `nacre-macos.json` 的内容为：

```json
{
  "capability": "greeter",
  "requires": { "runtimeVersion": "0.1.0" },
  "xcframework": "GreeterModule.xcframework"
}
```

## Swift 模块代码

实现 `NacreModuleProvider` 协议（并在 `project.yml` 中把 `INFOPLIST_KEY_NSPrincipalClass` 指向 `@objc(类名)`）：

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

支持同步方法 `addMethod`、后台线程可调用 `resolve`/`reject` 的异步方法 `addAsyncMethod`，以及 `addEvent` + `emit(_:detail:)`。

## 在 JS 中调用

把模块写进宿主项目的 `dependencies` 后重新 `nacre generate` / `nacre run`，CLI 会自动把 `.xcframework` 嵌进 `.app` 并代码签名：

```js
if (application.nativeModules.has('greeter')) {
  const greeter = application.nativeModules.get('greeter');
  console.log(greeter.call('greet', 'Ada'));
}
```

完整可运行代码（含 Swift 编译脚本与异步素数计算示例）见 `examples/native-module/macos`。
