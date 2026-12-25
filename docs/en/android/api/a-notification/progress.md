---
type: reference
native: "android.app.Notification.Builder#setProgress"
---

# `ANotification`: `progress` property

The **`progress`** read-only property is the progress bar on the notification: how much there is in total and how much is done, or a progress bar that keeps moving when it isn't known how much longer it will take. `null` means no progress bar.

## Value

A frozen object, or `null`. The object has three members:

| Member | Type | Meaning |
| --- | --- | --- |
| `max` | An integer, 0 to 2147483647 | How much there is in total |
| `progress` | An integer, 0 to `max` | How much is done |
| `indeterminate` | A boolean | `true`: the progress isn't known; the bar keeps moving, and `max` and `progress` are ignored |

- Readable: yes. Reads back the value written in the constructor: numbers after converting them with `Number()` and truncating them toward zero; a `progress` not given is `0`, and `indeterminate` is `false`. Every read on the same `ANotification` returns the same object.
- Writable: no. Assigning to it throws `TypeError`; the object is frozen and can't be changed.
- Defaults to `null`: no progress bar.
- `max` and `progress` are a ratio with no unit: `{ max: 100, progress: 30 }` and `{ max: 10, progress: 3 }` draw the same length.

To move the progress bar forward, post a new notification with the same `id` and `tag` to replace it, and set [`onlyAlertOnce`](onlyalertonce.md); otherwise it alerts on every update.

### Invalid values

An invalid value in the constructor throws:

- Not an object: `TypeError: Failed to construct 'ANotification': options.progress must be an object, got 50`
- `max` not given, or `max` or `progress` can't be converted to a finite number: `TypeError: Failed to construct 'ANotification': options.progress.max: expected a finite number, got undefined`
- `max` is negative or too large: `RangeError: Failed to construct 'ANotification': options.progress.max must be between 0 and 2147483647, got -1`
- `progress` isn't between 0 and `max`: `RangeError: Failed to construct 'ANotification': options.progress.progress must be between 0 and 100, got 150` (when `max` is 100)

## Examples

### Download progress

```js
const n = new ANotification({
  channelId: 'downloads',
  contentTitle: 'Downloading report.pdf',
  progress: { max: 100, progress: 45 },
  onlyAlertOnce: true,
  ongoing: true,
});
console.log(JSON.stringify(n.progress));
```

**Result**: The console prints `{"max":100,"progress":45,"indeterminate":false}`.

### Unknown duration

```js
const n = new ANotification({
  channelId: 'downloads',
  contentTitle: 'Preparing',
  progress: { max: 0, indeterminate: true },
});
console.log(n.progress?.indeterminate);
```

**Result**: The console prints `true`.

## Corresponding Android API

`Notification.Builder.setProgress(int max, int progress, boolean indeterminate)`. The three arguments are written as one object. Java removes the progress bar with `setProgress(0, 0, false)`; here it is `progress: null`.

## See also

- [`onlyAlertOnce`](onlyalertonce.md)
- [`ongoing`](ongoing.md)
- [`notify()`](../notification-manager/notify.md): replace a notification with the same `id` and `tag`
