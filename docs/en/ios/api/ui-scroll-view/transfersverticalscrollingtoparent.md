---
type: reference
native: UIScrollView.transfersVerticalScrollingToParent
---

# `UIScrollView`: `transfersVerticalScrollingToParent` property

The **`transfersVerticalScrollingToParent`** property indicates whether, after scrolling to the end vertically, continued dragging is handed to the outer scroll view.

## Value

A boolean.

| Value | Effect |
| --- | --- |
| `true` | Handed to the outer scroll view |
| `false` | Not handed over |

- Readable and writable.
- Defaults to `true` and reads back `false` when set to `false` (verified); handoff to a parent scroll view under real dragging is **not verified in the simulator**.
- Values of other types are converted by JS truthiness.
- No change event: only the app's own code changes it.

## Examples

```js
const scroller = new UIScrollView();
scroller.transfersVerticalScrollingToParent = false;
console.log(scroller.transfersVerticalScrollingToParent);
```

**Effect**: the console logs `false`. Dragging is not handed over; **not verified in the simulator**.

## Corresponding iOS API

`UIScrollView.transfersVerticalScrollingToParent`.
