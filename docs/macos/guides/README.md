# Nacre macOS 指南

Nacre macOS 运行时在宿主 App 启动后运行 V8，并通过 AppKit 原生类将窗口、视图、布局、控件与菜单能力直接暴露给 JavaScript。详细成员签名与事件列表见 [API 参考](../api/README.md)。

## 启动时机与窗口创建

1. Swift 宿主入口绑定 `NSApplication.shared.delegate` 并调用 `NSApplication.shared.run()`。
2. `applicationWillFinishLaunching(_:)` 同步调用 `runtime.start(withScriptsDirectory:)` 初始化 V8 并执行 `main.js`。
3. 界面构建代码监听 `application` 的 `applicationdidfinishlaunching` 事件，在回调中创建 `NSWindow` 并调用 `makeKeyAndOrderFront(null)`：

```js
application.addEventListener('applicationdidfinishlaunching', () => {
  const win = new NSWindow(
    new CGRect(0, 0, 560, 360),
    { styleMask: ['titled', 'closable', 'miniaturizable', 'resizable'], backing: 'buffered', defer: false }
  );
  win.title = 'Nacre macOS';
  win.center();
  win.makeKeyAndOrderFront(null);
});
```

## 退出与关闭控制

- `application.terminatesAfterLastWindowClosed` 默认为 `false`；如需关闭最后一个窗口后自动退出，将其设为 `true`。
- 监听 `application` 的 `applicationshouldterminate` 或 `NSWindow` 的 `windowshouldclose` 时，调用 `event.preventDefault()` 可同步阻止退出或关窗。

## CLI 创建与运行

```bash
npx @nacrejs/cli create my-app --platform macos
cd my-app
npm start
```

## 本地验证

```bash
cd acceptance-macos && npm run check
bash macos/scripts/check-api.sh
bash macos/scripts/build-xcframework.sh
bash macos/scripts/run-app.sh
bash macos/scripts/run-app.sh --release
bash scripts/smoke-macos.sh --run
```
