---
type: reference
native: "android.app.Notification.Builder#addAction"
---

# `ANotification`: `actions` property

The **`actions`** read-only property is the buttons on the notification, at most 3. When the user taps a button, the app opens and [`notificationclick`](../application/notificationclick-event.md) is dispatched on `application`; the event's [`action`](../notification-event/action.md) is that button's `id`.

## Value

A frozen array of 0 to 3 items. Each item is a frozen object with two members:

| Member | Type | Meaning |
| --- | --- | --- |
| `id` | A string, not empty | The event's `action` after a tap; the app uses it to tell which button was tapped |
| `title` | A string, not empty | The text on the button |

- Readable: yes. Reads back the value written in the constructor: `id` and `title` converted to strings with `String()`, in the order given. Every read on the same `ANotification` returns the same array.
- Writable: no. Assigning to it throws `TypeError`; the array and every item are frozen.
- Defaults to an empty array: no buttons.
- Tapping a button opens the app, just like tapping the notification itself: the button shows `title`, and tapping it delivers a `notificationclick` whose `action` is this `id`.
- To make the notification go away after a button is tapped, call [`cancel()`](../notification-manager/cancel.md) in `notificationclick`.

### Invalid values

An invalid value in the constructor throws:

- Not an array: `TypeError: Failed to construct 'ANotification': options.actions must be an array, got "reply"`
- An item isn't an object: `TypeError: Failed to construct 'ANotification': an action must be an object, got "reply"`
- An item has no `id`: `TypeError: Failed to construct 'ANotification': action.id is required`; an empty `id`: `TypeError: Failed to construct 'ANotification': action.id is empty`. The same goes for `title`.
- More than 3: `RangeError: Failed to construct 'ANotification': at most 3 actions, got 4`

## Examples

### Two buttons

```js
const manager = application.notificationManager;
const n = new ANotification({
  channelId: 'orders',
  contentTitle: 'Confirm that your order arrived',
  actions: [
    { id: 'confirm', title: 'Confirm receipt' },
    { id: 'later', title: 'Later' },
  ],
  data: { order: 'A-1024' },
});
console.log(n.actions.map((a) => a.title).join(', '));

application.addEventListener('notificationclick', (e) => {
  if (e.action === 'confirm') console.log('Confirm receipt', JSON.stringify(e.data));
  if (e.action !== '') manager.cancel(e.id, { tag: e.tag });
});
```

**Result**: The console prints `Confirm receipt, Later`. Once posted, when the user taps "Confirm receipt", the app opens, the console prints `Confirm receipt {"order":"A-1024"}`, and the notification disappears.

Whether an action like confirming receipt should ask the user to confirm again in the app is up to the app: tapping the button opens the app, so its screen is right in front of the user.

## Corresponding Android API

`Notification.Builder.addAction(Icon, CharSequence title, PendingIntent)`, called once per button. Here you give an `id` and a `title`; the runtime sets up the intent that opens the app on a tap, and the `id` comes back as the event's `action`. Button icons aren't supported here.

## See also

- [`notificationclick`](../application/notificationclick-event.md)
- [`NotificationEvent.action`](../notification-event/action.md)
