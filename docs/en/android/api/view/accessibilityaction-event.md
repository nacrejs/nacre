---
type: reference
native: "android.view.View.AccessibilityDelegate#performAccessibilityAction"
---

# `View`: `accessibilityaction` event

The **`accessibilityaction`** event fires when a screen reader (TalkBack) user performs an action on the view: a double tap (`'click'`), choosing an item in the screen reader's actions menu, the screen reader's focus moving here, and so on. It also fires when code calls [`performAccessibilityAction()`](performaccessibilityaction.md).

## Syntax

```
view.addEventListener('accessibilityaction', (event) => { })
```

## Event object

[`AccessibilityActionEvent`](../accessibility-action-event.md). `type` is `'accessibilityaction'` and `target` is this view.

- A standard action: [`action`](../accessibility-action-event/action.md) is the name of the action, and [`custom`](../accessibility-action-event/custom.md) is `null`. It can be canceled. For actions that take arguments (`'setProgress'`, `'setText'` and the like), the arguments are in [`arguments`](../accessibility-action-event/arguments.md).
- A custom action (a `{ custom, label }` written in [`accessibilityActions`](accessibilityactions.md)): `custom` is the name the app made up, and `action` is `null`. It cannot be canceled.

## When it fires

- It fires on the spot, when the system is about to perform the action: after all listeners have run, the system decides whether to do it.
- A standard action: if a listener calls `preventDefault()`, the system doesn't do the default step of the action, and treats it as done. If not, the system carries on as usual (for `'click'`, it dispatches [`click`](click-event.md)). For an action the view doesn't do by itself (`'expand'` on an ordinary view), the listener does it and then calls `preventDefault()`.
- A custom action: the system has nothing to do; dispatching this event is performing it.
- It fires for every standard action on the view, including those the system provides itself (`'click'` on a tappable view, `'accessibilityFocus'` when the screen reader's focus moves here, `'setText'` on an input field) and those that take arguments. Only `'setExtendedSelection'` doesn't fire it; it goes straight to the system.
- Listeners can be added while the view is free, and start receiving the event once it is in an activity.

## Examples

```js
const section = new LinearLayout();
const body = new TextView();
body.text = 'Refunds go back to the original payment method within 3 business days.';
body.visibility = 'gone';
section.addView(body);
section.accessibilityActions = [{ action: 'expand', label: 'Show details' }];
section.addEventListener('accessibilityaction', (e) => {
  if (e.action === 'expand') {
    body.visibility = 'visible';
    section.accessibilityActions = [{ action: 'collapse', label: 'Hide details' }];
    e.preventDefault();
  } else if (e.action === 'collapse') {
    body.visibility = 'gone';
    section.accessibilityActions = [{ action: 'expand', label: 'Show details' }];
    e.preventDefault();
  }
});
```

**Effect**: When a screen reader user chooses "Show details" on this block, the text of the details appears, and the menu changes to "Hide details".

## Corresponding Android API

`View.AccessibilityDelegate.performAccessibilityAction(host, action, args)`: in Java you install a delegate, override this method, tell actions apart by integer id, and take the arguments out of the `args` `Bundle`; returning `true` corresponds to calling `preventDefault()` here.

## See also

- [`AccessibilityActionEvent`](../accessibility-action-event.md)
- [`accessibilityActions`](accessibilityactions.md): which actions the screen reader offers on the view
- [`performAccessibilityAction()`](performaccessibilityaction.md): perform an action from code
