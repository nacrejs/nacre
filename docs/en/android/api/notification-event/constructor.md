---
type: reference
---

# `NotificationEvent()` constructor

The **`NotificationEvent()`** constructor creates a [`NotificationEvent`](../notification-event.md).

The `notificationclick` and `notificationclose` events dispatched by `application` are created by the runtime. Create one yourself and dispatch it on `application`, and the listeners of that event are called; nothing happens on the system side. Use it to simulate a tap in tests.

## Syntax

```
new NotificationEvent(type, { id })
new NotificationEvent(type, { id, tag, action, data, activity, cancelable })
```

### Parameters

**`type`**

The event name, converted to a string with `String()`. Write `'notificationclick'` to simulate a tap and `'notificationclose'` to simulate swiping away.

**`options.id`**

Required. Corresponds to [`id`](id.md). Converted with `Number()`, then truncated toward zero.

**`options.tag`**

Optional. Corresponds to [`tag`](tag.md). Converted to a string with `String()`; `null` stays `null`. If omitted, it is `null`.

**`options.action`**

Optional. Corresponds to [`action`](action.md). Converted to a string with `String()`; `null` gives an empty string. If omitted, it is an empty string `''`.

**`options.data`**

Optional. Corresponds to [`data`](data.md). Any value, put into the event object as is, not copied or checked. If omitted, it is `null`.

**`options.activity`**

Optional. Corresponds to [`activity`](activity.md). An [`Activity`](../activity.md) or `null`, put into the event object as is. If omitted, it is `null`. `Activity` can't be created with `new`; get one from [`activitycreate`](../application.md) or [`application.activities`](../../guides/activities.md).

**`options.cancelable`**

Optional boolean, converted by truthiness. If omitted, it is `false`.

Members whose value is `undefined` are treated as omitted.

### Return value

The new `NotificationEvent`.

### Exceptions

**`TypeError`**

- No event name passed: `Failed to construct 'NotificationEvent': 1 argument required, but only 0 present.`
- No `id`, or the whole options is `null` or `undefined`: `Failed to construct 'NotificationEvent': init.id is required`
- `id` can't be converted to a finite number: `NotificationEvent: init.id must be a finite number, got "x"`
- `activity` is neither an activity nor `null`: for example, passing `{}` throws `NotificationEvent: init.activity must be null or an Activity, got an Object`
- Called as a function, without `new`.

## Examples

```js
const made = new NotificationEvent('notificationclick', { id: 7, action: 'reply' });
console.log(made.id, made.tag, made.action, made.data, made.activity);
```

**Result**: The console prints `7 null reply null null`. Verified on a Pixel 6 (Android 17).

```js
application.addEventListener('notificationclick', (e) => {
  console.log('Received', e.id, JSON.stringify(e.data));
});

application.addEventListener('activitycreate', (e) => {
  application.dispatchEvent(new NotificationEvent('notificationclick', {
    id: 1,
    data: { order: 'A-1024' },
    activity: e.activity,
  }));
});
```

**Result**: When the system has created the activity, the console prints `Received 1 {"order":"A-1024"}`. An event you dispatch yourself runs the listeners right away; nothing happens on the system side.

## Corresponding Android API

There is no corresponding system API. When the user taps or swipes away a notification, the runtime creates this event object.

## See also

- [`NotificationEvent`](../notification-event.md)
- [`notificationclick`](../notification-manager.md)
- [`dispatchEvent()`](../event-target/dispatchevent.md): dispatches an event you created
