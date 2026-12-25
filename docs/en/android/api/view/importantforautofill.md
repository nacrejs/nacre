---
type: reference
native: "android.view.View#setImportantForAutofill"
---

# `View`: `importantForAutofill` property

The **`importantForAutofill`** property says whether the autofill service looks at this view, and whether it looks at the views inside it. On a text field the service doesn't look at, it offers no suggestions and doesn't remember the content.

An autofill service is a program the user picks in the system settings, such as a password manager; see [`AutofillManager`](../autofill-manager.md).

## Value

One of the strings below:

| Value | Effect |
| --- | --- |
| `'auto'` | The system decides: the service looks at text fields, and not at views that hold no content themselves, such as layout containers. The views inside it decide for themselves |
| `'yes'` | The service looks at this view. The views inside it decide for themselves |
| `'no'` | The service doesn't look at this view. The views inside it decide for themselves |
| `'yesExcludeDescendants'` | The service looks at this view, and at none of the views inside it |
| `'noExcludeDescendants'` | The service doesn't look at this view, nor at any of the views inside it |

- Readable: yes. What you read back is always the value you wrote.
- Writable: yes. It can be written while the view is free; when the view is put in an activity, it is handed to the system.
- Default: `'auto'`.
- Write `'no'` on text fields that should be neither filled nor remembered: a search field, a verification code, a chat input. For a whole block of content unrelated to the form, write `'noExcludeDescendants'` on its container.

### Invalid values

It doesn't throw. The console prints a warning listing all the available names, and the value doesn't change:

```
[Nacre] importantForAutofill has no value "never"; expected one of: auto / yes / no / yesExcludeDescendants / noExcludeDescendants, ignored
```

## Examples

```js
const search = new EditText();
search.hint = 'Search';
search.importantForAutofill = 'no';
console.log(search.importantForAutofill, new LinearLayout().importantForAutofill);
```

**Result**: The console prints `no auto`. Once put in an activity, the service offers no suggestions on the search field.

```js
const chat = new LinearLayout();
chat.orientation = 'vertical';
chat.importantForAutofill = 'noExcludeDescendants';
const message = new EditText();
chat.addView(message);
```

**Effect**: Once put in an activity, the service looks neither at `chat` nor at the `message` inside it.

## Corresponding Android API

`View.setImportantForAutofill(int)` and `getImportantForAutofill()`. `View.IMPORTANT_FOR_AUTOFILL_NO_EXCLUDE_DESCENDANTS` is written `'noExcludeDescendants'`, and the others likewise.

## See also

- [`autofillHints`](autofillhints.md): what this view holds
- [`AutofillManager`](../autofill-manager.md)
- [`importantForAccessibility`](importantforaccessibility.md): whether the screen reader stops on this view
