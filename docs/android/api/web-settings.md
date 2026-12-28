---
type: reference
native: android.webkit.WebSettings
---

# `WebSettings`

**`WebSettings`** 管理单个 [`WebView`](web-view.md) 的脚本、存储、缩放、字体、User-Agent、缓存与混合内容策略。从 `webView.settings` 读取，不能直接 `new`。

## 构造函数

不能用 `new` 创建，调用 `new WebSettings()` 抛 `TypeError`。通过 `webView.settings` 获取。

## 静态方法

| 方法 | 说明 |
| --- | --- |
| `getDefaultUserAgent()` | 返回当前设备系统 WebView 的默认 User-Agent 字符串 |

## 实例属性

布尔开关：

| 属性 | 说明 |
| --- | --- |
| `javaScriptEnabled` | 是否允许网页执行 JavaScript |
| `domStorageEnabled` | 是否启用 DOM Storage（`localStorage` / `sessionStorage`） |
| `databaseEnabled` | 数据库开关；现代系统 WebView 已移除 WebSQL，只保留兼容属性 |
| `allowFileAccess` | 是否允许访问 `file://` 本地文件 |
| `allowContentAccess` | 是否允许加载 `content://` 内容 |
| `allowFileAccessFromFileURLs` | 是否允许 `file://` 页面访问其他本地文件 |
| `allowUniversalAccessFromFileURLs` | 是否允许 `file://` 页面跨域访问任意来源 |
| `javaScriptCanOpenWindowsAutomatically` | 是否允许 JS 不经用户手势自动 `window.open()` |
| `supportMultipleWindows` | 是否支持多窗口（开启后才能触发 [`createwindow`](web-view.md#事件)） |
| `supportZoom` | 是否支持缩放手势与缩放控件 |
| `loadsImagesAutomatically` | 是否自动加载图片资源 |
| `blockNetworkImage` | 是否阻止加载网络图片 |
| `blockNetworkLoads` | 是否阻止加载一切网络资源 |
| `mediaPlaybackRequiresUserGesture` | 音视频自动播放是否需要用户手势 |
| `useWideViewPort` | 是否启用 viewport meta 支持 |
| `loadWithOverviewMode` | 页面宽于视图时是否自动缩放到概览比例 |
| `builtInZoomControls` | 是否启用内置手势缩放控制 |
| `displayZoomControls` | 缩放时是否显示屏幕上的缩放按钮 |
| `safeBrowsingEnabled` | 是否启用 Google Safe Browsing 检查 |
| `offscreenPreRaster` | 屏幕外提前光栅化开关 |
| `algorithmicDarkeningAllowed` | 是否允许系统暗色模式自动反色。Android 13 起 |

数值、字符串与枚举：

| 属性 | 说明 |
| --- | --- |
| `defaultFontSize` | 默认字号，整数 |
| `defaultFixedFontSize` | 默认等宽字号，整数 |
| `minimumFontSize` | 最小字号，整数 |
| `minimumLogicalFontSize` | 最小逻辑字号，整数 |
| `textZoom` | 文字缩放百分比，默认 `100` |
| `userAgentString` | 自定义 User-Agent 字符串 |
| `defaultTextEncodingName` | 默认文本编码名（例如 `'utf-8'`） |
| `cacheMode` | 缓存策略：`'default'`、`'cacheElseNetwork'`、`'noCache'`、`'cacheOnly'`；写非法值告警并忽略 |
| `mixedContentMode` | HTTPS 页面加载 HTTP 资源的策略：`'alwaysAllow'`、`'neverAllow'`、`'compatibilityMode'`；写非法值告警并忽略 |

## 示例

```js
const s = web.settings;
s.javaScriptEnabled = true;
s.domStorageEnabled = true;
s.cacheMode = 'default';
s.mixedContentMode = 'compatibilityMode';
s.userAgentString = WebSettings.getDefaultUserAgent() + ' MyApp/1.0';
```

## 对应的 Android API

`android.webkit.WebSettings`。

## 参见

- [`WebView`](web-view.md)
