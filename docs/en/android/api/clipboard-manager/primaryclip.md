---
type: reference
native: "android.content.ClipboardManager#getPrimaryClip"
---

# `ClipboardManager`: `primaryClip` property

The **`primaryClip`** property is the current content of the system clipboard. Writing a [`ClipData`](../clip-data.md) puts it on the clipboard; writing `null` clears the clipboard.

## Value

A [`ClipData`](../clip-data.md), or `null`.

- Readable: yes. It reads `null` when the clipboard is empty. Every read fetches from the system and gives a new `ClipData`: `cm.primaryClip !== cm.primaryClip`.
- Writable: yes. Writing a `ClipData` makes it the content of the clipboard, replacing what was there; writing `null` or `undefined` clears the clipboard.
- The [`description.timestamp`](../clip-description/timestamp.md) of the `ClipData` you read is the moment it was put on the clipboard.
- The content on the clipboard may have been put there by another app, and another app may replace it; when it changes, [`primaryclipchange`](primaryclipchange-event.md) is dispatched.
- From Android 12, when the content you read was put there by another app, the system shows a notice at the bottom of the screen telling the user that this app read the clipboard.
- While the app is not in the foreground and has no focus, it reads `null`.
- It isn't a view property; it can be read and written at any time, with no need to wait for an activity.

When you only need to know whether the clipboard has content and what type it is, read [`primaryClipDescription`](primaryclipdescription.md): it doesn't fetch the content, and the user sees no notice.

### Invalid values

Writing anything other than a `ClipData`, `null` or `undefined` throws `TypeError`, and the clipboard stays as it was:

```
TypeError: Failed to set the 'primaryClip' property on 'ClipboardManager': the value is not of type 'ClipData'.
```

A plain object that looks like a `ClipData` (`{ items: [{ text: 'x' }] }`) is also invalid. Create one with [`new ClipData()`](../clip-data/constructor.md) first.

## Examples

### Copy a piece of text

```js
const cm = application.clipboardManager;
cm.primaryClip = new ClipData({ label: 'Invite code', items: [{ text: 'NACRE-2026' }] });
console.log(cm.primaryClip?.items[0].text);
```

**Result**: The console prints `NACRE-2026`. Pasting in another app gives `NACRE-2026`.

### Clear the clipboard

```js
const cm = application.clipboardManager;
cm.primaryClip = null;
console.log(cm.primaryClip);
```

**Result**: The console prints `null`.

## Corresponding Android API

Reading is `ClipboardManager.getPrimaryClip()`, writing is `setPrimaryClip(ClipData)`, and writing `null` is `clearPrimaryClip()`.

## See also

- [`ClipData`](../clip-data.md): the content put on the clipboard
- [`primaryClipDescription`](primaryclipdescription.md): see what it is without fetching the content
- [`primaryclipchange`](primaryclipchange-event.md): when the content changes
