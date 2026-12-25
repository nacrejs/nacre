---
type: reference
native: "android.text.InputFilter#filter"
---

# `EditText`: `beforeinput` event

The **`beforeinput`** event fires before the user's input changes the content of the text field: typing, deleting, pasting. If a listener calls `preventDefault()`, the change is not made.

## Syntax

```
field.addEventListener('beforeinput', (event) => { })
```

## Event object

[`BeforeInputEvent`](../before-input-event.md). `type` is `'beforeinput'` and `target` is this text field. It also carries four read-only fields that say which part will be replaced with what:

| Field | Type | Meaning |
| --- | --- | --- |
| [`start`](../before-input-event/start.md) | integer | Where the part to be replaced starts, an index in UTF-16 code units |
| [`end`](../before-input-event/end.md) | integer | Where the part to be replaced ends, not including this position. Equal to `start` for an insertion |
| [`data`](../before-input-event/data.md) | string | The text to put in its place. `''` for a deletion |
| [`isComposing`](../before-input-event/iscomposing.md) | boolean | Whether the input method is composing text |

The content after the change is `field.text.slice(0, start) + data + field.text.slice(end)`.

It is cancelable: `cancelable` is `true`. While the input method is composing text (`isComposing` is `true`), `cancelable` is `false` and calling `preventDefault()` has no effect.

What several kinds of changes look like:

| What the user did | `start`, `end` | `data` |
| --- | --- | --- |
| Typed one character at the cursor | Both the position of the cursor | The character typed |
| Selected a range and pressed the delete key | The selected range | `''` |
| Pasted | The selected range; the position of the cursor for both when nothing is selected | The whole pasted content |

## When it fires

- It fires on the spot, before each change by the user. While the listener runs, the content has not changed yet, so reading `field.text` returns the content before the change. The system decides whether to make the change only after all listeners have run.
- When the user types one character at a time, it fires once per character. On a Pixel 6 (Android 17) typing pinyin with Gboard, the pinyin stays in the keyboard's own candidate bar, and the characters are put into the text field all at once after they are picked. It fires only once then, `data` is the characters picked, and `isComposing` is `false`.
- If a listener calls `preventDefault()`, the change is not made and the content stays the same. This applies to deletions too. When the same event has several listeners, the change is not made as soon as one of them has called it.
- Writing [`text`](text.md) from code does not fire it.
- It fires before [`maxLength`](maxlength.md) truncates: `data` is all the text the user wants to enter. If no listener cancels, it is then truncated according to `maxLength`.
- Writing `text` or [`selection`](selection.md) from code inside a listener takes effect only after this change has been made.
- Listeners can be added while the view is free, and start receiving the event once it is in an activity.

## Examples

### Allow only digits

```js
const field = new EditText();
field.addEventListener('beforeinput', (e) => {
  if (/[^0-9]/.test(e.data)) {
    e.preventDefault();
  }
});
```

**Effect**: Once the field is in an activity, digits the user types go in as usual and letters do nothing. Deleting works as usual, because `data` is the empty string for a deletion. When text containing letters is pasted, none of it goes in.

### See what a change changed

```js
const field = new EditText();
field.addEventListener('beforeinput', (e) => {
  console.log(e.start, e.end, JSON.stringify(e.data), field.text.length);
});
```

**Effect**: Once the field is in an activity, typing `ab` in an empty text field makes the console print `0 0 "a" 0` and then `1 1 "b" 1`. Selecting both characters and pressing the delete key prints `0 2 "" 2`.

## Corresponding Android API

There is no one-to-one Java method. The closest is an `InputFilter` installed with `TextView.setFilters()`: its `filter()` is called before each change, the parameters `dstart` and `dend` correspond to `start` and `end`, and the part of `source` that goes in corresponds to `data`. Returning the original part and leaving the content unchanged corresponds to `preventDefault()` here. Composition corresponds to the `Spanned.SPAN_COMPOSING` mark.

## See also

- [`BeforeInputEvent`](../before-input-event.md): the event object
- [`input`](input-event.md): after the user has made the change
- [`maxLength`](maxlength.md): limit the length
- [Build a text field](../../guides/text-input.md#allow-only-certain-characters)
