# Nacre macOS 指南

Nacre macOS 运行时在宿主 App 启动后运行 V8，并通过 AppKit 原生类将窗口、视图、布局、控件与菜单能力直接暴露给 JavaScript。详细成员签名与事件列表见 [API 参考](../api/README.md)。

## 专题指南

- [建一个自己的 App](your-own-app.md) · 从创建项目到首次编译运行
- [配置 App：图标、语言与权限](project-config.md) · `nacre.config.json`、图标、多语言与 entitlements
- [生命周期、窗口与状态栏](app-lifecycle-and-windows.md) · 启动时机、`NSWindow` / `NSPanel`、`NSStatusBar`、退出控制
- [视图、布局与列表](views-layout-and-lists.md) · `NSView`、Auto Layout、`NSSplitView`、`NSTableView`、`NSOutlineView`
- [控件、输入、面板与拖放](input-dragging-and-menus.md) · 按钮与编辑器、`NSMenu`、文件面板、`NSPasteboard`、拖放接收
- [显示网页与双向通信](web-pages.md) · 纯原生 `WKWebView`、脚本注入、Cookie 与导航拦截
- [动画、图层与帧同步](animation-and-graphics.md) · `NSAnimationContext`、`CALayer`、`CAAnimation`、`CADisplayLink`
- [写自己的 macOS 原生模块](native-modules.md) · Swift `NacreModule` 编译与集成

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

因为包发布在 GitHub Releases 而非 npm，建项目时先传 `--no-install`，再从 Release 安装三个 `.tgz` 包：

```bash
npx -y --package=https://github.com/nacrejs/nacre/releases/download/v0.2.0/nacrejs-cli-0.2.0.tgz nacre create my-app --platform macos --no-install
cd my-app
npm install -D \
  https://github.com/nacrejs/nacre/releases/download/v0.2.0/nacrejs-cli-0.2.0.tgz \
  https://github.com/nacrejs/nacre/releases/download/v0.2.0/nacrejs-macos-0.2.0.tgz \
  https://github.com/nacrejs/nacre/releases/download/v0.2.0/nacrejs-types-0.2.0.tgz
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
