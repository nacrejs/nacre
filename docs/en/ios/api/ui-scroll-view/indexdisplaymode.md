---
type: reference
native: UIScrollView.indexDisplayMode
---

# `UIScrollView`: `indexDisplayMode` property

The **`indexDisplayMode`** property determines when the index bar is shown. According to Apple's documentation, it is for list indexes on tvOS.

## Value

A string, one of these two:

| Value | Effect |
| --- | --- |
| `'automatic'` | The system decides |
| `'alwaysHidden'` | Never shown |

- Readable and writable.
- Defaults to `'automatic'` and reads back `'alwaysHidden'` when set (verified); index bar visual hiding is **not verified in the simulator**.
- No change event: only the app's own code changes it.

## Examples

```js
const scroller = new UIScrollView();
console.log(scroller.indexDisplayMode);
```

**Result**: logs `automatic` or `alwaysHidden` (default verified as `'automatic'`).

## Corresponding iOS API

`UIScrollView.indexDisplayMode`. `UIScrollViewIndexDisplayModeAlwaysHidden` is written `'alwaysHidden'`.
