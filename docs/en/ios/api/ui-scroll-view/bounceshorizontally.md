---
type: reference
native: UIScrollView.bouncesHorizontally
---

# `UIScrollView`: `bouncesHorizontally` property

The **`bouncesHorizontally`** property indicates whether, after scrolling to an end horizontally, it can be pulled a little further and spring back on release.

## Value

A boolean.

| Value | Effect |
| --- | --- |
| `true` | It bounces horizontally |
| `false` | It stops at the end horizontally |

- Readable and writable.
- Defaults to `true` and reads back `false` when set to `false` (verified); horizontal bounce behavior under a real drag is **not verified in the simulator**.
- Values of other types are converted by JS truthiness.
- No change event: only the app's own code changes it.

## Examples

```js
const scroller = new UIScrollView();
scroller.bouncesHorizontally = false;
console.log(scroller.bouncesHorizontally);
```

**Effect**: the console logs `false`. It stops at the end horizontally; **not verified in the simulator**.

## Corresponding iOS API

`UIScrollView.bouncesHorizontally`.

## See also

- [`bounces`](bounces.md)
