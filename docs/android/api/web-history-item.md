---
type: reference
native: android.webkit.WebHistoryItem
---

# `WebHistoryItem`

**`WebHistoryItem`** 表示 [`WebBackForwardList`](web-back-forward-list.md) 中的单条浏览历史记录。

## 构造函数

不能用 `new` 创建，调用 `new WebHistoryItem()` 抛 `TypeError`。

## 实例属性

| 属性 | 说明 |
| --- | --- |
| `url` <small>只读</small> | 该条记录的实际页面 URL（空时为空串） |
| `originalUrl` <small>只读</small> | 最初请求的 URL（重定向前地址，空时为空串） |
| `title` <small>只读</small> | 该条记录的页面标题（空时为空串） |
| `favicon` <small>只读</small> | 该条记录的图标 [`Bitmap`](bitmap.md)；没有时为 `null` |

## 对应的 Android API

`android.webkit.WebHistoryItem`。

## 参见

- [`WebBackForwardList`](web-back-forward-list.md)
