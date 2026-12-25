---
type: reference
native: "android.view.View#setImportantForAccessibility"
---

# `View`: `importantForAccessibility` property

The **`importantForAccessibility`** property says whether the screen reader (TalkBack) stops on this view. The screen reader stops on **focus points** one by one and reads them out; this property decides whether this view counts as a focus point, and whether the views inside it can still be seen.

## Value

One of the strings below:

| Value | Effect |
| --- | --- |
| `'auto'` | The system decides: views that can be tapped or have text are focus points. A view with a name is one too (see below) |
| `'yes'` | Is a focus point |
| `'no'` | Is not a focus point. The child views inside it are not affected |
| `'noHideDescendants'` | The screen reader skips it and all the views inside it together, and can't see this whole block |

- Readable: yes. What you read back is always the value you wrote.
- Writable: yes. It can be written while the view is free; when the view is put in an activity, it is handed to the system.
- Default: [`TextView`](../text-view.md) (along with its subclass [`EditText`](../edit-text.md)) and [`RecyclerView`](../recycler-view.md) are `'yes'`; other views are `'auto'`.
- When it is `'auto'`, if any one of [`contentDescription`](contentdescription.md), [`stateDescription`](statedescription.md) and [`accessibilityPaneTitle`](accessibilitypanetitle.md) is not an empty string, the view is a focus point, even if it can't be tapped and has no text (such as an icon); after all three are cleared, the system decides again by whether it can be tapped and has text. What you read back is still `'auto'`.
- When it is `'auto'`, a view that has had one of [`accessibilityRole`](accessibilityrole.md), [`accessibilityChecked`](accessibilitychecked.md) and [`accessibilityActions`](accessibilityactions.md) written, or a listener for [`accessibilityaction`](accessibilityaction-event.md), [`accessibilityfocus`](accessibilityfocus-event.md) or [`accessibilityblur`](accessibilityblur-event.md) added, is a focus point too, and stays one from then on.
- When an overlay covers the activity, write `'noHideDescendants'` on the content behind the overlay, and the screen reader moves only within the overlay; change it back to `'auto'` after the overlay closes.

### Invalid values

It doesn't throw. The console prints a warning listing all the available names, and the value doesn't change:

```
[Nacre] importantForAccessibility has no value "hidden"; expected one of: auto / yes / no / noHideDescendants, ignored
```

## Examples

```js
const divider = new View();
divider.importantForAccessibility = 'no';
console.log(new TextView().importantForAccessibility, new LinearLayout().importantForAccessibility);
```

**Result**: The console prints `yes auto`. `divider` is a purely decorative divider line, and the screen reader doesn't stop on it.

```js
const page = new LinearLayout();
const dialog = new LinearLayout();
dialog.accessibilityPaneTitle = 'Delete this card?';
page.importantForAccessibility = 'noHideDescendants';
const close = () => {
  page.importantForAccessibility = 'auto';
};
```

**Effect**: While the overlay `dialog` is shown, the screen reader can't see anything in `page`; when the overlay closes, call `close()`, and the content in `page` comes back to the screen reader.

## Corresponding Android API

`View.setImportantForAccessibility(int)` and `getImportantForAccessibility()`. `View.IMPORTANT_FOR_ACCESSIBILITY_NO_HIDE_DESCENDANTS` is written `'noHideDescendants'`, and the others likewise. When Java sets a name it also changes `AUTO` to `YES`, and doesn't change it back when the name is cleared; here, what you read back is always the value JS wrote, and after the name is cleared the screen reader no longer stops on the empty view.

## See also

- [`contentDescription`](contentdescription.md): the name
- [`accessibilityPaneTitle`](accessibilitypanetitle.md): the title of an overlay
- [Build dialogs and menus with views](../../guides/overlays.md)
- [Make the screen reader read your interface correctly](../../guides/accessibility.md)
