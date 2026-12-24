---
type: reference
native: UIScrollView.bouncesVertically
---

# `UIScrollView`: `bouncesVertically` property

The **`bouncesVertically`** property indicates whether, after scrolling to an end vertically, it can be pulled a little further and spring back on release.

## Value

A boolean.

| Value | Effect |
| --- | --- |
| `true` | It bounces vertically |
| `false` | It stops at the end vertically |

- Readable and writable.
- Defaults to `true` and reads back `false` when set to `false` (verified); vertical bounce behavior under a real drag is **not verified in the simulator**.
- Values of other types are converted by JS truthiness.
- No change event: only the app's own code changes it.

## Examples

```js
const scroller = new UIScrollView();
scroller.bouncesVertically = false;
console.log(scroller.bouncesVertically);
```

**Effect**: the console logs `false`. It stops at the end vertically; **not verified in the simulator**.

## Corresponding iOS API

`UIScrollView.bouncesVertically`.

## See also

- [`bounces`](bounces.md)
