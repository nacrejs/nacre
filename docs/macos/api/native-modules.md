# `nativeModules`（原生模块接口）

通过 `application.nativeModules` 在 JavaScript 中访问宿主集成的第三方或自定义 Swift/ObjC `NacreModule`。

## `NativeModules` 集合

| 成员 | 类型 | 说明 |
| --- | --- | --- |
| `names` | `readonly string[]` | 已注册全部模块名列表 |
| `has(name)` | `boolean` | 检查指定模块是否已打入当前 App |
| `get(name)` | `NativeModule` | 返回模块对象；不存在时抛出 `TypeError` |

## `NativeModule` 实例（继承自 `EventTarget`）

| 成员 | 说明 |
| --- | --- |
| `name` / `methods.sync` / `methods.async` | 模块名及原生层声明的同步、异步方法名数组 |
| `call(method, ...args)` | 同步调用原生方法并立即返回结果；原生错误转成 JS 异常抛出 |
| `callAsync(method, ...args)` | 异步调用原生方法并返回 `Promise` |
| `addEventListener(type, listener)` | 监听原生层调用 `emit(name, detail)` 派发的自定义事件（通过 `event.detail` 读取载荷） |
