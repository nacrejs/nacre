---
type: reference
native: android.webkit.WebHistoryItem
---

# `WebHistoryItem`

**`WebHistoryItem`** represents a single entry inside a [`WebBackForwardList`](web-back-forward-list.md).

## Constructor

Cannot be constructed with `new` (`TypeError`).

## Instance properties

| Property | Description |
| --- | --- |
| `url` <small>read-only</small> | Resolved URL of this history entry (empty string if unset) |
| `originalUrl` <small>read-only</small> | Originally requested URL prior to redirects (empty string if unset) |
| `title` <small>read-only</small> | Page title of this history entry (empty string if unset) |
| `favicon` <small>read-only</small> | Favicon [`Bitmap`](bitmap.md) for this entry, or `null` |

## Corresponding Android API

`android.webkit.WebHistoryItem`.

## See also

- [`WebBackForwardList`](web-back-forward-list.md)
