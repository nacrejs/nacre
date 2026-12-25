---
type: reference
native: "android.view.View#setLayoutDirection"
---

# `View`: `layoutDirection` property

The **`layoutDirection`** property says which direction the view lays out in: left to right, or right to left. In languages written right to left, such as Arabic and Hebrew, the whole interface is laid out right to left too.

## Value

One of the strings below:

| Value | Effect |
| --- | --- |
| `'inherit'` | The same as the parent view. The topmost view follows the system language |
| `'ltr'` | Left to right, whatever the parent view and the system language |
| `'rtl'` | Right to left, whatever the parent view and the system language |
| `'locale'` | Follows the system language: right to left for languages written right to left, left to right for the rest. The parent view doesn't matter |

- Readable: yes. What you read back is the name you wrote; `'inherit'` and `'locale'` also read back as is, not as the computed direction.
- Writable: yes. It can be written while the view is free, and takes effect once the view is put in an activity.
- Default: `'inherit'`.
- Only JS changes it, so there is no change event.

The direction decides these things:

- The order of the children in a horizontal [`LinearLayout`](../linear-layout.md): right to left, the first child is at the far right.
- A view that has written `'ltr'` doesn't follow its parent's `'rtl'`; one that has written `'inherit'` follows its parent.
- Which side is start and which is end: [`paddingStart`](paddingstart.md), [`paddingEnd`](paddingend.md), and the margins and `gravity` in [`layout`](layout.md). Right to left, start is the right side.
- `'viewStart'` and `'viewEnd'` of [`textAlignment`](textalignment.md).
- A `Drawable` whose [`isAutoMirrored`](../bitmap-drawable/isautomirrored.md) is `true` is drawn flipped left to right.

Which side a run of text starts from is decided by [`textDirection`](textdirection.md).

### Invalid values

It doesn't throw. The console prints a warning listing all the available names, and the value doesn't change:

```
[Nacre] layoutDirection has no value "right"; expected one of: ltr / rtl / inherit / locale, ignored
```

## Examples

```js
const row = new LinearLayout();
const first = new TextView();
first.text = 'One';
const second = new TextView();
second.text = 'Two';
row.addView(first);
row.addView(second);
row.layoutDirection = 'rtl';
console.log(row.layoutDirection);
```

**Result**: The console prints `rtl`. After `row` is put in an activity, "One" is at the far right and "Two" is to its left.

```js
const page = new LinearLayout();
page.orientation = 'vertical';
page.layoutDirection = 'rtl';
const phone = new LinearLayout();
phone.layoutDirection = 'ltr';
const code = new TextView();
code.text = '+86';
const digits = new TextView();
digits.text = '138 0000 0000';
phone.addView(code);
phone.addView(digits);
page.addView(phone);
```

**Effect**: After `page` is put in an activity, the `phone` row doesn't follow `page`'s `'rtl'` and is still left to right: `+86` on the left, the number on the right. Rows added to `page` later that haven't written `layoutDirection` are laid out right to left.

## Corresponding Android API

`View.setLayoutDirection(int)`. `View.LAYOUT_DIRECTION_RTL` is written `'rtl'`, and the others likewise. Java's `getLayoutDirection()` reads the computed direction, which is only ever left to right or right to left; here, the value you wrote is read back.

## See also

- [`textDirection`](textdirection.md): which direction a run of text goes in
- [`textAlignment`](textalignment.md): which side of a line the text sits on
- [Units](../units.md#left-and-right-versus-start-and-end): start and end
- [`BitmapDrawable`: `isAutoMirrored`](../bitmap-drawable/isautomirrored.md): flip an image when laying out right to left
