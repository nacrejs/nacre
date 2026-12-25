---
type: reference
native: "android.content.ClipDescription#EXTRA_IS_REMOTE_DEVICE"
---

# `ClipDescription`: `isRemoteDevice` property

The read-only **`isRemoteDevice`** property says whether this content was copied on another device and synced to this phone's clipboard by the system.

## Value

A boolean.

- Readable: yes.
- Writable: no. Assigning to it throws `TypeError`.
- `true`: it was synced over from another device. The system marks it in the description when syncing.
- `false`: it wasn't. It is always `false` for one created with [`new ClipData()`](../clip-data/constructor.md); content this app put on the clipboard also reads back `false`.

## Examples

```js
const d = application.clipboardManager.primaryClipDescription;
if (d !== null && d.isRemoteDevice) {
  console.log('This was copied on another device');
}
```

**Effect**: When the content on the clipboard was synced over from another device, the console prints `This was copied on another device`.

## Corresponding Android API

`ClipDescription.EXTRA_IS_REMOTE_DEVICE`: Java reads this key from the description's `getExtras()`; here it is a property directly.

## See also

- [`isSensitive`](issensitive.md)
