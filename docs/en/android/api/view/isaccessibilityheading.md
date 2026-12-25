---
type: reference
native: "android.view.View#setAccessibilityHeading"
---

# `View`: `isAccessibilityHeading` property

The **`isAccessibilityHeading`** property marks a view as a **heading**. A user with a screen reader (TalkBack) can jump from one heading directly to the next, to quickly find the sections of the activity.

## Value

A boolean.

- Readable: yes.
- Writable: yes. It can be written while the view is free; when the view is put in an activity, it is handed to the system.
- Default: `false`.
- `true`: is a heading. `false`: is not.

### Invalid values

It doesn't report an error. The value is converted as truthy or falsy: `1` gives `true`, `0` gives `false`, and the string `'false'` is not an empty string and gives `true`.

## Examples

```js
const section = new TextView();
section.text = 'My account';
section.textSize = 20;
section.isAccessibilityHeading = true;
console.log(section.isAccessibilityHeading);
```

**Result**: The console prints `true`.

## Corresponding Android API

`View.setAccessibilityHeading(boolean)` and `isAccessibilityHeading()`.

## See also

- [Make the screen reader read your interface correctly](../../guides/accessibility.md)
