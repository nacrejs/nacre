---
type: reference
native: "android.view.accessibility.AccessibilityNodeInfo#setChecked"
---

# `View`: `accessibilityChecked` property

The **`accessibilityChecked`** property tells the screen reader (TalkBack) whether this view is checked. Checkboxes, switches and radio buttons made of views rely on it to have the screen reader say "checked" or "not checked".

## Value

`true`, `false`, `'partial'` or `null`:

| Value | Meaning |
| --- | --- |
| `true` | Checked (for a switch, it is on) |
| `false` | Not checked |
| `'partial'` | Partly checked: for example, only some of the items under "Select all" are selected. Android 16 and later only |
| `null` | Not something that can be checked; the screen reader doesn't say a checked state |

- Readable: yes. What you read back is always the value you wrote.
- Writable: yes. It can be written while the view is free; when the view is put in an activity, it is handed to the system. If it is changed while the view is in an activity, the screen reader is told right away.
- Default: `null`.
- It only changes the state the screen reader says, not how the view looks: what the checkbox looks like is drawn by the app itself. After the user taps, the app changes this property at the same time as it changes the look.
- It is usually used together with [`accessibilityRole`](accessibilityrole.md): with the type `'checkbox'`, the screen reader says "checked", "not checked" or "partially checked"; with the type `'switch'`, it says "on" or "off".

### Invalid values

It doesn't throw.

- A value that isn't a string is converted by truthiness: `1` gives `true`, `0` gives `false`. Writing `undefined` is the same as writing `null`.
- For a string other than `'partial'`, including `'true'` and `'false'`, the console prints a warning, and the value doesn't change:

  ```
  [Nacre] accessibilityChecked: expected true, false, "partial" or null, got "mixed", ignored
  ```

- Writing `'partial'` before Android 16, the console prints a warning, and the value doesn't change:

  ```
  [Nacre] accessibilityChecked: "partial" needs Android 16 or later, ignored
  ```

## Examples

```js
const agree = new TextView();
agree.text = 'I agree to the terms of service';
agree.accessibilityRole = 'checkbox';
agree.accessibilityChecked = false;
agree.addEventListener('click', () => {
  agree.accessibilityChecked = !agree.accessibilityChecked;
  console.log(agree.accessibilityChecked);
});
```

**Effect**: After it is put in an activity, when the screen reader stops on this row it says "Not checked, I agree to the terms of service, checkbox"; when the user double-taps, the console prints `true`, and the screen reader says "Checked".

## Corresponding Android API

Java's `View` has no method for setting the checked state: classes such as `CheckBox` and `Switch` call `AccessibilityNodeInfo.setCheckable(true)` and `setChecked(…)` themselves in `onInitializeAccessibilityNodeInfo()`. For other views you have to install a `View.AccessibilityDelegate` and call them yourself. `'partial'` is `AccessibilityNodeInfo.CHECKED_STATE_PARTIAL`, from Android 16; on older systems `setChecked()` takes only a boolean.

## See also

- [`accessibilityRole`](accessibilityrole.md): what the screen reader treats it as
- [`stateDescription`](statedescription.md): write the text of a state yourself
- [Make the screen reader read your interface correctly](../../guides/accessibility.md#say-what-it-is)
