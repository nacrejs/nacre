---
type: reference
native: "android.app.Activity#hasWindowFocus"
---

# `Activity`: `hasWindowFocus` property

The **`hasWindowFocus`** read-only property says whether the activity's window has input focus right now. The window with input focus receives the user's touches and key presses.

The activity can still be on the screen while its window has no focus: another window came in front of it and took the focus. For example, the user pulled down the notification shade. Activities such as games and videos often pause when they lose focus and continue when they get it back.

## Value

A boolean.

- Readable: yes.
- Writable: no. Assigning to it throws `TypeError`.
- `true`: the activity's window has input focus. It is `true` while the activity is in the foreground with no other window in front of it.
- `false`: it doesn't. It is `false` while the notification shade is pulled down. It is also `false` while the system shows a dialog (a permission request, for example), or while the user is operating the other app in split screen.
- The system changes it. When the window gets focus the activity dispatches [`focus`](focus-event.md); when it loses focus it dispatches [`blur`](blur-event.md).
- It reads `true` while the activity is in the foreground; after the notification shade is pulled down it reads `false`, and after the shade is closed it is `true` again.
- After the activity is destroyed it reads `false`.

## Examples

```js
application.addEventListener('activitycreate', (e) => {
  const activity = e.activity;
  activity.addEventListener('blur', () => {
    console.log('Pause', activity.hasWindowFocus);
  });
  activity.addEventListener('focus', () => {
    console.log('Continue', activity.hasWindowFocus);
  });
});
```

**Effect**: When the user pulls down the notification shade, the console prints `Pause false`; when they close it, it prints `Continue true`.

## Corresponding Android API

`Activity.hasWindowFocus()`, turned into a read-only property. Java learns that it changed by overriding the activity's `onWindowFocusChanged(hasFocus)`; here it is the `focus` and `blur` events on the activity.

## See also

- [`focus`](focus-event.md), [`blur`](blur-event.md): the window gets and loses focus
- [`lifecycleState`](lifecyclestate.md): whether the activity is in the foreground
- [`isFocused` of `View`](../view/isfocused.md): which view in the window receives keyboard input; a different thing from this property
