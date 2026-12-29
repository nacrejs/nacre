---
type: reference
native: android.view.View.AccessibilityDelegate
---

# `AccessibilityActionEvent`

**`AccessibilityActionEvent`** represents a screen reader (TalkBack) user performing an action on a view, or code calling [`performAccessibilityAction()`](view.md#instance-methods).

The [`accessibilityaction`](view.md#events) event of [`View`](view.md) is an `AccessibilityActionEvent`. It says which action it is: the name of a standard action is in `action`, and the name of the app's own custom action is in `custom`; exactly one of the two is not `null`.

**Inheritance**: [`Event`](event.md) → `AccessibilityActionEvent`

## Constructor

[`AccessibilityActionEvent()`](accessibility-action-event/constructor.md)

Creates an `AccessibilityActionEvent`. The runtime creates it itself when it fires `accessibilityaction`. App code can also use it to build an event object and fire it with [`dispatchEvent()`](event-target/dispatchevent.md) to try out a listener.

## Instance properties

`AccessibilityActionEvent` also inherits the properties of [`Event`](event.md); the most commonly used are `type`, `target`, and `cancelable`.

| Property | Description |
| --- | --- |
| [`action`](accessibility-action-event/action.md) <small>read-only</small> | The name of the standard action; `null` for a custom action |
| [`custom`](accessibility-action-event/custom.md) <small>read-only</small> | The name of the custom action; `null` for a standard action |
| [`arguments`](accessibility-action-event/arguments.md) <small>read-only</small> | The arguments of an action that takes them (which value to set, what text to change to); `null` for other actions |

These three properties are on the prototype, not on the event object itself: `Object.keys(event)` and `{ ...event }` do not return them, so read them directly. See [Events with fields](event.md#events-with-fields).

## Which events use this class

| Object | Event |
| --- | --- |
| [`View`](view.md) | [`accessibilityaction`](view.md#events) |

A standard action fired by the runtime is cancelable: `cancelable` is `true`. Listeners run on the spot, and the system decides whether to do the default step only after all listeners have run. A custom action has no default step, and `cancelable` is `false`.

## Examples

```js
application.addEventListener('activitycreate', (e) => {
  const row = new TextView(e.activity);
  row.text = 'Meeting notes for Friday';
  row.accessibilityActions = [{ custom: 'delete', label: 'Delete' }];
  row.addEventListener('accessibilityaction', (ev) => {
    console.log(ev.action, ev.custom);
  });
  row.dispatchEvent(new AccessibilityActionEvent('accessibilityaction', { custom: 'delete' }));
});
```

**Result**: The console prints `null delete`. An event you fire yourself only runs the listeners; the system does nothing.

## Corresponding Android API

`performAccessibilityAction(host, action, args)` of `View.AccessibilityDelegate`. `action` is an integer id: the id of a standard action is a name here (`action`), and the id of a custom action is the name the app made up here (`custom`); the `args` `Bundle` is `arguments` here. Returning `true` from the callback corresponds to calling `preventDefault()`.

## See also

- [`accessibilityaction`](view.md#events): where this event is fired
- [`accessibilityActions`](view.md#instance-properties): which actions the screen reader offers on a view
