---
type: reference
native: UIPageControl.currentPageIndicatorTintColor
---

# `UIPageControl`: `currentPageIndicatorTintColor` property

The **`currentPageIndicatorTintColor`** property is the color of the current page's dot.

## Value

A [`UIColor`](../ui-color.md) object, or `null`.

- Readable and writable.
- Defaults to `null`: the system default color.
- Accepts only a `UIColor` object or `null` on write; reads back a `UIColor` object or `null`.
- Writing `null` returns to the system default color.
- The on-screen tint effect has been verified in the simulator.

### Invalid values

Writing a non-`UIColor` value (other than `null`) throws `TypeError`, and the property keeps its previous value; see [Colors](../ui-color.md#type-validation).

## Examples

```js
const pages = new UIPageControl();
pages.numberOfPages = 3;
pages.currentPageIndicatorTintColor = UIColor.systemBlueColor;
```

**Effect**: The current page's dot renders in the assigned tint color (verified in the simulator).

## Corresponding iOS API

`UIPageControl.currentPageIndicatorTintColor`.

## See also

- [Colors](../ui-color.md)
- [`pageIndicatorTintColor`](pageindicatortintcolor.md), [`currentPageIndicatorTintColor`](currentpageindicatortintcolor.md)
