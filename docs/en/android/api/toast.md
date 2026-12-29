---
type: reference
native: android.widget.Toast
status: partial
---

# `Toast`

**`Toast`** represents a text hint the system shows: one short line of text that the system shows for a few seconds and then takes away by itself. The system draws it above every activity, and it doesn't belong to any activity.

A `Toast` is created with options and doesn't need an activity: it can be shown as soon as it is created. The text and how long it shows are readable and writable properties, handed to the system when you call [`show()`](toast/show.md). The system shows one toast at a time, and the others wait in a queue.

The [`show`](toast/show-event.md) and [`close`](toast/close-event.md) events tell JS when the toast appears on screen and when it goes away. From the call to `show()` until `close` arrives, the runtime keeps the toast, so a toast that isn't stored in any variable still gets both events.

**Inheritance**: [`EventTarget`](event-target.md) → `Toast`

## Constructor

[`Toast()`](toast/constructor.md)

Created with an options object; `text` is required.

## Instance properties

| Property | Description |
| --- | --- |
| [`text`](toast/text.md) | The text to show |
| [`duration`](toast/duration.md) | How long it shows: `'short'` or `'long'` |

## Instance methods

| Method | Description |
| --- | --- |
| [`show()`](toast/show.md) | Hands it to the system to be queued and shown |
| [`cancel()`](toast/cancel.md) | Takes away the toast that is showing, or takes one that is still waiting out of the queue |

## Events

| Event | When it is dispatched |
| --- | --- |
| [`show`](toast/show-event.md) | The toast appeared on screen |
| [`close`](toast/close-event.md) | The toast went away: its time was up, or `cancel()` was called |

## The queue

The system shows one toast at a time. `show()` puts the toast in the system's queue, and its turn comes after the toasts ahead of it have gone away.

- An App can have at most 5 toasts in the queue, counting the one that is showing. `show()` on a sixth doesn't throw, but the system doesn't take it: it doesn't show, and neither `show` nor `close` is dispatched.
- Calling `show()` again while the toast is waiting or showing doesn't show it a second time, and its place in the queue doesn't change.
- After a toast has gone away, `show()` shows it again, with the `text` and `duration` it has at that time.

## Examples

### Show a hint when a button is tapped

Starting from a blank App:

```js
application.addEventListener('activitycreate', (e) => {
  const save = new TextView(e.activity);
  save.text = 'Save';
  save.setTextSize(0, 48);
  save.addEventListener('click', () => {
    new Toast({ text: 'Saved' }).show();
  });
  e.activity.setContentView(save);
});
```

**Effect**: Tapping "Save" shows a line reading "Saved" on screen, which goes away after about 2 seconds. Tapping several times quickly shows the toasts one after another.

### Do the next thing after the toast goes away

```js
const done = new Toast({ text: 'Upload complete', duration: 'long' });
done.addEventListener('close', () => {
  console.log('The toast went away');
});
done.show();
```

**Effect**: "Upload complete" shows for about 3.5 seconds; after it goes away the console prints `The toast went away`.

## Corresponding Android API

| Java | JS |
| --- | --- |
| `Toast.makeText(context, "Saved", Toast.LENGTH_SHORT)` | `new Toast({ text: 'Saved' })`, without a context |
| `Toast.LENGTH_SHORT`, `Toast.LENGTH_LONG` | `'short'`, `'long'` |
| `toast.setText("…")` | `toast.text = '…'` |
| `toast.setDuration(Toast.LENGTH_LONG)`, `getDuration()` | `toast.duration` |
| `toast.show()`, `toast.cancel()` | `toast.show()`, `toast.cancel()` |
| `onToastShown()` and `onToastHidden()` of `toast.addCallback()` | The `show` and `close` events |
| `setView()`, `getView()` | None: toasts with a custom view are deprecated from Android 11, and the system doesn't show them while the App is in the background |
| `setGravity()`, `setMargin()` and their getters | None: from Android 11 they have no effect on text toasts |

## See also

- [`EventTarget`](event-target.md): adding and removing listeners
- [`NotificationManager`](notification-manager.md): for a message that should stay in the notification shade and be opened by the user, post a notification
