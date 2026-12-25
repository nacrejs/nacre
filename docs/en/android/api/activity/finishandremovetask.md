---
type: reference
native: "android.app.Activity#finishAndRemoveTask"
---

# `Activity`: `finishAndRemoveTask()` method

The **`finishAndRemoveTask()`** method closes the activity and removes the task it belongs to from the recent apps screen. For what a task is, see [`finish()`](finish.md).

## Syntax

```
finishAndRemoveTask()
```

### Parameters

None.

### Return value

None (`undefined`).

### Exceptions

**`DOMException`**

Called after the activity is destroyed, it throws `InvalidStateError`: `Failed to execute 'finishAndRemoveTask' on 'Activity': the activity has been destroyed`.

## Description

- It doesn't close the activity on the spot. After the call returns, the system destroys the activity and [`application`](../application.md) dispatches [`activitydestroy`](../application/activitydestroy-event.md).
- The recent apps screen no longer has a card for this app.
- As with [`finish()`](finish.md), the runtime keeps running; when the user opens the app again, a new [`activitycreate`](../application/activitycreate-event.md) is dispatched and `main.js` doesn't run again.

## Examples

```js
application.addEventListener('activitycreate', (e) => {
  const activity = e.activity;
  const quit = new TextView();
  quit.text = 'Quit';
  quit.textSize = 24;
  quit.addEventListener('click', () => activity.finishAndRemoveTask());
  activity.contentView = quit;
});
```

**Effect**: When the user taps "Quit", the activity closes and the screen goes back to the home screen, and the recent apps screen has no card for this app.

## Corresponding Android API

`Activity.finishAndRemoveTask()`.

## See also

- [`finish()`](finish.md): close the activity, keep the task
- [`moveTaskToBack()`](movetasktoback.md): go to the background without closing the activity
- [`activitydestroy`](../application/activitydestroy-event.md)
