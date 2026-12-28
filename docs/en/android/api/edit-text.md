---
type: reference
native: android.widget.EditText
---

# `EditText`

**`EditText`** is an editable text input view extending [`TextView`](text-view.md), used with [`InputType`](input-type.md), [`EditorInfo`](editor-info.md), [`Activity.showSoftInput()`](activity.md) / [`Activity.hideSoftInput()`](activity.md), and the `input` and `editoraction` events.

**Inheritance**: [`EventTarget`](event-target.md) → [`View`](view.md) → [`TextView`](text-view.md) → `EditText`

See [Creating a text input](../guides/text-input.md) for form, keyboard, focus, and soft input examples.

## Constructor

```js
new EditText(activity)
```

- `activity`: an [`Activity`](activity.md) instance.

## Instance properties

Also inherits all [`TextView`](text-view.md) properties (such as `text`, `hint`, `inputType`, `imeOptions`, `selectionStart`, `selectionEnd`) and [`View`](view.md) properties (such as `isFocusableInTouchMode`, `layoutParams`, `background`).

| Property | Description |
| --- | --- |
| `maxLength` | Maximum character limit or `null` for unlimited (negative throws `RangeError`) |
| `isCursorVisible` | Whether the cursor is visible |
| `showSoftInputOnFocus` | Whether soft input opens automatically on focus |
| `selection` | Frozen `{ start, end }` object; negative or `start > end` throws `RangeError`, values past text length clamp to the end |
| `imeHintLocales` | Frozen array of BCP 47 language tags hinted to the IME, or `null` |

## Instance methods

Also inherits [`TextView`](text-view.md) and [`View`](view.md) methods (such as `requestFocus()` and `clearFocus()`).

| Method | Description |
| --- | --- |
| `selectAll()` | Selects all text |
| `setSelection(index)` | Moves the cursor to `index` |
| `setSelection(start, stop)` | Selects the range `[start, stop)` |

## Events

Inherits `input` and `editoraction` from [`TextView`](text-view.md) as well as [`View`](view.md) events (`focus`, `blur`, etc.):

| Event | Event class | When dispatched |
| --- | --- | --- |
| `input` | [`InputEvent`](input-event.md) | Dispatched **synchronously** after text changes (including programmatic `text` writes via `TextWatcher`) |
| `editoraction` | [`EditorActionEvent`](editor-action-event.md) | Dispatched **synchronously** when an IME action key is pressed; call `event.preventDefault()` to cancel default handling |
| `focus` / `blur` | [`Event`](event.md) | When focus is gained or lost |

## Examples

```js
const edit = new EditText(activity);
edit.hint = 'Search';
edit.inputType = InputType.TYPE_CLASS_TEXT | InputType.TYPE_TEXT_FLAG_CAP_WORDS;
edit.imeOptions = EditorInfo.IME_ACTION_SEARCH;
edit.setSingleLine(true);

edit.addEventListener('input', (e) => {
  console.log('text:', e.text);
});
edit.addEventListener('editoraction', (e) => {
  if (e.action === 'search') {
    e.preventDefault();
    activity.hideSoftInput(edit);
  }
});
```

## Corresponding Android API

`android.widget.EditText`.

## See also

- [`TextView`](text-view.md)
- [`InputType`](input-type.md)
- [`EditorInfo`](editor-info.md)
- [`InputEvent`](input-event.md)
- [`EditorActionEvent`](editor-action-event.md)
- [Creating a text input](../guides/text-input.md)
