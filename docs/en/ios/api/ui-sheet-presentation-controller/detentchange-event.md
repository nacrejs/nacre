---
type: reference
native: "UISheetPresentationControllerDelegate sheetPresentationControllerDidChangeSelectedDetentIdentifier:"
---

# `UISheetPresentationController`: `detentchange` event

The **`detentchange`** event fires when the user interactively drags the sheet to a different detent.

## Syntax

```
sheet.addEventListener('detentchange', (event) => { })
```

## Event object

[`Event`](../event.md). There are no extra fields; read the updated identifier from `sheet.selectedDetentIdentifier`.

Cannot be canceled.

## When it fires

- Fires when the user drags the sheet to another detent.
- Changing [`selectedDetentIdentifier`](selecteddetentidentifier.md) programmatically does not fire this event (from UIKit's definition).
- Subscribing does not interfere with modal dismissal events ([`beforedismiss`](../ui-view-controller/beforedismiss-event.md), [`dismiss`](../ui-view-controller/dismiss-event.md), [`dismissattempt`](../ui-view-controller/dismissattempt-event.md)); both share the delegate cleanly.
- Callbacks do not run synchronously at the moment of change; they run a little later. See [How the runtime works](../how-it-works.md).

## Examples

```js
const sheet = modal.sheetPresentationController;
if (sheet) {
  sheet.addEventListener('detentchange', () => {
    console.log('Selected detent changed to:', sheet.selectedDetentIdentifier);
  });
}
```

**Effect**: outputs the updated `selectedDetentIdentifier` after the user drags to another detent.

## Corresponding iOS API

`UISheetPresentationControllerDelegate`'s `sheetPresentationControllerDidChangeSelectedDetentIdentifier:`. Instead of setting `delegate`, listen for this event.

## See also

- [`selectedDetentIdentifier`](selecteddetentidentifier.md)
- [`detents`](detents.md)
