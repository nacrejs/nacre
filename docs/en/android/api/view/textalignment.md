---
type: reference
native: "android.view.View#setTextAlignment"
---

# `View`: `textAlignment` property

The **`textAlignment`** property says how text is aligned horizontally within a line: toward the start side, toward the end side, or centered. It affects the text in a [`TextView`](../text-view.md) and its subclasses (for example [`EditText`](../edit-text.md)); written on a container, it affects the child views that have `'inherit'` written.

## Value

One of the following strings:

| Value | Effect |
| --- | --- |
| `'gravity'` | Follows the horizontal part of the `TextView`'s [`gravity`](../text-view/gravity.md) |
| `'inherit'` | The same as the parent view's `textAlignment` |
| `'textStart'` | Toward the start side of this piece of text. Text written left to right, such as Chinese and English, is aligned left; text written right to left, such as Arabic and Hebrew, is aligned right |
| `'textEnd'` | Toward the end side of this piece of text, the opposite of `'textStart'` |
| `'center'` | Centered |
| `'viewStart'` | Toward the start side of the view: aligned left when the system language is written left to right and right when it is written right to left, whatever language the text itself is in |
| `'viewEnd'` | Toward the end side of the view, the opposite of `'viewStart'` |

- Readable: yes. What you read back is the name you wrote, and `'inherit'` also reads back as it is.
- Writable: yes. It can be written while the view is free.
- Default: `'gravity'`. This is so for all views, including views that show no text, such as `View` and `LinearLayout`.
- The default isn't `'inherit'`, so writing `textAlignment` on a container doesn't affect child views that haven't written it. To make a child view follow its container, write `'inherit'` on the child.
- The vertical position is still decided by `gravity`.
- The app doesn't need any other setting. When the system language is one written right to left, such as Arabic or Hebrew, the "start side" is the right side.

### Invalid values

Writing a name that isn't in the table: no exception is thrown, a warning that lists all the available names is printed to the console, and the value doesn't change. For example:

```
[Nacre] textAlignment has no value "justify"; expected one of: inherit / gravity / textStart / textEnd / center / viewStart / viewEnd, ignored
```

## Examples

```js
const title = new TextView();
title.text = 'Centered title';
title.layout = { width: 'matchParent' };
title.textAlignment = 'center';
console.log(title.textAlignment);
```

**Result**: The console prints `center`. After being put in an activity, `title` fills the width of its parent view and the text is centered horizontally within it.

```js
const form = new LinearLayout();
form.orientation = 'vertical';
form.textAlignment = 'viewEnd';
const amount = new TextView();
amount.text = '¥ 1,280.00';
amount.layout = { width: 'matchParent' };
amount.textAlignment = 'inherit';
form.addView(amount);
console.log(amount.textAlignment);
```

**Result**: The console prints `inherit`. After being put in an activity, `amount` follows `form` and aligns toward the end side of the view: on the right on a system whose language is written left to right.

## Corresponding Android API

`View.setTextAlignment(int)` and `getTextAlignment()`. `View.TEXT_ALIGNMENT_VIEW_START` is written `'viewStart'`, and the others likewise.

## See also

- [`TextView`: `gravity`](../text-view/gravity.md): which side the text sits on in the view; with `'gravity'`, it decides the horizontal direction
- [Enums](../enums.md): string values and what happens when you write something wrong
- [Units](../units.md#left-and-right-versus-start-and-end): how start and end convert in right-to-left languages
