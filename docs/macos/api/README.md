# Nacre macOS API 参考

Nacre macOS 暴露核心 Web 标准以及以下 AppKit / Foundation / QuartzCore / CoreGraphics 能力。使用引导见[指南](../guides/README.md)；完整类型签名见 `@nacrejs/types/macos`。

## 运行时全局对象

| 名称 | 说明 |
| --- | --- |
| `application` / `Application` | App 单例，提供 `info`、`bundleIdentifier`、`version`、`build`、`isActive`、`layoutDirection`、`activationPolicy`、`terminatesAfterLastWindowClosed`、`mainMenu`、`windows`、`keyWindow`、`mainWindow`、`fileSystem`、`storage`、`activate()`、`hide()`、`unhide()`、`terminate()`、`openURL(url)` 与 `nativeModules`。 |
| `application` 事件 | `applicationdidfinishlaunching`、`applicationshouldterminate`（可 `preventDefault()`）、`beforeterminate`、`active`、`inactive`、`localechange`、`error`、`unhandledrejection`、`rejectionhandled`。 |
| `FileSystem` | `documents`、`caches`、`applicationSupport`、`temporary`、`assets` 目录常量及异步文件读写 API。 |
| `NSError` | 系统错误对象（不可直接 `new`），包含 `name`、`domain`、`code`。 |

## 原生类清单

| 类别 | 类名 |
| --- | --- |
| 基础与事件 | `NSObject`、`NSResponder`、`NSEvent` |
| 屏幕与窗口 | `NSScreen`、`NSWindow`（支持 `windowdidresize`、`windowdidmove`、`windowdidbecomekey`、`windowdidresignkey`、`windowwillclose`、可取消的 `windowshouldclose`） |
| 视图与图层 | `NSView`、`NSClipView`、`CALayer` |
| 布局与滚动 | `NSLayoutGuide`、`NSLayoutAnchor`、`NSLayoutXAxisAnchor`、`NSLayoutYAxisAnchor`、`NSLayoutDimension`、`NSLayoutConstraint`、`NSStackView`、`NSScrollView` |
| 控件与样式 | `NSControl`、`NSButton`（`action` 事件）、`NSTextField`（`action`、`change`、`end` 事件）、`NSColor`、`NSFont` |
| 菜单与存储 | `NSMenu`、`NSMenuItem`（`action` 事件）、`NSUserDefaults`（`change` 事件） |
| 结构体 | `CGPoint`、`CGSize`、`CGRect`、`NSEdgeInsets`、`NSDirectionalEdgeInsets`、`NSRange`、`CGAffineTransform`、`CATransform3D` |
