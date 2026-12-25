---
type: reference
native: "androidx.core.view.accessibility.AccessibilityNodeInfoCompat#setRoleDescription"
---

# `View`: `accessibilityRoleDescription` property

The **`accessibilityRoleDescription`** property is the word the screen reader (TalkBack) uses when it says what this view is, in place of the type's own word from the [`accessibilityRole`](accessibilityrole.md) table. Types the table doesn't have (a tab, a link, a card) are said with it.

## Value

A string or `null`.

- Readable: yes. What you read back is always the value you wrote.
- Writable: yes. It can be written while the view is free; when the view is put in an activity, it is handed to the system. If it is changed while the view is in an activity, the screen reader is told right away.
- Default: `null`: the screen reader uses the type's own word.
- It only changes the word the screen reader says, not how the screen reader treats the view: a view written as "link" is still handled by the screen reader as the `accessibilityRole` type.

### Invalid values

It doesn't throw and there is no warning.

- A value that isn't a string is converted to a string (`String()`): `5` gives `'5'`.
- Writing `undefined` is the same as writing `null`.
- The empty string `''` is kept as it is, and reads back as `''`.

## Examples

```js
const tab = new TextView();
tab.text = 'Bills';
tab.accessibilityRole = 'button';
tab.accessibilityRoleDescription = 'Tab';
console.log(tab.accessibilityRoleDescription);
```

**Effect**: The console prints `Tab`. After it is put in an activity, when the screen reader stops on this item it says "Bills, Tab", not "button".

## Corresponding Android API

Neither Java's `View` nor `AccessibilityNodeInfo` has a method for setting this word. AndroidX's `AccessibilityNodeInfoCompat.setRoleDescription()` puts it in the node's extras, where the screen reader reads it; you have to install a `View.AccessibilityDelegate` and call it in `onInitializeAccessibilityNodeInfo()`.

## See also

- [`accessibilityRole`](accessibilityrole.md): what the screen reader treats it as
- [`contentDescription`](contentdescription.md): the name the screen reader says
- [Make the screen reader read your interface correctly](../../guides/accessibility.md#say-what-it-is)
