---
type: reference
native: "androidx.recyclerview.widget.RecyclerView#setHasFixedSize"
---

# `RecyclerView`: `hasFixedSize` property

The **`hasFixedSize`** property says that the list's own width and height don't change with its content: when items are added or removed, there is no need to measure again how big the list itself is.

## Value

A boolean.

- Readable: yes.
- Writable: yes. It can be written while the view is free.
- Default: `false`.
- `true`: when the content changes, only the items inside the list are laid out again, and the list itself isn't measured again. You can write `true` when the list's width and height are fixed dp values, or fill the parent view (`'matchParent'`).
- `false`: when the content changes, the list itself is also measured once more.
- The two values can't be told apart on screen; the difference is only in how much work the system does when the content changes.

### Invalid values

No error. The value is converted by JS truthiness: `1` gives `true`, and `''` gives `false`.

## Examples

```js
const list = new RecyclerView();
list.layout = { width: 'matchParent', height: 'matchParent' };
list.hasFixedSize = true;
console.log(list.hasFixedSize);
```

**Result**: The console prints `true`.

## Corresponding Android API

`RecyclerView.setHasFixedSize()` and `hasFixedSize()`.

## See also

- [`layout`](../view/layout.md): the list's own width and height
