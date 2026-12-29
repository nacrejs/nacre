---
type: reference
native: android.text.TextWatcher
---

# `InputEvent`

**`InputEvent`** is the event object for the `input` event on [`TextView`](text-view.md) and [`EditText`](edit-text.md), dispatched **synchronously** from `TextWatcher.afterTextChanged()` (not cancelable).

**Inheritance**: [`Event`](event.md) → `InputEvent`

## Constructor

```js
new InputEvent(type, init?)
```

- `type`: event type name (for example `'input'`).
- `init`: optional init dictionary accepting `EventInit` fields and `text` (default `''`).

## Instance properties

Also inherits [`Event`](event.md) properties.

| Property | Description |
| --- | --- |
| `text` <small>read-only</small> | Current text string after the change |

## Examples

```js
edit.addEventListener('input', (e) => {
  console.log(e instanceof InputEvent, e.text);
});
```

## Corresponding Android API

`android.text.TextWatcher#afterTextChanged`.

## See also

- [`EditText`](edit-text.md)
- [`TextView`](text-view.md)
- [`EditorActionEvent`](editor-action-event.md)
- [`Event`](event.md)
