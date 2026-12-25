---
type: reference
native: "android.view.View#clearFocus"
---

# `View`: `blur()` method

The **`blur()`** method makes the view release focus. When the focus released is that of a [text field](../edit-text.md), the keyboard hides.

## Syntax

```
blur()
```

### Parameters

None.

### Return value

None (`undefined`).

### Exceptions

**`DOMException`**

Called while the view is free, it throws `InvalidStateError`: `Failed to execute 'blur': the view is not attached to an activity`.

## Description

- If the view itself has focus, or a view inside it has focus, that focus is released. If neither has focus, nothing happens.
- Read [`isFocused`](isfocused.md) right after the call, and it is `false`.
- The [`blur`](blur-event.md) event does not fire on the spot of the call: listeners run only after `blur()` has returned and the currently running code has finished.
- When the view that releases focus is an `EditText`, the keyboard hides.
- When the user has attached a hardware keyboard and pressed the arrow keys, the window is not in touch mode. After the system releases focus then, it hands focus to the first view from the top that can take focus, which may be the same text field again.

## Examples

### Tap blank space to hide the keyboard

```js
application.addEventListener('activitycreate', (e) => {
  const root = new LinearLayout();
  root.orientation = 'vertical';
  const field = new EditText();
  field.hint = 'Notes';
  root.addView(field);
  root.addEventListener('click', () => {
    field.blur();
  });
  e.activity.contentView = root;
});
```

**Effect**: When the user taps blank space outside the text field, the text field loses focus and the keyboard hides.

## Corresponding Android API

`View.clearFocus()`. When the focus released is that of a text field, the keyboard is also hidden here, with no need to call `InputMethodManager.hideSoftInputFromWindow()` separately.

## See also

- [`focus()`](focus.md): take focus
- [`blur`](blur-event.md): the event for losing focus
- [Build a text field](../../guides/text-input.md#take-focus-and-hide-the-keyboard-from-code)
