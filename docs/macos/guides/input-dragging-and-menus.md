# 控件、输入、面板与拖放

这一篇介绍 macOS 桌面交互常用的控件与事件能力：按钮、文本输入、菜单、文件选择面板、剪贴板以及 `NSView` 原生拖放接收。

## 按钮与文本编辑

- **`NSButton`**：通过 `title`、`bezelStyle` 与 `action` 事件响应点击。
- **`NSTextField`**：单行输入与静态标签（关闭 `isEditable`、`isBordered`、`drawsBackground` 即可当文本标签）；支持 `change`、`action`、`end` 事件。
- **`NSTextView`**：多行可编辑富文本视图，搭配 `NSScrollView` 使用，支持 `allowsUndo`、`textStorage`（`NSMutableAttributedString`）与 `insertText`。

## 菜单与剪贴板

- **上下文菜单与主菜单**：创建 `NSMenu` 并添加 `NSMenuItem`（监听 `action` 事件），挂到 `application.mainMenu` 或具体视图的 `view.menu`。
- **剪贴板（`NSPasteboard`）**：通过 `NSPasteboard.generalPasteboard` 读写纯文本、二进制 `Blob` 与 `URL` / `NSImage` 对象，或用 `pasteboardWithUniqueName()` 创建临时私有剪贴板。

## 打开与保存面板

`NSOpenPanel` 与 `NSSavePanel` 支持过滤 `UTType` 文件类型并以非阻塞 Sheet 弹出：

```js
const panel = NSOpenPanel.openPanel();
panel.canChooseFiles = true;
panel.allowedContentTypes = [UTType.typeWithFilenameExtension('png')].filter(Boolean);
const response = await panel.beginSheetModalForWindow(win);
if (response === 'OK') {
  console.log(panel.URLs.map((u) => u.pathname));
}
```

## `NSView` 拖放接收

任意 `NSView`（及其子类）调用 `registerForDraggedTypes` 注册接收的 `NSPasteboardType`（如 `'public.file-url'`、`'public.utf8-plain-text'`），即可监听原生的 `NSDraggingDestination` 生命周期事件：

```js
dropZone.registerForDraggedTypes(['public.utf8-plain-text', 'public.file-url']);

dropZone.addEventListener('draggingentered', (e) => {
  e.dropOperation = 'copy';
});

dropZone.addEventListener('performdragoperation', (e) => {
  const pb = e.draggingPasteboard;
  const text = pb?.stringForType('public.utf8-plain-text');
  if (!text) e.preventDefault();
});
```

其中 `draggingentered` / `draggingupdated` 同步读取 `event.dropOperation`，`preparefordragoperation` / `performdragoperation` 可通过 `event.preventDefault()` 拒绝接收拖放。
