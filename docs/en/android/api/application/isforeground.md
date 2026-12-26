---
type: reference
native: "android.app.Application.ActivityLifecycleCallbacks"
---

# `Application`: `isForeground` property

The read-only **`isForeground`** property indicates whether the app currently has at least one activity in the foreground (started and not stopped).

## Value

A boolean.

- Readable: yes.
- Writable: no.
- Stays `true` across activity recreation caused by configuration changes (rotation, dark mode switch, and so on).
- Changes dispatch the [`foreground`](foreground-event.md) and [`background`](background-event.md) events.

## See also

- [`foreground`](foreground-event.md) / [`background`](background-event.md)
