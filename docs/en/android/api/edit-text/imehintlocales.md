---
type: reference
native: "android.widget.TextView#setImeHintLocales"
---

# `EditText`: `imeHintLocales` property

The **`imeHintLocales`** property is the languages the keyboard should offer for this text field, in order of preference, each written as a BCP 47 language tag (`'fr-FR'`, `'ja'`).

It is a hint to the input method. The input method is the program in the system that handles typing; it may switch the keyboard's language accordingly, or ignore the hint.

## Value

An array of strings, or `null`.

- Readable: yes. What you read back is the tags you wrote, as a frozen copy: changing the original array afterwards doesn't affect it. To change it, write the whole value again.
- Writable: yes. It can be written while the view is free.
- Default: `null`, no hint; the input method decides on its own. Writing `null` back does the same.
- Writing it while the field has focus restarts the field's input, so the keyboard gets the new languages right away instead of at the next focus.
- Each item in the array is first converted to a string with `String()`. Only the form of a tag is checked, not whether the language exists, the same as for [`textLocales`](../text-view/textlocales.md): parts separated by `-`, the first being 2 to 8 letters, each following one 1 to 8 letters or digits.
- Only `EditText` has this property; `TextView` doesn't.
- Whether the keyboard follows it depends on the input method the user has installed.

### Invalid values

- Neither an array nor `null`, such as a string: throws `TypeError`, for example `imeHintLocales: expected an array of language tags or null, got "fr-FR"`. A single language must also be written as an array: `['fr-FR']`.
- An empty array: throws `RangeError`: `imeHintLocales: expected at least one language tag, or null`. For no hint, write `null`.
- An item in the wrong form: no exception is thrown, the console prints a warning, the whole array is ignored, and the value doesn't change:

```
[Nacre] imeHintLocales: "--" is not a well-formed language tag, ignored
```

After a throw the value doesn't change. `undefined` is the same as `null`.

## Examples

```js
const address = new EditText();
address.hint = 'Adresse de livraison';
address.imeHintLocales = ['fr-FR'];
console.log(JSON.stringify(address.imeHintLocales));
```

**Result**: The console prints `["fr-FR"]`. When the user taps this text field, a keyboard that has French installed switches to French.

## Corresponding Android API

`TextView.setImeHintLocales(LocaleList)` and `getImeHintLocales()`. `LocaleList.forLanguageTags("fr-FR")` is written `['fr-FR']`. In Java, when the field has focus, you also have to call `InputMethodManager.restartInput()` for the new value to take effect right away; here it takes effect when written.

## See also

- [`textLocales`](../text-view/textlocales.md): the language of the text itself
- [`inputType`](inputtype.md): the kind of input
- [Build a text field](../../guides/text-input.md)
