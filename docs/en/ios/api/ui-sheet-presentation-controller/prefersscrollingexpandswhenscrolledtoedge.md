---
type: reference
native: UISheetPresentationController.prefersScrollingExpandsWhenScrolledToEdge
---

# `UISheetPresentationController`: `prefersScrollingExpandsWhenScrolledToEdge` property

The **`prefersScrollingExpandsWhenScrolledToEdge`** property controls whether scrolling a scroll view inside the sheet expands the sheet to the next detent once it reaches the top edge.

## Value

Boolean; defaults to `true`. Read-write.

## Examples

```js
const sheet = modal.sheetPresentationController;
if (sheet) {
  sheet.prefersScrollingExpandsWhenScrolledToEdge = false;
}
```

**Effect**: keeps scrolling inside the sheet from automatically expanding the sheet at the top edge, requiring dragging the sheet grabber/header instead.

## Corresponding iOS API

`UISheetPresentationController.prefersScrollingExpandsWhenScrolledToEdge`.

## See also

- [`detents`](detents.md)
- [`UIScrollView`](../ui-scroll-view.md)
