---
type: reference
status: partial
---

# `NotificationEvent`

**`NotificationEvent`** is the event object of two events on `application`, [`notificationclick`](notification-manager.md) and [`notificationclose`](notification-manager.md): the user tapped one of this app's notifications (or a button on it), or swiped it away. It carries which notification it was ([`id`](notification-event/id.md), [`tag`](notification-event/tag.md)), which button was tapped ([`action`](notification-event/action.md)), the notification's data ([`data`](notification-event/data.md)) and the activity that was opened ([`activity`](notification-event/activity.md)).

**Inheritance**: [`Event`](event.md) → `NotificationEvent`

## Constructor

[`NotificationEvent()`](notification-event/constructor.md)

Creates a `NotificationEvent`; `id` is required. The runtime creates it itself when it dispatches these two events; app code can use it to build an event object and dispatch it with [`dispatchEvent()`](event-target/dispatchevent.md) on `application`, to simulate a tap in tests.

## Instance properties

It also inherits the properties of [`Event`](event.md); the most used are `type` and `target`. The properties in the table below are all read-only, and assigning to them throws `TypeError`.

| Property | Description |
| --- | --- |
| [`id`](notification-event/id.md) <small>read-only</small> | The notification's `id` |
| [`tag`](notification-event/tag.md) <small>read-only</small> | The notification's `tag`; `null` when there is none |
| [`action`](notification-event/action.md) <small>read-only</small> | The `id` of the button tapped; an empty string when the notification itself was tapped or swiped away |
| [`data`](notification-event/data.md) <small>read-only</small> | The notification's `data` |
| [`activity`](notification-event/activity.md) <small>read-only</small> | The activity the tap opened; `null` when the notification was swiped away |

These properties are on the prototype, not on the event object itself: `Object.keys(event)` and `{ ...event }` don't get them, so read them one by one. See [Events with fields](event.md#events-with-fields).

## Events that use this class

| Object | Event |
| --- | --- |
| [`Application`](application.md) | [`notificationclick`](notification-manager.md) |
| [`Application`](application.md) | [`notificationclose`](notification-manager.md) |

The two events dispatched by the runtime can't be canceled: `cancelable` is `false` and `preventDefault()` has no effect. `target` is `application`.

## Examples

```js
application.addEventListener('notificationclick', (e) => {
  console.log(e instanceof NotificationEvent, e.id, e.tag, e.action === '' ? 'notification itself' : e.action);
});
application.addEventListener('notificationclose', (e) => {
  console.log('Swiped away', e.id, e.activity);
});
```

**Effect**

- The user taps the notification whose `id` is `1` and `tag` is `'order'`: the console prints `true 1 order notification itself`.
- The user taps its button whose `id` is `'track'`: it prints `true 1 order track`.
- The user swipes it away: it prints `Swiped away 1 null`.

## Corresponding Android API

There is no corresponding Java class. When a notification is tapped, Java reads the extras it put in itself from the `Intent` of the activity that was opened; here the runtime puts the notification's `id`, `tag`, button and data into the event object, and `activity` is the activity that received this `Intent`. Swiping a notification away is the `Intent` sent by `setDeleteIntent()`.

## See also

- [`notificationclick`](notification-manager.md), [`notificationclose`](notification-manager.md)
- [`ANotification`](a-notification.md): the notification's content
- [Posting notifications](../guides/notifications.md)
