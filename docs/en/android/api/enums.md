---
type: concept
---

# Enums

An **enum** is a value that can only be chosen from a fixed set, such as a `LinearLayout`'s orientation being only horizontal or vertical. Java represents such values with integer constants (`LinearLayout.VERTICAL`); in Nacre they are written as strings (`'vertical'`).

```js
const column = new LinearLayout();
column.orientation = 'vertical';
console.log(column.orientation);
```

**Result**: The console prints `vertical`.

Which values each enum property and parameter accepts, and what each does, is written on its own member page. This page covers the rules common to all enums.

## Value names

A value's name comes from the Java constant's name: remove the prefix that indicates the category, join the remaining words, and lowercase the first letter.

| Java constant | JS value |
| --- | --- |
| `LinearLayout.VERTICAL` | `'vertical'` |
| `View.TEXT_ALIGNMENT_VIEW_START` | `'viewStart'` |
| `ImageView.ScaleType.FIT_CENTER` | `'fitCenter'` |
| `ViewGroup.LayoutParams.WRAP_CONTENT` | `'wrapContent'` |
| `TextUtils.TruncateAt.END` | `'end'` |

Names are case-sensitive. `'Vertical'` and `'VERTICAL'` are both wrong.

## What happens when you write something wrong

How a mistake is handled depends on where the value is written.

### Properties: a warning is printed and the value doesn't change

Writing an unrecognized name to an enum property doesn't throw. The console prints a warning that lists all available names, and the property keeps its previous value:

```js
const column = new LinearLayout();
column.orientation = 'vertical';
// @ts-expect-error Misspelled orientation
column.orientation = 'diagonal';
console.log(column.orientation);
```

**Result**

- The console first prints the warning: `[Nacre] orientation has no value "diagonal"; expected one of: horizontal / vertical, ignored`.
- Then it prints `vertical`.

A mistake written while the view is free also prints the warning on the spot, without waiting for it to be put in an activity.

### Method arguments, options, constructor arguments: `TypeError` is thrown

An unrecognized name in a method's argument, a member of an options object, or a constructor's argument throws `TypeError`, and the error lists all available names. For a method that returns a `Promise`, the `Promise` is rejected with this `TypeError`:

```js
try {
  // @ts-expect-error Misspelled allocator
  await AImageDecoder.decodeBitmap('images/logo.png', { allocator: 'gpu' });
} catch (err) {
  console.log(String(err));
}
```

**Result**: The console prints `TypeError: allocator has no value "gpu"; expected one of: default / software / sharedMemory / hardware`.

### Why there are two behaviors

Properties are often written together in one large block of configuration, and a misspelled name affects only that one item while the rest take effect as usual, so the interface is still visible. When a method argument is wrong, this call can't be carried out, so it throws to let the caller know.

## Catching mistakes while you write code

After installing `@nacrejs/types`, every enum is a union type of strings. The editor lists the available names and reports an error on the line when you write one wrong:

```js
const label = new TextView();
label.textAlignment = 'center';
```

**Effect**: In the editor, when you type `label.textAlignment = '`, the suggestions list `'inherit'`, `'gravity'`, `'textStart'`, `'textEnd'`, `'center'`, `'viewStart'`, `'viewEnd'`.

## Choosing several at once: an array of strings

Several flags combined with `|` in Java are written as an array of strings:

```js
const label = new TextView();
label.gravity = ['centerHorizontal', 'bottom'];
console.log(label.gravity.join(', '));
```

**Result**: The console prints `centerHorizontal, bottom`. The text is horizontally centered in the view and sits against the bottom edge.

- What you read back is a frozen copy of the array you wrote, in the same order. Changing the original array after writing doesn't change the property.
- An empty array means none is chosen.
- If one name in the array isn't recognized, the whole assignment has no effect and a warning is printed.
- A value that isn't an array (for example just the string `'bottom'`) throws `TypeError`.

## "None" is written as `null`

Where Java uses a special constant to mean "not set", JS uses `null`. For example, to show no ellipsis when text doesn't fit, write `null` to [`ellipsize`](text-view/ellipsize.md), not some name called `'none'`. Properties that can be `null` are noted on their member pages.

## Comparison with Android's native style

| Java | JS |
| --- | --- |
| `layout.setOrientation(LinearLayout.VERTICAL)` | `layout.orientation = 'vertical'` |
| `tv.setGravity(Gravity.CENTER_HORIZONTAL \| Gravity.BOTTOM)` | `tv.gravity = ['centerHorizontal', 'bottom']` |
| `tv.setEllipsize(TextUtils.TruncateAt.END)` | `tv.ellipsize = 'end'` |
| `tv.setEllipsize(null)` | `tv.ellipsize = null` |
| `layout.getOrientation() == LinearLayout.VERTICAL` | `layout.orientation === 'vertical'` |

## See also

- [How the runtime works](how-it-works.md#what-happens-when-you-write-something-wrong): other cases of writing something wrong
- [Native classes](native-classes.md): how class and member names come about
