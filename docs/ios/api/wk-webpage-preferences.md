---
type: reference
native: WKWebpagePreferences
---

# `WKWebpagePreferences`

**`WKWebpagePreferences`** 表示加载网页时的默认内容偏好，通过 [`WKWebViewConfiguration.defaultWebpagePreferences`](wk-web-view-configuration.md) 配给 [`WKWebView`](wk-web-view.md)。

**继承关系**：`EventTarget` → `NSObject` → `WKWebpagePreferences`

## 构造函数

```js
new WKWebpagePreferences()
```

创建一个默认的偏好对象。

## 实例属性

| 属性 | 说明 |
| --- | --- |
| `allowsContentJavaScript` | 布尔值，默认 `true`。设为 `false` 后网页自身的 `<script>` 不再执行，App 调 [`evaluateJavaScript()`](wk-web-view.md) 仍可执行 |

## 示例

```js
const prefs = new WKWebpagePreferences();
prefs.allowsContentJavaScript = false;

const cfg = new WKWebViewConfiguration();
cfg.defaultWebpagePreferences = prefs;
const web = new WKWebView(cfg);
```

## 对应的 iOS API

`WebKit.WKWebpagePreferences`。

## 参见

- [`WKWebViewConfiguration`](wk-web-view-configuration.md)
- [`WKWebView`](wk-web-view.md)
