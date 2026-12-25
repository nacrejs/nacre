---
type: reference
native: "android.view.View#setFocusable"
---

# `View`: `focusable` property

The **`focusable`** property indicates whether a view can take focus, and in what ways. Focus indicates which view the user is operating: a text field that has focus receives the characters typed on the keyboard.

## Value

One of the following strings:

| Value | Effect |
| --- | --- |
| `'auto'` | Decided by the system: clickable views can take focus with a hardware keyboard and the arrow keys, but not by a finger tap. The default for most views |
| `'notFocusable'` | Cannot take focus |
| `'focusable'` | Can take focus with a hardware keyboard and the arrow keys, but not by a finger tap |
| `'focusableInTouchMode'` | Can also take focus by a finger tap. The default of [`EditText`](../edit-text.md) |

- Readable: yes. What you read back is the value you wrote.
- Writable: yes. It can be written while the view is free.
- Default: `'auto'`. `EditText` is `'focusableInTouchMode'`, so the user can focus a text field by tapping it.
- While the user operates the screen with a finger, the window is in touch mode. Then only views that are `'focusableInTouchMode'` can take focus: the user taps them, or code calls [`focus()`](focus.md). With the other three values, `focus()` returns `false`.
- When [`isTextSelectable`](../text-view/istextselectable.md), inherited from `TextView`, is set to `true`, the system also changes whether the view can take focus. If `focusable` has been written, `focusable` wins.
- Only JS changes it, and there is no change event.

### Invalid values

Writing a name that is not in the table: no exception is thrown, a warning is printed to the console, and `focusable` keeps its previous value.

```
[Nacre] focusable has no value "yes"; expected one of: auto / notFocusable / focusable / focusableInTouchMode, ignored
```

## Examples

### Let a piece of text take focus

```js
const label = new TextView();
label.text = 'Text that can take focus';
label.focusable = 'focusableInTouchMode';
```

**Effect**: Once it is in an activity, `label.focus()` returns `true`. With the default `'auto'` it returns `false`.

### Keep a text field from taking focus

```js
const field = new EditText();
console.log(field.focusable);
field.focusable = 'notFocusable';
console.log(field.focusable);
```

**Result**: The console prints `focusableInTouchMode` first, then `notFocusable`. Once it is in an activity, `field.focus()` returns `false` and the keyboard does not slide up for it.

## Corresponding Android API

Java's two switches `setFocusable(int)` and `setFocusableInTouchMode(boolean)` are combined into one property, and the four values are the four states the two switches can form:

| Java | JS |
| --- | --- |
| `setFocusable(View.FOCUSABLE_AUTO)` | `'auto'` |
| `setFocusable(View.NOT_FOCUSABLE)` | `'notFocusable'` |
| `setFocusable(View.FOCUSABLE)`, `setFocusableInTouchMode(false)` | `'focusable'` |
| `setFocusableInTouchMode(true)` | `'focusableInTouchMode'` |

## See also

- [`focus()`](focus.md): take focus from code
- [`isFocused`](isfocused.md): whether the view has focus now
- [Enums](../enums.md): the rules for writing values as strings
