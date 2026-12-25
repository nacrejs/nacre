---
type: reference
native: "android.widget.TextView.OnEditorActionListener#onEditorAction"
---

# `EditText`: `imeaction` event

The **`imeaction`** event fires when the user presses the action key on the keyboard (such as Search or Done), or the Enter key of a hardware keyboard. If a listener calls `preventDefault()`, the system does not perform the default action of the key.

## Syntax

```
field.addEventListener('imeaction', (event) => { })
```

## Event object

[`ImeActionEvent`](../ime-action-event.md). `type` is `'imeaction'` and `target` is this text field. It also carries one read-only field:

| Field | Type | Meaning |
| --- | --- | --- |
| [`action`](../ime-action-event/action.md) | string | The action the system reported, one of the values of [`imeAction`](imeaction.md) |

What `action` is:

| What was pressed | `action` |
| --- | --- |
| The action key on the on-screen keyboard | The action of that key, which is the `imeAction` of the text field, such as `'search'` |
| The Enter key of a hardware keyboard, multiline text field | `'unspecified'` |
| The Enter key of a hardware keyboard, single-line text field | The `imeAction` of the text field |

It is cancelable: `cancelable` is `true`.

## When it fires

- It fires on the spot when the user presses the action key or the Enter key. The system decides whether to perform the default action only after all listeners have run.
- It fires once per press; key down and key up do not each fire it.
- When no listener calls `preventDefault()`, the system performs the default action: on a multiline text field a line break is inserted; on a single-line text field it acts according to `imeAction`, for example `'next'` moves focus to the next view that can take focus and `'done'` hides the keyboard. For each action see [`imeAction`](imeaction.md).
- If `preventDefault()` is called: no line break is inserted, focus does not move, and the keyboard does not hide. Whatever needs to be done is done by the listener itself.
- Listeners can be added while the view is free, and start receiving the event once it is in an activity.

## Examples

### Search and hide the keyboard on Search

```js
const search = new EditText();
search.isMultiline = false;
search.imeAction = 'search';
search.addEventListener('imeaction', (e) => {
  e.preventDefault();
  search.blur();
  console.log('Search: ' + search.text);
});
```

**Effect**: Once the field is in an activity, when the user presses the Search key on the keyboard, the keyboard hides and the console prints `Search: ` followed by the content of the field.

### Keep Enter from inserting a line break in a multiline text field

```js
const note = new EditText();
note.addEventListener('imeaction', (e) => {
  console.log(e.action);
  e.preventDefault();
});
```

**Effect**: Once the field is in an activity, when the user presses the Enter key of a hardware keyboard, the console prints `unspecified` and no line break appears in the content.

## Corresponding Android API

`onEditorAction(v, actionId, event)` of the `OnEditorActionListener` installed with `TextView.setOnEditorActionListener()`. `actionId` is `action`, converted from `EditorInfo.IME_ACTION_*` to a string. A Java callback returns `true` to mean it handled the action; here that is written as calling `preventDefault()`.

## See also

- [`imeAction`](imeaction.md): which action key it is
- [`ImeActionEvent`](../ime-action-event.md): the event object
- [Build a text field](../../guides/text-input.md#the-action-key-on-the-keyboard)
