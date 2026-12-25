---
type: reference
native: "android.app.Activity#onWindowFocusChanged"
---

# `Activity`: `focus` event

The **`focus`** event is dispatched after the activity's window gets input focus, for example when the user closes the notification shade they pulled down. When the listener runs, [`hasWindowFocus`](haswindowfocus.md) is already `true`.

This event is about the whole window. The [`focus` event of `View`](../view/focus-event.md) is a different event: it is about which view in the window receives keyboard input, and it is dispatched on that view, not on the activity.

## Syntax

```
activity.addEventListener('focus', (event) => { })
```

## Event object

A plain [`Event`](../event.md), which carries no other fields. `target` is the activity. `cancelable` is `false` and `preventDefault()` has no effect.

## When it is dispatched

Dispatched after the system gives input focus to the activity's window; the callback runs a little after the thing happened.

- Pulling down the notification shade and closing it: [`blur`](blur-event.md) is dispatched when it is pulled down and `focus` when it is closed, `blur` first and then `focus`, once each.
- It is also dispatched when a system dialog (a permission request, for example) closes and the window gets focus back.
- When the activity opens and its window gets focus for the first time, listeners already added receive it too.
- It is no longer dispatched after the activity is destroyed.

## Examples

```js
application.addEventListener('activitycreate', (e) => {
  const activity = e.activity;
  activity.addEventListener('focus', () => {
    console.log('Window got focus', activity.hasWindowFocus);
  });
});
```

**Effect**: When the user pulls down the notification shade and closes it again, the console prints `Window got focus true` after it is closed.

## Corresponding Android API

The activity's `onWindowFocusChanged(hasFocus)`: when `hasFocus` is `true` this dispatches `focus`, and when it is `false` it dispatches [`blur`](blur-event.md). Java overrides this method of the activity; here you add a listener on the activity.

## See also

- [`blur`](blur-event.md): the window loses focus
- [`hasWindowFocus`](haswindowfocus.md): whether the window has focus right now
- [`focus` event of `View`](../view/focus-event.md): a view gets focus
