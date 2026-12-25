---
type: reference
native: "android.view.View.OnFocusChangeListener#onFocusChange"
---

# `View`: `focus` event

The **`focus`** event fires after a view takes focus.

## Syntax

```
view.addEventListener('focus', (event) => { })
```

## Event object

[`Event`](../event.md). `type` is `'focus'` and `target` is the view that took focus. It cannot be canceled and carries no other fields.

## When it fires

- After the user taps a text field and it takes focus.
- After code calls [`focus()`](focus.md) and it returns `true`.
- It does not fire on the spot of taking focus: listeners run only after the currently running code has finished. When a listener runs, [`isFocused`](isfocused.md) is already `true`.
- It fires only for the view that took focus, not for its parent view.
- Listeners can be added while the view is free, and start receiving the event once it is in an activity.

## Examples

```js
const box = new GradientDrawable();
box.color = '#f2f3f5';
box.cornerRadius = 8;

const field = new EditText();
field.background = box;
field.addEventListener('focus', () => {
  box.strokeWidth = 2;
  box.strokeColor = '#3366cc';
});
field.addEventListener('blur', () => {
  box.strokeWidth = 0;
});
```

**Effect**: Once the field is in an activity, a 2 dp blue border appears around the text field when it takes focus, and disappears when it loses focus.

## Corresponding Android API

`onFocusChange(v, hasFocus)` of the `OnFocusChangeListener` installed with `View.setOnFocusChangeListener()`: when `hasFocus` is `true`, `focus` fires here; when it is `false`, [`blur`](blur-event.md) fires.

## See also

- [`blur`](blur-event.md): losing focus
- [`isFocused`](isfocused.md): whether the view has focus now
- [`focus()`](focus.md): take focus from code
