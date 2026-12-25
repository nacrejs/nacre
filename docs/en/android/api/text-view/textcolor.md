---
type: reference
native: "android.widget.TextView#setTextColor"
---

# `TextView`: `textColor` property

The **`textColor`** property is the color of the text.

## Value

A [color](../colors.md) string: `'#rgb'`, `'#rrggbb'`, `'#rrggbbaa'`, `'rgb()'`, `'rgba()'`, `'transparent'` and so on.

- Readable: yes. What you read back is the string you wrote, with case and spaces unchanged: write `'#369'` and read back `'#369'`.
- Writable: yes. It can be written while the view is free.
- Default: `'#000000de'`, black at about 87% opacity.
- A color is a fixed value: it doesn't change with the system's dark mode, and it doesn't automatically get lighter when the view is disabled ([`isEnabled`](../view/isenabled.md) is `false`). To change the color with dark mode, write it again in the activity's [`configurationchange`](../activity/configurationchange-event.md) event.

### Invalid values

Not a valid color: no exception is thrown, a warning is printed to the console, and the value doesn't change. For example:

```
[Nacre] textColor: "nope" is not a valid color, ignored
```

A color name (`'red'`), `null` and an empty string are also invalid and are handled the same way.

## Examples

```js
const label = new TextView();
label.text = 'Secondary note';
label.textColor = '#666666';
console.log(label.textColor);
```

**Result**: The console prints `#666666`. After being put in an activity, the text is gray.

```js
const hint = new TextView();
hint.textColor = '#336699';
hint.textColor = 'red';
console.log(hint.textColor);
```

**Result**: The console first prints the warning `[Nacre] textColor: "red" is not a valid color, ignored`, then `#336699`.

## Corresponding Android API

`TextView.setTextColor(int)` and `getCurrentTextColor()`. In JS a color is a string, and you read back the string you wrote, not a Java integer.

## See also

- [Colors](../colors.md): how to write a color and what happens when it is invalid
- [`highlightColor`](highlightcolor.md): the color under selected text
- [`textShadow`](textshadow.md): the shadow of the text
