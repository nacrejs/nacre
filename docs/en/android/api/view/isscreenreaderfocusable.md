---
type: reference
native: "android.view.View#setScreenReaderFocusable"
---

# `View`: `isScreenReaderFocusable` property

The **`isScreenReaderFocusable`** property makes the screen reader (TalkBack) treat this view as a whole and stop on it once, reading out what is inside together, instead of stopping on each child view in turn. It suits interface made of several child views that should be seen as one thing, such as a row of a list or a card.

## Value

A boolean.

- Readable: yes.
- Writable: yes. It can be written while the view is free; when the view is put in an activity, it is handed to the system.
- Default: `false`.
- `true`: the screen reader stops on this view and reads what is inside together. `false`: the system decides.

### Invalid values

It doesn't report an error. The value is converted as truthy or falsy.

## Examples

```js
const row = new LinearLayout();
const name = new TextView();
name.text = 'Salary card';
const balance = new TextView();
balance.text = '$ 3,200.00';
row.addView(name);
row.addView(balance);
row.isScreenReaderFocusable = true;
console.log(row.isScreenReaderFocusable);
```

**Result**: The console prints `true`. After it is put in an activity, the screen reader stops once on this row and says "Salary card, $ 3,200.00".

## Corresponding Android API

`View.setScreenReaderFocusable(boolean)` and `isScreenReaderFocusable()`.

## See also

- [Make the screen reader read your interface correctly](../../guides/accessibility.md)
