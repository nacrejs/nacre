---
type: reference
native: "android.view.accessibility.AccessibilityManager#addHighContrastTextStateChangeListener"
---

# `AccessibilityManager`: `highcontrasttextenabledchange` event

The **`highcontrasttextenabledchange`** event is dispatched when [`isHighContrastTextEnabled`](ishighcontrasttextenabled.md) has changed: the user turned high contrast text on or off in the system settings.

> **Note**: This event only exists from Android 16. On Android 11 to 15, adding a listener for it raises no error; it is a custom event, and the runtime never dispatches it.

## Syntax

```
application.accessibilityManager.addEventListener('highcontrasttextenabledchange', (event) => { })
```

## Event object

A plain [`Event`](../event.md). `target` is `application.accessibilityManager`. It can't be canceled and carries no other data. Read `isHighContrastTextEnabled` for the new value.

## When it is dispatched

- The user turned high contrast text on or off.
- It is dispatched a moment later, not at the instant of the system notification. In the listener, `isHighContrastTextEnabled` already reads the new value.
- It is dispatched when high contrast text is turned on, with `isHighContrastTextEnabled` becoming `true`, and again when it is turned off, going back to `false`.
- After `removeEventListener`, it is no longer received.

## Examples

```js
const manager = application.accessibilityManager;
manager.addEventListener('highcontrasttextenabledchange', () => {
  if (!('isHighContrastTextEnabled' in manager)) return;
  console.log(manager.isHighContrastTextEnabled ? 'High contrast text on' : 'High contrast text off');
});
```

**Effect**: From Android 16, when the user turns high contrast text on, the console prints `High contrast text on`; when they turn it off, it prints `High contrast text off`.

## Corresponding Android API

`AccessibilityManager.addHighContrastTextStateChangeListener(executor, listener)`. The listener is registered with the system only when the first listener for this event is added in JS.

## See also

- [`isHighContrastTextEnabled`](ishighcontrasttextenabled.md)
- [`audiodescriptionrequestedchange`](audiodescriptionrequestedchange-event.md): the audio description switch
