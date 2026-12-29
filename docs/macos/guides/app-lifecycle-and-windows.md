# 生命周期、窗口与状态栏

Nacre macOS 随 App 进程启动立即执行 `main.js`，窗口和状态栏项完全由 JavaScript 在运行期按需创建与销毁。

## 启动时机与退出策略

- **不要在顶层假设窗口已存在**：在 `application.addEventListener('applicationdidfinishlaunching', ...)` 回调中创建 `NSWindow`。
- **关闭最后一扇窗是否退出**：`application.terminatesAfterLastWindowClosed` 默认为 `false`（常见桌面常驻形态）；如果希望关掉最后一个窗口即退出 App，设为 `true`。
- **拦截退出与 Dock 重开**：
  - `applicationshouldterminate`：调用 `event.preventDefault()` 可阻止退出。
  - `applicationshouldhandlereopen`（`ApplicationReopenEvent`）：点击 Dock 图标时触发，`event.hasVisibleWindows` 表示当前是否有可见窗口。
  - `openurl`（`OpenURLEvent`）：通过自定义协议或文件打开 App 时触发，携带 `event.url` 与 `event.urls`。

## 窗口与面板

`NSWindow` 和浮层面板 `NSPanel` 支持标题栏样式、毛玻璃材质（`NSVisualEffectView`）、Sheet 模态框以及同步关窗拦截：

```js
const win = new NSWindow(
  new CGRect(0, 0, 560, 380),
  { styleMask: ['titled', 'closable', 'miniaturizable', 'resizable'], backing: 'buffered', defer: false }
);
win.title = 'Editor';
win.titlebarAppearsTransparent = true;

let hasUnsavedWork = true;
win.addEventListener('windowshouldclose', (e) => {
  if (hasUnsavedWork) e.preventDefault();
});

win.center();
win.makeKeyAndOrderFront(null);
```

需要从窗口顶部滑出模态 Sheet 时，构造另一个 `NSWindow`（或 `NSPanel`）并调用 `await win.beginSheet(sheetWindow)`，关闭时调用 `win.endSheet(sheetWindow, { returnCode: 'OK' })`。

## 状态栏菜单（`NSStatusBar`）

通过 `NSStatusBar.systemStatusBar().statusItemWithLength(-1)` 可以在系统顶部菜单栏常驻图标和下拉菜单：

```js
const item = NSStatusBar.systemStatusBar().statusItemWithLength(-1);
if (item.button) {
  item.button.image = NSImage.imageWithSystemSymbolName('bolt.fill', { accessibilityDescription: 'Status' });
}
const menu = new NSMenu('Status');
const quit = new NSMenuItem('Quit', 'q');
quit.addEventListener('action', () => application.terminate());
menu.addItem(quit);
item.menu = menu;
```

## 工作区与电源事件（`NSWorkspace`）

`NSWorkspace.sharedWorkspace()` 提供 `openURL` 等系统能力，并可监听 `willsleep`、`didwake`、`screensdidsleep`、`screensdidwake`、`sessiondidbecomeactive`、`sessiondidresignactive`、`accessibilitydisplayoptionsdidchange` 等系统广播。
