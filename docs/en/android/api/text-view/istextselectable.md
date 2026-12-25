---
type: reference
native: "android.widget.TextView#setTextIsSelectable"
---

# `TextView`: `isTextSelectable` property

The **`isTextSelectable`** property says whether the user can select this text with a long press and then copy it.

## Value

A boolean.

- Readable: yes.
- Writable: yes. It can be written while the view is free.
- Default: `false`.
- `true`: when the user long-presses the text, a piece of it is selected, the two ends can be dragged to adjust the range, and the system shows a menu with "Copy". The selected text gets [`highlightColor`](highlightcolor.md) painted behind it.
- `false`: the text can't be selected.
- When it is `true`, the view responds to presses and long presses, and writing `false` to [`isClickable`](../view/isclickable.md) or [`isLongClickable`](../view/islongclickable.md) can't stop that, whichever is written first. These two still read back the values you wrote, and `isTextSelectable` doesn't change them.

### Invalid values

No error. The value is converted as a truthy or falsy value: `''` gives `false`, and `1` gives `true`.

## Examples

```js
const orderNo = new TextView();
orderNo.text = 'Order no. 2026120500123';
orderNo.isTextSelectable = true;
console.log(orderNo.isTextSelectable);
```

**Result**: The console prints `true`. After being put in an activity, when the user long-presses `orderNo` the text is selected and the system's copy menu appears.

```js
const code = new TextView();
code.text = 'A1B2-C3D4';
code.isTextSelectable = true;
code.isClickable = false;
code.isLongClickable = false;
console.log(code.isClickable, code.isLongClickable);
```

**Result**: The console prints `false false`. After being put in an activity, when a finger presses and holds `code` it still enters the pressed state ([`isPressed`](../view/ispressed.md) becomes `true`), and selecting text with a long press isn't affected by those two `false` values.

## Corresponding Android API

`TextView.setTextIsSelectable(boolean)` and `isTextSelectable()`. Java's `setTextIsSelectable(true)` also makes the view clickable and long-clickable along the way, so a later `setLongClickable(false)` makes selecting impossible; in Nacre `isClickable` and `isLongClickable` read back the values you wrote, and the text can be selected as long as `isTextSelectable` is `true`, regardless of order.

## See also

- [`highlightColor`](highlightcolor.md): the color under selected text
- [`isLongClickable`](../view/islongclickable.md): whether the view can be long-pressed
- [`EditText`](../edit-text.md): text you can type into and also select
- [Displaying text](../../guides/text.md)
