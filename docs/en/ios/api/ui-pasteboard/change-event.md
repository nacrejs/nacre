---
type: reference
native: UIPasteboardChangedNotification
---

# `UIPasteboard`: `change` event

The **`change`** event fires when this app itself changes the content of this clipboard. It does not fire when another app changes the clipboard.

## Syntax

```
pasteboard.addEventListener('change', (event) => { })
```

## Event object

A [`UIPasteboardChangeEvent`](../ui-pasteboard-change-event.md). Besides `type` and `target`, it carries:

- [`typesAdded`](../ui-pasteboard-change-event/typesadded.md): the type identifiers this change added.
- [`typesRemoved`](../ui-pasteboard-change-event/typesremoved.md): the type identifiers this change removed.

Read the new content from the clipboard and the count from [`changeCount`](changecount.md).

Not cancelable.

## When it fires

- When this app writes to this clipboard: writing properties such as [`string`](string.md) and [`items`](items.md), or calling [`setItems()`](setitems.md), [`addItems()`](additems.md), [`setValue()`](setvalue.md), or [`setData()`](setdata.md), including writing `null` to clear it.
- Both the system clipboard and the app's own clipboards fire it, each on itself.
- **One write may fire it more than once.** On the system clipboard, one write on a device produced 2 `change` events; in the simulator, two consecutive writes produced 4. So do not count changes by the number of events received; read `changeCount` to know how many times it changed. Operations in the callback must be safe to repeat.
- **The callback does not run synchronously on the writing line; it runs a little later.** With two consecutive writes, the `changeCount` read in the callbacks is the same value: by the time the callbacks run, both writes have finished.
- **It does not fire when another app changes the clipboard**. To know whether the content changed while the app was in the background, compare `changeCount` after returning to the foreground.
- It only fires once a listener has been added. Remove it with `removeEventListener()`.
- Listening for any other name does not throw: it is treated as a custom event and fires only when you dispatch it yourself with `dispatchEvent()`.

## Examples

```js
const pasteboard = UIPasteboard.generalPasteboard;
pasteboard.addEventListener('change', (event) => {
  console.log('Types added: ' + event.typesAdded.join(', '));
});

pasteboard.string = 'New content';
```

**Effect**: Prints `Types added: …`, and the listed types include `public.utf8-plain-text`.

## Corresponding iOS API

`UIPasteboardChangedNotification`. The two keys `UIPasteboardChangedTypesAddedKey` and `UIPasteboardChangedTypesRemovedKey` in the notification's `userInfo` are `typesAdded` and `typesRemoved` on the event object.

## See also

- [`UIPasteboardChangeEvent`](../ui-pasteboard-change-event.md)
- [`changeCount`](changecount.md): how to learn that another app changed the content
