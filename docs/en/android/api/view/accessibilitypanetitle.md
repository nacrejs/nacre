---
type: reference
native: "android.view.View#setAccessibilityPaneTitle"
---

# `View`: `accessibilityPaneTitle` property

The **`accessibilityPaneTitle`** property is the title of an overlay or panel. When a view with a title appears, the screen reader (TalkBack) says this title, so users who can't see the screen know a piece of the interface was added.

## Value

A string, or `null`.

- Readable: yes. What you read back is the value you wrote.
- Writable: yes. It can be written while the view is free; when the view is put in an activity, it is handed to the system.
- Default: `null`, not an overlay.
- Set it on the outermost view of the overlay. Also set [`importantForAccessibility`](importantforaccessibility.md) on the content behind the overlay to `'noHideDescendants'`, and the screen reader moves only within the overlay.
- Like [`contentDescription`](contentdescription.md), when it isn't an empty string it makes a view whose `importantForAccessibility` is `'auto'` a focus point for the screen reader.
- When a view with a title is added to an activity that is already showing, TalkBack says the title; when it is removed, TalkBack says the title of the activity's window.

### Invalid values

It doesn't report an error. The value is converted to a string with `String()`, and `null` and `undefined` give `null`.

## Examples

```js
const page = new LinearLayout();
const content = new LinearLayout();
const sheet = new LinearLayout();
sheet.accessibilityPaneTitle = 'Confirm payment';
page.addView(content);
page.addView(sheet);
content.importantForAccessibility = 'noHideDescendants';
console.log(sheet.accessibilityPaneTitle);
```

**Result**: The console prints `Confirm payment`. After it is put in an activity, the screen reader can't see what is in `content` and sees only what is in `sheet`.

## Corresponding Android API

`View.setAccessibilityPaneTitle(CharSequence)` and `getAccessibilityPaneTitle()`.

## See also

- [`importantForAccessibility`](importantforaccessibility.md): make the screen reader skip the content behind an overlay
- [Build dialogs and menus with views](../../guides/overlays.md)
- [Make the screen reader read your interface correctly](../../guides/accessibility.md)
