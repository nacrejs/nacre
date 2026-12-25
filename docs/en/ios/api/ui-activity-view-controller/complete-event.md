---
type: reference
native: UIActivityViewController.completionWithItemsHandler
---

# `UIActivityViewController`: `complete` event

The **`complete`** event fires when the share sheet finishes: the action the user chose is done (or failed), or the user closed the share sheet without choosing.

## Syntax

```
sheet.addEventListener('complete', (event) => { })
```

## Event object

[`UIActivityViewControllerCompletionEvent`](../ui-activity-view-controller-completion-event.md), with three extra read-only fields:

| Field | Type | Meaning |
| --- | --- | --- |
| [`completed`](../ui-activity-view-controller-completion-event/completed.md) | `boolean` | `true`: the action the user chose is done. `false`: it wasn't done, including when the user simply closed the share sheet |
| [`activityType`](../ui-activity-view-controller-completion-event/activitytype.md) | `string \| null` | The destination the user chose: one of the [names of system actions](../ui-activity-view-controller.md#names-of-system-actions), or a third-party extension's own identifier (a dotted string). `null` if closed without choosing |
| [`activityError`](../ui-activity-view-controller-completion-event/activityerror.md) | [`NSError`](../ns-error.md) `\| null` | The error the system gave when the action failed. Its `name` is `'NSError'`, `message` is the system's description, and `domain` and `code` are the system's error domain and error code. `null` if there was no error |

- `type` is `'complete'` and `target` is the share sheet.
- Not cancelable; `preventDefault()` has no effect.

## When it fires

- Fires when the share sheet finishes, only once per share sheet. When it fires, the share sheet has already closed itself; the app doesn't need to close it again.
- `completed` being `true` only means the action finished, for example the user tapped send in Messages' compose screen. The app doesn't know whether what was shared reached the other party.
- When closing the share sheet from code with [`dismissViewController()`](../ui-view-controller/dismissviewcontroller.md), put whatever needs to happen afterward right after that call, without relying on this event.
- If you don't need to know the result, don't listen. The share sheet doesn't depend on a listener to work.

## Examples

```js
const sheet = new UIActivityViewController([new URL('https://example.com')]);
sheet.addEventListener('complete', (result) => {
  if (result.activityError !== null) {
    console.log('sharing failed: ' + result.activityError.message);
  } else if (result.completed) {
    console.log('shared; destination is ' + result.activityType);
  }
});
```

**Effect**

- When the user completes the share, it prints the destination's name, for example `shared; destination is copyToPasteboard`.
- When the action fails, it prints the error message.
- When the user simply closes the share sheet, nothing is printed.

## Corresponding iOS API

`UIActivityViewController.completionWithItemsHandler`. Of the callback's four parameters, `activityType`, `completed`, and `activityError` are the fields of the same names on the event object; `returnedItems` isn't provided yet.

## See also

- [When the share sheet finishes](../ui-activity-view-controller.md#when-the-share-sheet-finishes)
- [`dismiss`](../ui-view-controller/dismiss-event.md): the dismissal event inherited from view controllers
