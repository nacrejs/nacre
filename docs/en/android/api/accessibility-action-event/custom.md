---
type: reference
native: "android.view.View.AccessibilityDelegate#performAccessibilityAction"
---

# `AccessibilityActionEvent`: `custom` property

The **`custom`** property is the name of the custom action: which of the app's own items the user chose in the actions menu of the screen reader (TalkBack).

## Value

A string, the `custom` written in a `{ custom, label }` of [`accessibilityActions`](../view.md#instance-properties); `null` for a standard action.

- Read-only. Assigning to it throws `TypeError`.
- It is the name the app made up, not the `label` the screen reader reads: when the `label` is switched to another language, it doesn't change.
- When created with [`new`](constructor.md) and not given, it is `null`.

## Examples

```js
application.addEventListener('activitycreate', (e) => {
  const message = new TextView(e.activity);
  message.text = 'Meeting tomorrow at 3 p.m.';
  message.accessibilityActions = [
    { custom: 'reply', label: 'Reply' },
    { custom: 'forward', label: 'Forward' },
  ];
  message.addEventListener('accessibilityaction', (ev) => {
    if (ev.custom !== null) console.log('Chose', ev.custom);
  });
  e.activity.setContentView(message);
});
```

**Effect**: When a screen reader user chooses "Forward" in the actions menu, the console prints `Chose forward`.

## Corresponding Android API

The `action` parameter of `AccessibilityDelegate.performAccessibilityAction()`: in Java a custom action is an integer id the app registers itself; here it is a name.

## See also

- [`action`](action.md): the name of a standard action
- [`AccessibilityActionEvent`](../accessibility-action-event.md)
