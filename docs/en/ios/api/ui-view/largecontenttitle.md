---
type: reference
native: UIView.largeContentTitle
---

# `UIView`: `largeContentTitle` property

The **`largeContentTitle`** property is the text shown in the large content viewer. See [`showsLargeContentViewer`](showslargecontentviewer.md).

## Value

A string, or `null`.

- Readable and writable.
- The default is `null`.
- Writing `null` or `undefined` gives `null`; other values are converted to strings.

## Examples

```js
const item = new UIView();
item.largeContentTitle = 'Favorites';
console.log(item.largeContentTitle);
```

**Result**: Logs `Favorites`.

## Corresponding iOS API

`UIView.largeContentTitle`.

## See also

- [`showsLargeContentViewer`](showslargecontentviewer.md)
