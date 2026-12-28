---
type: reference
native: "android.app.Notification.Builder#Builder"
---

# `ANotification()` constructor

The **`ANotification()`** constructor creates the content of a notification, an [`ANotification`](../a-notification.md), from an options object.

What it creates is only a value; nothing has been posted yet. It shows only once it is passed to [`notify()`](../notification-manager/notify.md).

## Syntax

```
new ANotification({ channelId })
new ANotification({ channelId, contentTitle, contentText, actions, data, … })
```

### Parameters

Only `channelId` is required. A member whose value is `undefined` counts as not given. The effect of each member is on its property page.

**`options.channelId`**

Required. The channel it goes to: the channel's `id`. A string; other values are converted with `String()`. Can't be an empty string. Whether the channel exists isn't checked when the `ANotification` is created, only at `notify()`. See [`channelId`](channelid.md).

**`options.contentTitle`**, **`options.contentText`**, **`options.subText`**

Optional. The title, the text, and a short piece of text beside the app's name. Strings; other values are converted with `String()`. Not given, or `null`: `null`. See [`contentTitle`](contenttitle.md), [`contentText`](contenttext.md), [`subText`](subtext.md).

**`options.smallIcon`**, **`options.largeIcon`**

Optional. A [`Bitmap`](../bitmap.md). Not given, or `null`: `null`; when `smallIcon` is `null`, the app's icon is used. See [`smallIcon`](smallicon.md), [`largeIcon`](largeicon.md).

**`options.autoCancel`**, **`options.ongoing`**, **`options.onlyAlertOnce`**

Optional. Converted with `Boolean()`; `false` when not given. See [`autoCancel`](autocancel.md), [`ongoing`](ongoing.md), [`onlyAlertOnce`](onlyalertonce.md).

**`options.when`**

Optional. A moment in time, in milliseconds since January 1, 1970 (UTC), the same clock as `Date.now()`. Converted with `Number()`; must be a finite number. Not given, or `null`: `null`, meaning the moment it is posted. See [`when`](when.md).

**`options.showWhen`**

Optional. Whether the notification shows the moment in `when`. Converted with `Boolean()`; `false` when not given. See [`showWhen`](showwhen.md).

**`options.category`**

Optional. The category, such as `'msg'` or `'alarm'`. A string; other values are converted with `String()`. Not given, or `null`: `null`. See [`category`](category.md).

**`options.color`**

Optional. The accent color, a 32-bit ARGB integer (such as `Color.BLUE`). Not given, or `null`: `null`. See [`color`](color.md).

**`options.number`**

Optional. How many things this notification stands for, a 32-bit integer. Converted with `Number()`, then truncated toward zero. `0` when not given. See [`number`](number.md).

**`options.visibility`**

Optional. How much shows on the lock screen: one of `'public'`, `'private'`, `'secret'`. `'private'` when not given. See [`visibility`](visibility.md).

**`options.publicVersion`**

Optional. Another `ANotification`, shown on the lock screen in place of this one. Not given, or `null`: `null`. See [`publicVersion`](publicversion.md).

**`options.timeoutAfter`**

Optional. How many milliseconds until it disappears by itself, an integer not less than 1. Converted with `Number()`, then truncated toward zero. Not given, or `null`: `null`, meaning it doesn't disappear by itself. See [`timeoutAfter`](timeoutafter.md).

**`options.progress`**

Optional. A progress bar: `{ max, progress, indeterminate }`. `max` is required and is an integer from 0 to 2147483647; `progress` is an integer from 0 to `max`, `0` when not given; both numbers are converted with `Number()` and truncated toward zero. `indeterminate` is converted with `Boolean()`, `false` when not given. Not given, or `null`: no progress bar. See [`progress`](progress.md).

**`options.style`**

Optional. How it looks when expanded, one of three:

| Form | When expanded |
| --- | --- |
| `{ type: 'bigText', bigText }` | Shows a whole long piece of text |
| `{ type: 'bigPicture', bigPicture }` | Shows a big picture; `bigPicture` is a `Bitmap` and is required |
| `{ type: 'inbox', lines }` | Shows a few lines of text; `lines` is an array of strings |

All three can also have `bigContentTitle` (the title when expanded) and `summaryText` (a line at the bottom when expanded), strings or `null`. Not given, or `null`: no style. See [`style`](style.md).

**`options.actions`**

Optional. The buttons on the notification, at most 3. An array whose items are `{ id, title }`: `id` becomes the [`action`](../notification-event/action.md) in the event when the button is tapped, and `title` is the text on the button. Both are required and are non-empty strings; other values are converted with `String()`. An empty array when not given. See [`actions`](actions.md).

**`options.data`**

Optional. The data that comes back when the notification is tapped or swiped away: strings, finite numbers, booleans, arrays and plain objects, and arrays and objects may only contain these. A property of an object whose value is `undefined` counts as not written. Not given, or `null`: `null`. See [`data`](data.md).

### Return value

A new `ANotification`, frozen. Every property reads back the value written here (after conversion); members not given have the defaults written above.

### Exceptions

When an exception is thrown, nothing is created.

**`TypeError`**

- No argument: `Failed to construct 'ANotification': 1 argument required, but only 0 present.`
- The argument isn't an object, for example a string: `Failed to construct 'ANotification': options must be an object, got "orders"`
- `channelId` not given: `Failed to construct 'ANotification': options.channelId is required`. This is also the error when the argument is `null` or `undefined`.
- `channelId` is an empty string: `Failed to construct 'ANotification': options.channelId is empty`
- `smallIcon` isn't a `Bitmap`: `Failed to construct 'ANotification': options.smallIcon must be a Bitmap, got Object`. The same for `largeIcon`.
- `when` can't be converted to a finite number: `Failed to construct 'ANotification': options.when must be a finite number, got "today"`
- `color` isn't a finite number: `Failed to construct 'ANotification': options.color must be a finite ARGB color integer, got "#GGG"`
- `number` or `timeoutAfter` can't be converted to a finite number: for example `Failed to construct 'ANotification': options.number: expected a finite number, got "x"`
- `visibility` isn't one of the three names: `Failed to construct 'ANotification': options.visibility: invalid value "hidden"`
- `publicVersion` isn't an `ANotification`: `Failed to construct 'ANotification': options.publicVersion must be an ANotification, got Object`
- `progress` isn't an object: `Failed to construct 'ANotification': options.progress must be an object, got 50`
- `progress` has no `max`, or `max` or `progress` can't be converted to a finite number: for example `Failed to construct 'ANotification': options.progress.max: expected a finite number, got undefined`
- `style` isn't an object: `Failed to construct 'ANotification': options.style must be an object, got "bigText"`
- `style.type` isn't one of the three: `Failed to construct 'ANotification': options.style: unknown style "media"`
- A `bigPicture` style with no picture: `Failed to construct 'ANotification': options.style.bigPicture is required`; a picture that isn't a `Bitmap`: `Failed to construct 'ANotification': options.style.bigPicture must be a Bitmap, got Object`
- The `lines` of an `inbox` style isn't an array: `Failed to construct 'ANotification': options.style.lines must be an array of strings, got undefined`
- `actions` isn't an array: `Failed to construct 'ANotification': options.actions must be an array, got "reply"`
- A button isn't an object: `Failed to construct 'ANotification': an action must be an object, got "reply"`
- A button has no `id`: `Failed to construct 'ANotification': action.id is required`; `id` is an empty string: `Failed to construct 'ANotification': action.id is empty`. The same for `title`.

**`RangeError`**

- More than 3 `actions`: `Failed to construct 'ANotification': at most 3 actions, got 4`
- `number` is outside the 32-bit integer range: `Failed to construct 'ANotification': options.number must be between -2147483648 and 2147483647, got 2147483648`
- `timeoutAfter` is less than 1: `Failed to construct 'ANotification': options.timeoutAfter must be between 1 and 9007199254740991, got 0`
- `progress.max` is negative or too large: `Failed to construct 'ANotification': options.progress.max must be between 0 and 2147483647, got -1`
- `progress.progress` isn't between 0 and `max`: `Failed to construct 'ANotification': options.progress.progress must be between 0 and 100, got 150` (when `max` is 100)

**[`DOMException`](../dom-exception.md)**

- `name` is `'DataCloneError'`: `data` contains a value that can't be carried. For the messages, see [`data`](data.md#invalid-values).

## Examples

### Only the required member

```js
const n = new ANotification({ channelId: 'orders' });
console.log(n.contentTitle, n.autoCancel, n.visibility, n.number, n.actions.length, n.data);
```

**Result**: The console prints `null false private 0 0 null`.

### Invalid values

```js
try {
  new ANotification({
    channelId: 'orders',
    actions: [
      { id: 'a', title: 'One' }, { id: 'b', title: 'Two' },
      { id: 'c', title: 'Three' }, { id: 'd', title: 'Four' },
    ],
  });
} catch (err) {
  if (err instanceof Error) console.log(err.name, err.message);
}
```

**Result**: The console prints `RangeError Failed to construct 'ANotification': at most 3 actions, got 4`.

## Corresponding Android API

`new Notification.Builder(Context, String channelId)`, then each setter, then `build()`. Here everything is written in one options object, and what the constructor returns is the built notification. The intents for tapping and swiping away a notification (`setContentIntent()`, `setDeleteIntent()`) are set by the runtime and aren't in the options.

## See also

- [`ANotification`](../a-notification.md)
- [`notify()`](../notification-manager/notify.md): post it
