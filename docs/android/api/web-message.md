---
type: reference
native: android.webkit.WebMessage
---

# `WebMessage`

**`WebMessage`** 表示在原生 JS 与 [`WebView`](web-view.md) 页面之间通过 [`postWebMessage()`](web-view.md#实例方法) 或 [`WebMessagePort.postMessage()`](web-message-port.md#实例方法) 传递的一条消息，可选携带待转移的 [`WebMessagePort`](web-message-port.md) 数组。

## 构造函数

```js
new WebMessage(data, ports?)
```

- `data`：`string | null`。传 `null` 或 `undefined` 时保存为 `null`，其他值转换为字符串；至少传 1 个参数（无参抛 `TypeError`）。
- `ports`（可选）：`readonly WebMessagePort[] | null`。每项必须是 [`WebMessagePort`](web-message-port.md) 实例，否则抛 `TypeError`。

## 实例属性

| 属性 | 说明 |
| --- | --- |
| `data` <small>只读</small> | 字符串载荷或 `null` |
| `ports` <small>只读</small> | 随消息附带的只读 [`WebMessagePort`](web-message-port.md) 数组或 `null` |

## 对应的 Android API

`android.webkit.WebMessage`。

## 参见

- [`WebMessagePort`](web-message-port.md)
- [让网页和 App 互发消息](../guides/web-page-messaging.md)
