---
type: reference
native: android.webkit.WebSettings
---

# `WebSettings`

**`WebSettings`** manages scripting, storage, zoom, font sizing, User-Agent, caching, and mixed-content policy for a single [`WebView`](web-view.md). Read it from `webView.settings`; it cannot be constructed directly.

## Constructor

Cannot be constructed with `new` (`TypeError`). Access via `webView.settings`.

## Static methods

| Method | Description |
| --- | --- |
| `getDefaultUserAgent()` | Returns the system WebView's default User-Agent string |

## Instance properties

Boolean flags:

| Property | Description |
| --- | --- |
| `javaScriptEnabled` | Enables JavaScript execution |
| `domStorageEnabled` | Enables DOM Storage (`localStorage` / `sessionStorage`) |
| `databaseEnabled` | Legacy database flag; modern Chromium WebView has removed WebSQL |
| `allowFileAccess` | Enables loading `file://` URLs |
| `allowContentAccess` | Enables loading `content://` URIs |
| `allowFileAccessFromFileURLs` | Allows `file://` pages to access other local files |
| `allowUniversalAccessFromFileURLs` | Allows `file://` pages cross-origin access to any origin |
| `javaScriptCanOpenWindowsAutomatically` | Allows `window.open()` without a user gesture |
| `supportMultipleWindows` | Enables multi-window support for [`createwindow`](web-view.md#events) |
| `supportZoom` | Enables zooming support |
| `loadsImagesAutomatically` | Automatically loads images |
| `blockNetworkImage` | Blocks loading images over the network |
| `blockNetworkLoads` | Blocks all network resource loads |
| `mediaPlaybackRequiresUserGesture` | Requires user gesture for media playback |
| `useWideViewPort` | Enables HTML viewport meta tag support |
| `loadWithOverviewMode` | Zooms out wide pages to fit the viewport width |
| `builtInZoomControls` | Enables built-in pinch-to-zoom controls |
| `displayZoomControls` | Shows on-screen zoom +/- controls |
| `safeBrowsingEnabled` | Enables Safe Browsing checks |
| `offscreenPreRaster` | Enables pre-rasterization for offscreen WebViews |
| `algorithmicDarkeningAllowed` | Allows system algorithmic darkening in dark mode. Android 13 and later |

Numbers, strings, and enums:

| Property | Description |
| --- | --- |
| `defaultFontSize` | Default font size (integer) |
| `defaultFixedFontSize` | Default fixed-width font size (integer) |
| `minimumFontSize` | Minimum font size (integer) |
| `minimumLogicalFontSize` | Minimum logical font size (integer) |
| `textZoom` | Text zoom percentage (default `100`) |
| `userAgentString` | Custom User-Agent string |
| `defaultTextEncodingName` | Default character encoding name (e.g. `'utf-8'`) |
| `cacheMode` | Cache mode: `'default'`, `'cacheElseNetwork'`, `'noCache'`, `'cacheOnly'`; invalid values warn and are ignored |
| `mixedContentMode` | Mixed-content mode: `'alwaysAllow'`, `'neverAllow'`, `'compatibilityMode'`; invalid values warn and are ignored |

## Examples

```js
const s = web.settings;
s.javaScriptEnabled = true;
s.domStorageEnabled = true;
s.cacheMode = 'default';
s.mixedContentMode = 'compatibilityMode';
s.userAgentString = WebSettings.getDefaultUserAgent() + ' MyApp/1.0';
```

## Corresponding Android API

`android.webkit.WebSettings`.

## See also

- [`WebView`](web-view.md)
