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
- Defaults to `true`.
- Values of other types are converted by JS truthiness.
- No change event: only the app's own code changes it.

## Examples

```js
const scroller = new UIScrollView();
scroller.bouncesHorizontally = false;
console.log(scroller.bouncesHorizontally);
```

**Effect**: the console logs `false`, and it stops at the end horizontally.

## Corresponding iOS API

`UIScrollView.bouncesHorizontally`.

## See also

- [`bounces`](bounces.md)
