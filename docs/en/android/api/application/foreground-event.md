---
type: reference
native: "android.app.Application.ActivityLifecycleCallbacks#onActivityStarted"
---

# `Application`: `foreground` event

The **`foreground`** event is dispatched when the app moves from the background to the foreground (the number of started activities goes from 0 to 1).

## Syntax

```
application.addEventListener('foreground', (event) => { })
```

## Event object

[`Event`](../event.md). `target` is `application`, not cancelable, with no extra fields.

## When it is dispatched

- When the first activity starts, or when an activity starts after all activities were in the background.
- Starting a second activity while the app is already in the foreground does not re-emit it.
- Recreation caused by a configuration change (rotation, dark mode switch, and so on) does not trigger `background` / `foreground`.
- Dispatched on the next turn after the transition.

## See also

- [`isForeground`](isforeground.md)
- [`background`](background-event.md)
