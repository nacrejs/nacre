---
type: reference
native: android.view.inputmethod.EditorInfo
---

# `EditorInfo`

**`EditorInfo`** provides IME action constants for [`TextView.imeOptions`](text-view.md) and [`EditText`](edit-text.md). Pressing the action key dispatches an [`EditorActionEvent`](editor-action-event.md).

**Inheritance**: none.

## Constructor

Cannot be constructed with `new`. `new EditorInfo()` throws `TypeError`.

## Static properties

| Constant | Description |
| --- | --- |
| `EditorInfo.IME_ACTION_UNSPECIFIED` | No specific action requested |
| `EditorInfo.IME_ACTION_NONE` | No action |
| `EditorInfo.IME_ACTION_GO` | "Go" action |
| `EditorInfo.IME_ACTION_SEARCH` | "Search" action |
| `EditorInfo.IME_ACTION_SEND` | "Send" action |
| `EditorInfo.IME_ACTION_NEXT` | "Next" action |
| `EditorInfo.IME_ACTION_DONE` | "Done" action |
| `EditorInfo.IME_ACTION_PREVIOUS` | "Previous" action |

## Examples

```js
const edit = new EditText(activity);
edit.imeOptions = EditorInfo.IME_ACTION_SEARCH;
edit.setSingleLine(true);
```

## Corresponding Android API

`android.view.inputmethod.EditorInfo`.

## See also

- [`EditText`](edit-text.md)
- [`TextView`](text-view.md)
- [`EditorActionEvent`](editor-action-event.md)
- [`InputType`](input-type.md)
