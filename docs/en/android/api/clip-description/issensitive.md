---
type: reference
native: "android.content.ClipDescription#EXTRA_IS_SENSITIVE"
---

# `ClipDescription`: `isSensitive` property

The read-only **`isSensitive`** property says whether this content is marked as sensitive: a password, a code or something else that should not be shown.

## Value

A boolean.

- Readable: yes.
- Writable: no. Assigning to it throws `TypeError`.
- `true`: marked as sensitive. From Android 13, the "copied" preview the system shows when it is put on the clipboard doesn't show its content.
- `false`: not marked. This is the default.
- For one created with [`new ClipData()`](../clip-data/constructor.md): it is the `isSensitive` given to the constructor, converted with `Boolean()`; `false` if not given.
- For one read from the clipboard: if this app marked it when putting it there, it reads back `true`.

## Examples

```js
const cm = application.clipboardManager;
cm.primaryClip = new ClipData({ label: 'Verification code', items: [{ text: '123456' }], isSensitive: true });
console.log(cm.primaryClipDescription?.isSensitive);
```

**Result**: The console prints `true`.

## Corresponding Android API

`ClipDescription.EXTRA_IS_SENSITIVE`: Java puts this key with the value `true` in the description's `getExtras()`; here it is a property directly.

## See also

- [`ClipData()`](../clip-data/constructor.md): mark it with `isSensitive` when constructing
