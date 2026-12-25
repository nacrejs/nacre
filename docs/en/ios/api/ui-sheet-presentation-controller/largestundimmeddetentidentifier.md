---
type: reference
native: UISheetPresentationController.largestUndimmedDetentIdentifier
---

# `UISheetPresentationController`: `largestUndimmedDetentIdentifier` property

The **`largestUndimmedDetentIdentifier`** property specifies the largest detent up to which the presenting view controller behind the sheet remains undimmed and interactive.

## Value

String or `null`; defaults to `null` (all detents dim the background).

- Read-write.
- Setting it to a detent's `identifier` keeps the background undimmed when the sheet is at that detent or any smaller one.

## Examples

```js
const sheet = modal.sheetPresentationController;
if (sheet) {
  sheet.detents = [
    UISheetPresentationControllerDetent.mediumDetent(),
    UISheetPresentationControllerDetent.largeDetent(),
  ];
  sheet.largestUndimmedDetentIdentifier = 'com.apple.UIKit.medium';
}
```

**Effect**: the presenting page remains visible and interactive at the medium detent, dimming only when expanded to large.

## Corresponding iOS API

`UISheetPresentationController.largestUndimmedDetentIdentifier`.

## See also

- [`detents`](detents.md)
- [`UISheetPresentationControllerDetent.identifier`](../ui-sheet-presentation-controller-detent/identifier.md)
