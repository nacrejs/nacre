---
type: reference
native: "android.app.Application.ActivityLifecycleCallbacks#onActivityStopped"
---

# `Application`: `background` event

The **`background`** event is dispatched when the app moves from the foreground to the background (the last visible activity stops).

## Syntax

```
application.addEventListener('background', (event) => { })
```

## Event object

[`Event`](../event.md). `target` is `application`, not cancelable, with no extra fields.

## When it is dispatched

- When the last started activity stops (or is destroyed without stopping) and is not recreating due to a configuration change.
- Recreation caused by a configuration change (rotation, dark mode switch, and so on) does not trigger `background`.
- Dispatched on the next turn after the transition.

## See also

- [`isForeground`](isforeground.md)
- [`foreground`](foreground-event.md)
