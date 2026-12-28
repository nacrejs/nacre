---
type: reference
native: android.widget.TextView.OnEditorActionListener
---

# `EditorActionEvent`

**`EditorActionEvent`** is the event object for the `editoraction` event on [`TextView`](text-view.md) and [`EditText`](edit-text.md). Dispatched **synchronously** when the IME action key is pressed; calling `event.preventDefault()` makes `OnEditorActionListener.onEditorAction` return `true` to indicate the action was handled.

**Inheritance**: [`Event`](event.md) → `EditorActionEvent`

## Constructor

```js
new EditorActionEvent(type, init?)
```

- `type`: event type name (for example `'editoraction'`).
- `init`: optional init dictionary accepting `EventInit` fields and `action` (default `'unspecified'`).

## Instance properties

Also inherits [`Event`](event.md) properties.

| Property | Description |
| --- | --- |
| `action` <small>read-only</small> | Action name: `'done'`, `'go'`, `'next'`, `'none'`, `'previous'`, `'search'`, `'send'`, or `'unspecified'` |

## Examples

```js
edit.addEventListener('editoraction', (e) => {
  if (e.action === 'search') {
    e.preventDefault();
    activity.hideSoftInput(edit);
  }
});
```

## Corresponding Android API

`android.widget.TextView.OnEditorActionListener` and `android.view.inputmethod.EditorInfo`.

## See also

- [`EditText`](edit-text.md)
- [`TextView`](text-view.md)
- [`EditorInfo`](editor-info.md)
- [`InputEvent`](input-event.md)
- [`Event`](event.md)
