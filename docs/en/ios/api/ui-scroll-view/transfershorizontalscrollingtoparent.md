---
type: reference
native: UIScrollView.transfersHorizontalScrollingToParent
---

# `UIScrollView`: `transfersHorizontalScrollingToParent` property

The **`transfersHorizontalScrollingToParent`** property indicates whether, after scrolling to the end horizontally, continued dragging is handed to the outer scroll view.

## Value

A boolean.

| Value | Effect |
| --- | --- |
| `true` | Handed to the outer scroll view |
| `false` | Not handed over |

- Readable and writable.
- Defaults to `true`.
- Values of other types are converted by JS truthiness.
- No change event: only the app's own code changes it.

## Examples

```js
const scroller = new UIScrollView();
scroller.transfersHorizontalScrollingToParent = false;
console.log(scroller.transfersHorizontalScrollingToParent);
```

**Effect**: the console logs `false`, and dragging is not handed over.

## Corresponding iOS API

`UIScrollView.transfersHorizontalScrollingToParent`.
