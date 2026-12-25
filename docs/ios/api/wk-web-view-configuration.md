---
type: reference
native: WKWebViewConfiguration
---

# `WKWebViewConfiguration`

**`WKWebViewConfiguration`** 表示建 [`WKWebView`](wk-web-view.md) 时传入的一组配置：内容脚本与消息通道、存储分区，以及默认的网页偏好。

配置在传入 `new WKWebView(configuration)` 时被 WebKit 读取；之后再修改 `configuration` 上某些对象不会影响已经创建好的视图。

**继承关系**：`EventTarget` → `NSObject` → `WKWebViewConfiguration`

## 构造函数

```js
new WKWebViewConfiguration()
```

创建一个带默认配置的实例。

## 实例属性

| 属性 | 说明 |
| --- | --- |
| `userContentController` | [`WKUserContentController`](wk-user-content-controller.md)，向网页注入 [`WKUserScript`](wk-user-script.md) 和接收 `webkit.messageHandlers` 消息 |
| `websiteDataStore` | [`WKWebsiteDataStore`](wk-website-data-store.md)，决定 cookie 和站点数据的存储分区 |
| `defaultWebpagePreferences` | [`WKWebpagePreferences`](wk-webpage-preferences.md)（可为 `null`），设置是否允许网页脚本等默认偏好 |

## 示例

```js
const cfg = new WKWebViewConfiguration();
cfg.websiteDataStore = WKWebsiteDataStore.nonPersistentDataStore();

const prefs = new WKWebpagePreferences();
prefs.allowsContentJavaScript = false;
cfg.defaultWebpagePreferences = prefs;

const web = new WKWebView(cfg);
```

## 对应的 iOS API

`WebKit.WKWebViewConfiguration`。

## 参见

- [`WKWebView`](wk-web-view.md)
- [`WKUserContentController`](wk-user-content-controller.md)
- [`WKWebsiteDataStore`](wk-website-data-store.md)
- [`WKWebpagePreferences`](wk-webpage-preferences.md)
