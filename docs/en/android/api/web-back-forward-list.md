---
type: reference
native: android.webkit.WebBackForwardList
---

# `WebBackForwardList`

**`WebBackForwardList`** is a snapshot of a [`WebView`](web-view.md)'s back/forward navigation history obtained from [`webView.copyBackForwardList()`](web-view.md#instance-methods).

## Constructor

Cannot be constructed with `new` (`TypeError`). Obtain from `webView.copyBackForwardList()`.

## Instance properties

| Property | Description |
| --- | --- |
| `currentIndex` <small>read-only</small> | Index of the current history entry, or `-1` when empty |
| `size` <small>read-only</small> | Total number of history entries |
| `currentItem` <small>read-only</small> | Current [`WebHistoryItem`](web-history-item.md), or `null` when empty |

## Instance methods

| Method | Description |
| --- | --- |
| `getItemAtIndex(index)` | Returns the [`WebHistoryItem`](web-history-item.md) at `index`, or `null` if out of bounds |

## Corresponding Android API

`android.webkit.WebBackForwardList`.

## See also

- [`WebHistoryItem`](web-history-item.md)
- [`WebView`](web-view.md)
