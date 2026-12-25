---
type: reference
---

# `NotificationEvent`: `activity` property

The **`activity`** read-only property is the activity opened when the user tapped the notification. When a notification should take the user to a particular screen, change the UI on this activity. Swiping a notification away opens no activity, and then it is `null`.

## Value

An [`Activity`](../activity.md), or `null`.

- Read-only. Assigning to it throws `TypeError`.
- `notificationclick`, when the app already has an activity: it is that existing activity, the same object as `e.activity` in its `activitycreate`. Verified on a Pixel 6 (Android 17) that it is an `Activity`.
- `notificationclick`, when tapping the notification made the system create a new activity: it is the new activity. Its [`activitycreate`](../application/activitycreate-event.md) is dispatched before `notificationclick`, so the UI built in `activitycreate` is already there.
- `notificationclose`: always `null`. Verified on a Pixel 6 (Android 17).
- For one you created with [`new NotificationEvent()`](constructor.md), it is the value given to the constructor; `null` if omitted.

## Examples

```js
/** @type {WeakMap<Activity, TextView>} */
const titles = new WeakMap();

application.addEventListener('activitycreate', (e) => {
  const title = new TextView();
  title.text = 'Home';
  title.paddingTop = 80;
  e.activity.contentView = title;
  titles.set(e.activity, title);
});

application.addEventListener('notificationclick', (e) => {
  if (e.activity === null) return;
  const title = titles.get(e.activity);
  if (title === undefined) return;
  title.text = 'Opened from a notification: ' + JSON.stringify(e.data);
});
```

**Effect**: The user taps a notification whose `data` is `{ order: 'A-1024' }`, and the text on the activity changes from "Home" to "Opened from a notification: {"order":"A-1024"}".

## Corresponding Android API

The activity that received the tap's `Intent`: the activity whose `getIntent()` it is when the activity was created, or the activity whose `onNewIntent(intent)` was called.

## See also

- [`Activity`](../activity.md)
- [`notificationclick`](../application/notificationclick-event.md)
- [Posting notifications](../../guides/notifications.md)
