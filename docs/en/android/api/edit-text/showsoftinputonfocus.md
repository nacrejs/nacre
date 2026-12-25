---
type: reference
native: "android.widget.TextView#setShowSoftInputOnFocus"
---

# `EditText`: `showSoftInputOnFocus` property

The **`showSoftInputOnFocus`** property indicates whether the keyboard at the bottom of the screen slides up when the text field takes focus.

## Value

A boolean.

- Readable: yes.
- Writable: yes. It can be written while the view is free.
- Default: `true`.
- `true`: the keyboard slides up when the field takes focus. Both the user tapping the text field and code calling [`focus()`](../view/focus.md) count.
- `false`: the field takes focus but the keyboard does not slide up. `focus()` still returns `true`. Use it when you replace the system keyboard with your own number pad or emoji panel.

### Invalid values

No error is thrown. The value is converted as a boolean: `0` becomes `false`.

## Examples

```js
application.addEventListener('activitycreate', (e) => {
  const amount = new EditText();
  amount.hint = 'Amount';
  amount.showSoftInputOnFocus = false;
  e.activity.contentView = amount;

  amount.addEventListener('focus', () => {
    console.log('Focused; the system keyboard does not slide up');
  });
});
```

**Effect**: When the user taps the text field, it takes focus, the console prints one line, and no keyboard slides up from the bottom of the screen. What is to be entered is written into `amount.text` by the app's own keys.

## Corresponding Android API

`TextView.setShowSoftInputOnFocus(boolean)` and `getShowSoftInputOnFocus()`. In Java, calling `requestFocus()` from code does not show the keyboard; here `focus()` shows the keyboard when this property is `true`.

## See also

- [`focus()`](../view/focus.md): take focus from code
- [Build a text field](../../guides/text-input.md#do-not-show-the-keyboard-on-focus)
