---
type: reference
native: UIPageControl.hidesForSinglePage
---

# `UIPageControl`: `hidesForSinglePage` property

The **`hidesForSinglePage`** property determines whether the page control is hidden when there is only one page.

## Value

A boolean.

| Value | Effect |
| --- | --- |
| `true` | Hidden when [`numberOfPages`](numberofpages.md) is 1. It reappears when the number of pages becomes 2 or more |
| `false` | Shows one dot even with a single page |

- Readable and writable.
- Defaults to `false`.
- Writes are converted by JS truthiness.
- Hiding for a single page when `true` is verified in the simulator (multi-page display is verified; keeping a single page visible when `false` is **not separately verified in the simulator**).

## Examples

```js
const pages = new UIPageControl();
pages.hidesForSinglePage = true;
pages.numberOfPages = 1;
```

**Effect**: The page control isn't shown for a single page (verified in the simulator; dynamically toggling back to `2` is **not separately verified in the simulator**).

## Corresponding iOS API

`UIPageControl.hidesForSinglePage`.

## See also

- [`numberOfPages`](numberofpages.md)
