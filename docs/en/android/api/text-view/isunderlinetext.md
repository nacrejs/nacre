---
type: reference
native: "android.widget.TextView#setPaintFlags"
---

# `TextView`: `isUnderlineText` property

The **`isUnderlineText`** property says whether an underline is drawn below the text.

## Value

A boolean.

- Readable: yes.
- Writable: yes. It can be written while the view is free.
- Default: `false`.
- `true`: there is an underline below every line of text.
- `false`: no underline.
- It can be `true` at the same time as [`isStrikeThruText`](isstrikethrutext.md).

### Invalid values

No error. The value is converted as a truthy or falsy value: `0` gives `false`, and `'yes'` gives `true`.

## Examples

```js
const link = new TextView();
link.text = 'View the user agreement';
link.textColor = '#3366cc';
link.isUnderlineText = true;
link.addEventListener('click', () => {
  console.log('Open the agreement');
});
```

**Effect**: After being put in an activity, "View the user agreement" is underlined blue text, and a tap prints `Open the agreement` to the console.

## Corresponding Android API

`Paint.UNDERLINE_TEXT_FLAG` in `TextView.setPaintFlags(int)`. In JS each flag is a boolean property, with no bitwise OR.

## See also

- [`isStrikeThruText`](isstrikethrutext.md): the strikethrough
- [`textColor`](textcolor.md): the color of the text
- [`click`](../view/click-event.md): the click event
