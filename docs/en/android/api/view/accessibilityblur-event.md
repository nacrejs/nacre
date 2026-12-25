---
type: reference
native: "android.view.accessibility.AccessibilityEvent#TYPE_VIEW_ACCESSIBILITY_FOCUS_CLEARED"
---

# `View`: `accessibilityblur` event

The **`accessibilityblur`** event fires after the focus of the screen reader (TalkBack) leaves a view.

## Syntax

```
view.addEventListener('accessibilityblur', (event) => { })
```

## Event object

[`Event`](../event.md). `type` is `'accessibilityblur'` and `target` is the view the screen reader left. It cannot be canceled and carries no other fields.

## When it fires

- After a screen reader user swipes to another view and the screen reader's focus leaves this view.
- After code calls [`performAccessibilityAction('clearAccessibilityFocus')`](performaccessibilityaction.md) and it returns `true`.
- It does not fire on the spot of the focus leaving: listeners run only after the currently running code has finished. When a listener runs, [`isAccessibilityFocused`](isaccessibilityfocused.md) is already `false`.
- It fires only for the view the screen reader left, not for its parent view. It never fires while the screen reader is off.
- Listeners can be added while the view is free, and start receiving the event once it is in an activity.

## Examples

```js
const player = new View();
player.contentDescription = 'Music now playing';
player.addEventListener('accessibilityblur', () => {
  console.log('Screen reader left the player');
});
```

**Effect**: Once the view is in an activity, when a screen reader user swipes away from it, the console prints `Screen reader left the player`.

## Corresponding Android API

When the screen reader's focus leaves, the system sends an `AccessibilityEvent.TYPE_VIEW_ACCESSIBILITY_FOCUS_CLEARED` on the view. In Java you only see it by installing a `View.AccessibilityDelegate` and overriding `sendAccessibilityEvent()`.

## See also

- [`accessibilityfocus`](accessibilityfocus-event.md): the screen reader's focus arrived
- [`isAccessibilityFocused`](isaccessibilityfocused.md)
