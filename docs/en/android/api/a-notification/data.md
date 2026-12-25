---
type: reference
native: "android.app.Notification.Builder#addExtras"
---

# `ANotification`: `data` property

The **`data`** read-only property is data carried with the notification: when the user taps the notification, taps one of its buttons or swipes it away, the event object's [`data`](../notification-event/data.md) is this. The app uses it to know which order or which conversation the notification is about.

## Value

A copy of the data given in the constructor: a string, a finite number, a boolean, an array or a plain object; or `null`.

- Readable: yes. **Every read returns a new copy**: `n.data !== n.data` (when the data is an object or an array). Changing the copy you read doesn't affect the notification.
- Writable: no. Assigning to it throws `TypeError`.
- Defaults to `null`: no data. Giving `null` or `undefined` in the constructor is `null` too.
- What is stored is the value at the moment of construction: changing the object you passed in afterward doesn't change `data`.
- Properties of an object whose value is `undefined` are treated as not written: giving `{ a: undefined, b: 1 }` reads back `{ b: 1 }`.
- After the notification is posted, the same data appears on the event objects of [`notificationclick`](../application/notificationclick-event.md) and [`notificationclose`](../application/notificationclose-event.md), and in [`activeNotifications`](../notification-manager/activenotifications.md).
- The data is stored in the system with the notification: if the user taps the notification after the app's process is gone, the event still has it.

Put in an identifier that finds the content (an order number, a conversation id), and fetch the latest content by that identifier when the notification is opened. Don't put in the whole content; the notification may be tapped long afterward.

### Invalid values

If the data holds a value that can't be carried, the constructor throws a [`DOMException`](../dom-exception.md) whose `name` is `'DataCloneError'`. The message starts with where the problem is: `data` followed by the object's property name (`.f`) or the array's index (`[1]`):

| What was carried | Message |
| --- | --- |
| A function | `data.f: function cannot be attached to a notification; only strings, finite numbers, booleans, arrays and plain objects of those` |
| A Symbol or BigInt | The same, with `function` replaced by `symbol` or `bigint` |
| `NaN` or `Infinity` | `data.n: NaN and Infinity cannot be attached to a notification` |
| A `Date`, a `Map`, an instance of your own class, a view | `data.at: only plain objects can be attached to a notification, got Date`; after `got` is its class name |
| `null` inside an object or array, such as `{ a: null }` | `data.a: null cannot be attached to a notification; only strings, finite numbers, booleans, arrays and plain objects of those` |
| `undefined` inside an array | `data[1]: undefined cannot be attached to a notification; only …`, with the rest as above |
| A string with an unpaired surrogate, such as `'a\ud800'` | `data: strings with an unpaired surrogate cannot be attached to a notification` |
| An object that refers to itself, such as `o.self = o` | `data.self: circular structures cannot be attached to a notification` |

A `data` that is `null` as a whole isn't an invalid value; it means no data.

## Examples

### Carry an order number

```js
const n = new ANotification({ channelId: 'orders', contentTitle: 'Order shipped', data: { order: 'A-1024', step: 2 } });
const copy = /** @type {{ order: string, step: number }} */ (n.data);
copy.step = 3;
console.log(JSON.stringify(n.data));
```

**Result**: The console prints `{"order":"A-1024","step":2}`: changing the copy you read doesn't affect the notification.

### Carrying a value that can't be carried

```js
try {
  new ANotification({ channelId: 'orders', data: { at: new Date() } });
} catch (err) {
  if (err instanceof DOMException) console.log(err.name, err.message);
}
```

**Result**: The console prints `DataCloneError data.at: only plain objects can be attached to a notification, got Date`. Carry a time as a number: `data: { at: Date.now() }`.

## Corresponding Android API

`Notification.Builder.addExtras(Bundle)`, then carried back in the intent of tapping the notification. In Java you put values into and take them out of the extras of a `Bundle` and an `Intent` by type yourself; here you give a JS value and get the same value back in the event.

## See also

- [`NotificationEvent.data`](../notification-event/data.md)
- [`notificationclick`](../application/notificationclick-event.md)
