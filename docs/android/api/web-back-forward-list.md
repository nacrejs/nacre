---
type: reference
native: android.webkit.WebBackForwardList
---

# `WebBackForwardList`

**`WebBackForwardList`** 表示调用 [`webView.copyBackForwardList()`](web-view.md#实例方法) 时拷贝下来的后退/前进历史记录快照。

## 构造函数

不能用 `new` 创建，调用 `new WebBackForwardList()` 抛 `TypeError`。通过 `webView.copyBackForwardList()` 获取。

## 实例属性

| 属性 | 说明 |
| --- | --- |
| `currentIndex` <small>只读</small> | 当前历史项在列表中的下标，列表为空时为 `-1` |
| `size` <small>只读</small> | 历史记录总条数 |
| `currentItem` <small>只读</small> | 当前历史项 [`WebHistoryItem`](web-history-item.md)；列表为空时为 `null` |

## 实例方法

| 方法 | 说明 |
| --- | --- |
| `getItemAtIndex(index)` | 返回指定下标处的 [`WebHistoryItem`](web-history-item.md)；越界时返回 `null` |

## 对应的 Android API

`android.webkit.WebBackForwardList`。

## 参见

- [`WebHistoryItem`](web-history-item.md)
- [`WebView`](web-view.md)
