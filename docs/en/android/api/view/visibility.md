---
type: reference
native: "android.view.View#setVisibility"
---

# `View`: `visibility` property

The **`visibility`** property says whether the view is shown, and whether it still takes up its place in the layout when it isn't.

## Value

One of the strings below:

| Value | Effect |
| --- | --- |
| `'visible'` | Shown |
| `'invisible'` | Not drawn, but still takes up its place in the layout |
| `'gone'` | Not drawn and takes up no place: the parent lays out as if it didn't exist |

- Readable: yes.
- Writable: yes. It can be written while the view is free.
- Default: `'visible'`.
- A hidden view is still in the tree; `parent` and `children` don't change, and the listeners are still there. Changing back to `'visible'` shows it again.

### Invalid values

It doesn't throw. The console prints a warning listing all the available names, and the value doesn't change:

```
[Nacre] visibility has no value "hidden"; expected one of: visible / invisible / gone, ignored
```

Java's integer constants are also invalid: writing `0` gives a warning beginning `visibility has no value "0"`.

## Examples

```js
const banner = new TextView();
banner.text = 'Network unavailable';
banner.visibility = 'gone';
console.log(banner.visibility);
```

**Result**: The console prints `gone`. After it is put in an activity, `banner` isn't shown, and the views below move up to fill its place.

```js
const spinner = new View();
spinner.visibility = 'invisible';
```

**Effect**: `spinner` isn't shown, but its place is left empty, and other views don't move over.

## Corresponding Android API

`View.setVisibility(int)` and `getVisibility()`. `View.GONE` is written `'gone'`, and the others likewise.

## See also

- [`alpha`](alpha.md): change only the opacity
- [Enums](../enums.md): the string values and how invalid values are handled
