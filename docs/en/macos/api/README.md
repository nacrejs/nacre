# Nacre macOS API Reference

Nacre macOS exposes shared Web standards alongside the AppKit, Foundation, QuartzCore, and CoreGraphics classes below. See the [guides](../guides/README.md) for setup details and `@nacrejs/types/macos` for exact signatures.

## Runtime Globals

| Name | Description |
| --- | --- |
| `application` / `Application` | App singleton exposing `info`, `bundleIdentifier`, `version`, `build`, `isActive`, `layoutDirection`, `activationPolicy`, `terminatesAfterLastWindowClosed`, `mainMenu`, `appearance`, `effectiveAppearance`, `windows`, `keyWindow`, `mainWindow`, `fileSystem`, `storage`, `activate()`, `hide()`, `unhide()`, `terminate()`, `openURL(url)`, and `nativeModules`; see [`application`](application.md). |
| `application` events | `applicationdidfinishlaunching`, `applicationshouldterminate` (cancelable via `preventDefault()`), `applicationshouldhandlereopen` (cancelable via `preventDefault()`, `ApplicationReopenEvent`), `openurl` (`OpenURLEvent`), `effectiveappearancechange`, `beforeterminate`, `active`, `inactive`, `localechange`, `error`, `unhandledrejection`, `rejectionhandled`. |
| `FileSystem` | `documents`, `caches`, `applicationSupport`, `temporary`, and `assets` directory constants plus async file operations. |
| `NSError` | System error object (not constructible with `new`) carrying `name`, `domain`, and `code`. |
| Tools & Extensions | [CLI reference](cli.md) · [Native modules (`nativeModules`)](native-modules.md) · [`WKWebView` & WebKit](wk-web-view.md) |

## Native Classes

| Category | Classes |
| --- | --- |
| Base & Events | `NSObject`, `NSResponder` (`menu`, `acceptsFirstResponder`), `NSEvent` (`addLocalMonitorForEventsMatchingMask` / `removeMonitor`, `mouseLocation`) |
| Cursors & Tracking | `NSCursor`, `NSTrackingArea` (`mouseenter`, `mouseexit`, `mousemove`, `cursorupdate` events) |
| Gestures | `NSGestureRecognizer`, `NSClickGestureRecognizer`, `NSPressGestureRecognizer`, `NSPanGestureRecognizer`, `NSMagnificationGestureRecognizer`, `NSRotationGestureRecognizer` |
| Screen & Window | `NSScreen`, `NSWindow` (`firstResponder`, `makeFirstResponder`, `acceptsMouseMovedEvents`, `toolbarStyle`, `collectionBehavior`, `beginSheet`/`endSheet`, and window resize/move/focus/fullscreen/miniaturize/close events), `NSPanel`, `NSVisualEffectView` |
| Panels, Status Bar & Workspace | `UTType`, `NSSavePanel`, `NSOpenPanel`, `NSStatusBar`, `NSStatusItem`, `NSStatusBarButton`, `NSWorkspace` (`willsleep`, `didwake`, `screensdidsleep`, `screensdidwake`, `sessiondidbecomeactive`, `sessiondidresignactive`, `accessibilitydisplayoptionsdidchange` events) |
| Views & Layers | `NSView` (`registerForDraggedTypes` / `unregisterDraggedTypes` and `draggingentered`, `draggingupdated`, `draggingexited`, `preparefordragoperation`, `performdragoperation`, `concludedragoperation` events), `NSClipView`, `CALayer`, `CAShapeLayer`, `CAGradientLayer`, `CATextLayer`, `NSBezierPath` |
| Animation & Display Link | `CAMediaTimingFunction`, `CAAnimation`, `CAPropertyAnimation`, `CABasicAnimation`, `CASpringAnimation`, `CAKeyframeAnimation`, `CAAnimationGroup`, `CATransaction`, `NSAnimationContext` (and `animator()`), `CADisplayLink`, `NSRunLoop`, `requestAnimationFrame` / `cancelAnimationFrame` |
| Layout & Scroll | `NSLayoutGuide`, `NSLayoutAnchor`, `NSLayoutXAxisAnchor`, `NSLayoutYAxisAnchor`, `NSLayoutDimension`, `NSLayoutConstraint`, `NSStackView`, `NSScrollView`, `NSSplitView` (`willresizesubviews`, `didresizesubviews` events) |
| Tables & Outlines | `NSTableColumn`, `NSTableRowView`, `NSTableView` (`selectionchange`, `selectionchanging`, `columnmove`, `columnresize` events), `NSOutlineView` (`itemwillexpand`, `itemdidexpand`, `itemwillcollapse`, `itemdidcollapse` events) |
| Web & Session Storage | `WKWebView` (`beforenavigate`, `start`, `commit`, `finish`, `fail`, `terminate`, `createwebview`, `titlechange` events), `WKWebViewConfiguration`, `WKUserContentController` (`scriptmessage` event), `WKUserScript`, `WKWebpagePreferences`, `WKWebsiteDataStore`, `WKHTTPCookieStore` (`change` event), `NSHTTPCookie` |
| Controls & Style | `NSControl`, `NSButton` (`action` event), `NSTextField` (`action`, `change`, `end` events), `NSImage`, `NSImageView`, `NSColor`, `NSColorSpace`, `NSFont`, `NSAppearance` |
| Rich Text & Editor | `NSAttributedString`, `NSMutableAttributedString`, `NSParagraphStyle`, `NSMutableParagraphStyle`, `NSShadow`, `NSText`, `NSTextView` (`change`, `didbeginediting`, `didendediting`, `selectionchange` events) |
| Menus, Pasteboard & Storage | `NSMenu`, `NSMenuItem` (`action` event), `NSPasteboard`, `NSUserDefaults` (`change` event) |
| Structs | `CGPoint`, `CGSize`, `CGRect`, `NSEdgeInsets`, `NSDirectionalEdgeInsets`, `NSRange`, `CGAffineTransform`, `CATransform3D`, `CAFrameRateRange` |
