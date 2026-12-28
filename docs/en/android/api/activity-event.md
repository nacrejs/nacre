---
type: reference
native: android.app.Application.ActivityLifecycleCallbacks
status: partial
---

# `ActivityEvent`

**`ActivityEvent`** is the event object for [`application`](application.md)'s `activitycreate` and `activitydestroy` events, carrying the associated [`activity`](#instance-properties).

**Inheritance**: [`Event`](event.md) → `ActivityEvent`

## Constructor

```js
new ActivityEvent(type, init)
```

- `type`: `string`.
- `init`: `{ activity: Activity, cancelable?: boolean }`. `activity` is required; omitting it or passing a non-[`Activity`](activity.md) throws `TypeError`.

## Instance properties

Also inherits properties from [`Event`](event.md).

| Property | Description |
| --- | --- |
| `activity` <small>read-only</small> | The created or being-destroyed [`Activity`](activity.md) |

## Events using this class

| Target | Events |
| --- | --- |
| [`Application`](application.md) | `activitycreate`, `activitydestroy` |

Both system-dispatched events have `cancelable: false` and `target === application`.

## Example

```js
application.addEventListener('activitycreate', (e) => {
  console.log(e instanceof ActivityEvent, e.activity.lifecycleState);
});
```

## Corresponding Android API

`Application.ActivityLifecycleCallbacks`: `onActivityPostCreated(activity, savedInstanceState)` and `onActivityDestroyed(activity)`.

## See also

- [`Application`](application.md)
- [`Activity`](activity.md)
- [Handling activities and their lifecycle](../guides/activities.md)
