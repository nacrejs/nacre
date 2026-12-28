---
type: reference
native: "android.view.View.AccessibilityDelegate#performAccessibilityAction"
---

# `AccessibilityActionEvent`: `action` property

The **`action`** property is the name of the standard action: which action the system asks the view to perform.

## Value

A string, one of the names in the table of [`accessibilityActions`](../view.md#instance-properties), such as `'click'` or `'expand'`; `null` for a custom action.

- Read-only. Assigning to it throws `TypeError`.
- A double tap with the screen reader gives `'click'`, the screen reader's focus moving here gives `'accessibilityFocus'`, and code calling [`performAccessibilityAction()`](../view.md#instance-methods) gives the name passed in.
- When created with [`new`](constructor.md) and not given, it is `null`.

## Examples

```js
application.addEventListener('activitycreate', (e) => {
  const card = new LinearLayout(e.activity);
  card.accessibilityActions = [{ action: 'dismiss', label: 'Do not show again' }];
  card.addEventListener('accessibilityaction', (ev) => {
    if (ev.action === 'dismiss') {
      card.visibility = 'gone';
      ev.preventDefault();
    }
  });
  e.activity.setContentView(card);
});
```

**Effect**: When a screen reader user chooses "Do not show again" on the card, the card disappears.

## Corresponding Android API

The `action` parameter of `AccessibilityDelegate.performAccessibilityAction()`: `AccessibilityNodeInfo.ACTION_DISMISS` is `'dismiss'`, and so on.

## See also

- [`custom`](custom.md): the name of a custom action
- [`AccessibilityActionEvent`](../accessibility-action-event.md)
