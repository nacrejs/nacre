---
type: reference
native: UIPageControl.pageIndicatorTintColor
---

# `UIPageControl`: `pageIndicatorTintColor` property

The **`pageIndicatorTintColor`** property is the color of the dots that aren't the current page.

## Value

A [`UIColor`](../ui-color.md) object, or `null`.

- Readable and writable.
- Defaults to `null`: the system default color.
- Accepts only a `UIColor` object or `null` on write; reads back a `UIColor` object or `null`.
- Writing `null` returns to the system default color.
- The on-screen effect of the color is **not verified in the simulator**.

### Invalid values

Writing a non-`UIColor` value (other than `null`) throws `TypeError`, and the property keeps its previous value; see [Colors](../ui-color.md#type-validation).

## Examples

```js
const pages = new UIPageControl();
pages.numberOfPages = 3;
pages.pageIndicatorTintColor = UIColor.systemGray4Color;
console.log(pages.pageIndicatorTintColor === UIColor.systemGray4Color);
```

**Effect**: Prints `true`. The dots that aren't the current page are light gray. **How the color looks is not verified in the simulator.**

## Corresponding iOS API

`UIPageControl.pageIndicatorTintColor`.

## See also

- [Colors](../ui-color.md)
- [`pageIndicatorTintColor`](pageindicatortintcolor.md), [`currentPageIndicatorTintColor`](currentpageindicatortintcolor.md)
