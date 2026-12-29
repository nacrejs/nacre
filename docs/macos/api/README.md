# Nacre macOS API 参考

Nacre macOS 暴露核心 Web 标准以及以下 AppKit / Foundation / QuartzCore / CoreGraphics 能力。使用引导见[指南](../guides/README.md)；完整类型签名见 `@nacrejs/types/macos`。

## 运行时全局对象

| 名称 | 说明 |
| --- | --- |
| `application` / `Application` | App 单例，提供 `info`、`bundleIdentifier`、`version`、`build`、`isActive`、`layoutDirection`、`activationPolicy`、`terminatesAfterLastWindowClosed`、`mainMenu`、`appearance`、`effectiveAppearance`、`windows`、`keyWindow`、`mainWindow`、`fileSystem`、`storage`、`activate()`、`hide()`、`unhide()`、`terminate()`、`openURL(url)` 与 `nativeModules`；详见 [`application`](application.md)。 |
| `application` 事件 | `applicationdidfinishlaunching`、`applicationshouldterminate`（可 `preventDefault()`）、`applicationshouldhandlereopen`（可 `preventDefault()`，事件类 `ApplicationReopenEvent`）、`openurl`（事件类 `OpenURLEvent`）、`effectiveappearancechange`、`beforeterminate`、`active`、`inactive`、`localechange`、`error`、`unhandledrejection`、`rejectionhandled`。 |
| `FileSystem` | `documents`、`caches`、`applicationSupport`、`temporary`、`assets` 目录常量及异步文件读写 API。 |
| `NSError` | 系统错误对象（不可直接 `new`），包含 `name`、`domain`、`code`。 |
| 工具与扩展 | [CLI 参考](cli.md) · [原生模块接口 (`nativeModules`)](native-modules.md) · [`WKWebView` 与 WebKit](wk-web-view.md) |

## 原生类清单

| 类别 | 类名 |
| --- | --- |
| 基础与事件 | `NSObject`、`NSResponder`（含 `menu`、`acceptsFirstResponder`）、`NSEvent`（含本地事件监听 `addLocalMonitorForEventsMatchingMask` / `removeMonitor`、`mouseLocation`） |
| 光标与追踪 | `NSCursor`、`NSTrackingArea`（`mouseenter`、`mouseexit`、`mousemove`、`cursorupdate` 事件） |
| 手势识别 | `NSGestureRecognizer`、`NSClickGestureRecognizer`、`NSPressGestureRecognizer`、`NSPanGestureRecognizer`、`NSMagnificationGestureRecognizer`、`NSRotationGestureRecognizer` |
| 屏幕与窗口 | `NSScreen`、`NSWindow`（含 `firstResponder`、`makeFirstResponder`、`acceptsMouseMovedEvents`、`toolbarStyle`、`collectionBehavior`、`beginSheet`/`endSheet` 及缩放到全屏等窗口事件）、`NSPanel`、`NSVisualEffectView` |
| 系统面板、状态栏与工作区 | `UTType`、`NSSavePanel`、`NSOpenPanel`、`NSStatusBar`、`NSStatusItem`、`NSStatusBarButton`、`NSWorkspace`（`willsleep`、`didwake`、`screensdidsleep`、`screensdidwake`、`sessiondidbecomeactive`、`sessiondidresignactive`、`accessibilitydisplayoptionsdidchange` 事件） |
| 视图与图层 | `NSView`（含 `registerForDraggedTypes` / `unregisterDraggedTypes` 及 `draggingentered`、`draggingupdated`、`draggingexited`、`preparefordragoperation`、`performdragoperation`、`concludedragoperation` 事件）、`NSClipView`、`CALayer`、`CAShapeLayer`、`CAGradientLayer`、`CATextLayer`、`NSBezierPath` |
| 动画与帧同步 | `CAMediaTimingFunction`、`CAAnimation`、`CAPropertyAnimation`、`CABasicAnimation`、`CASpringAnimation`、`CAKeyframeAnimation`、`CAAnimationGroup`、`CATransaction`、`NSAnimationContext`（及 `animator()`）、`CADisplayLink`、`NSRunLoop`、`requestAnimationFrame` / `cancelAnimationFrame` |
| 布局与滚动 | `NSLayoutGuide`、`NSLayoutAnchor`、`NSLayoutXAxisAnchor`、`NSLayoutYAxisAnchor`、`NSLayoutDimension`、`NSLayoutConstraint`、`NSStackView`、`NSScrollView`、`NSSplitView`（`willresizesubviews`、`didresizesubviews` 事件） |
| 表格与树形列表 | `NSTableColumn`、`NSTableRowView`、`NSTableView`（`selectionchange`、`selectionchanging`、`columnmove`、`columnresize` 事件）、`NSOutlineView`（`itemwillexpand`、`itemdidexpand`、`itemwillcollapse`、`itemdidcollapse` 事件） |
| 网页与会话存储 | `WKWebView`（`beforenavigate`、`start`、`commit`、`finish`、`fail`、`terminate`、`createwebview`、`titlechange` 事件）、`WKWebViewConfiguration`、`WKUserContentController`（`scriptmessage` 事件）、`WKUserScript`、`WKWebpagePreferences`、`WKWebsiteDataStore`、`WKHTTPCookieStore`（`change` 事件）、`NSHTTPCookie` |
| 控件与样式 | `NSControl`、`NSButton`（`action` 事件）、`NSTextField`（`action`、`change`、`end` 事件）、`NSImage`、`NSImageView`、`NSColor`、`NSColorSpace`、`NSFont`、`NSAppearance` |
| 富文本与编辑器 | `NSAttributedString`、`NSMutableAttributedString`、`NSParagraphStyle`、`NSMutableParagraphStyle`、`NSShadow`、`NSText`、`NSTextView`（`change`、`didbeginediting`、`didendediting`、`selectionchange` 事件） |
| 菜单、剪贴板与存储 | `NSMenu`、`NSMenuItem`（`action` 事件）、`NSPasteboard`、`NSUserDefaults`（`change` 事件） |
| 结构体 | `CGPoint`、`CGSize`、`CGRect`、`NSEdgeInsets`、`NSDirectionalEdgeInsets`、`NSRange`、`CGAffineTransform`、`CATransform3D`、`CAFrameRateRange` |
