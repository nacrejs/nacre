---
type: reference
native: "android.app.Activity#onWindowFocusChanged"
---

# `Activity`: `blur` event

The **`blur`** event is dispatched after the activity's window loses input focus, for example when the user pulls down the notification shade. When the listener runs, [`hasWindowFocus`](haswindowfocus.md) is already `false`.

This event is about the whole window. The [`blur` event of `View`](../view/blur-event.md) is a different event: it is about a view no longer receiving keyboard input, and it is dispatched on that view, not on the activity.

## Syntax

```
activity.addEventListener('blur', (event) => { })
```

## Event object

A plain [`Event`](../event.md), which carries no other fields. `target` is the activity. `cancelable` is `false` and `preventDefault()` has no effect.

## When it is dispatched

Dispatched after another window takes input focus; the callback runs a little after the thing happened.

- Pulling down the notification shade and closing it: `blur` is dispatched when it is pulled down and [`focus`](focus-event.md) when it is closed, `blur` first and then `focus`, once each.
- It is also dispatched when the system shows a dialog (a permission request, for example), or when the user goes to operate the other app in split screen.
- Losing focus and leaving the foreground are two different things: to know whether the activity left the foreground, use [`pause`](pause-event.md).
- It is no longer dispatched after the activity is destroyed.

## Examples

```js
application.addEventListener('activitycreate', (e) => {
  const activity = e.activity;
  activity.addEventListener('blur', () => {
    console.log('Window lost focus', activity.hasWindowFocus);
  });
});
```

**Effect**: When the user pulls down the notification shade, the console prints `Window lost focus false`.

## Corresponding Android API

The activity's `onWindowFocusChanged(hasFocus)`: when `hasFocus` is `false` this dispatches `blur`, and when it is `true` it dispatches [`focus`](focus-event.md). Java overrides this method of the activity; here you add a listener on the activity.

## See also

- [`focus`](focus-event.md): the window gets focus
- [`hasWindowFocus`](haswindowfocus.md): whether the window has focus right now
- [`pause`](pause-event.md): the activity leaves the foreground
- [`blur` event of `View`](../view/blur-event.md): a view loses focus
