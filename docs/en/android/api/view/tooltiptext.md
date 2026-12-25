---
type: reference
native: "android.view.View#setTooltipText"
---

# `View`: `tooltipText` property

The **`tooltipText`** property is a line of hint text: when the user long-presses the view, or points at it with a mouse, the system shows this line next to it. When the view has no name ([`contentDescription`](contentdescription.md)), the screen reader (TalkBack) reads this line.

## Value

A string, or `null`.

- Readable: yes. What you read back is the value you wrote.
- Writable: yes. It can be written while the view is free; when the view is put in an activity, it is handed to the system.
- Default: `null`, no hint.
- The screen reader says it last, after a short pause.

### Invalid values

It doesn't report an error. The value is converted to a string with `String()`, and `null` and `undefined` give `null`.

## Examples

```js
const share = new ImageView();
share.layout = { width: 48, height: 48 };
share.tooltipText = 'Share';
console.log(share.tooltipText);
```

**Result**: The console prints `Share`. After it is put in an activity, long-pressing the icon shows "Share" next to it.

## Corresponding Android API

`View.setTooltipText(CharSequence)` and `getTooltipText()`.

## See also

- [`contentDescription`](contentdescription.md): the name the screen reader reads
