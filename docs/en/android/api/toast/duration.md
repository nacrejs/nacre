---
type: reference
native: "android.widget.Toast#setDuration"
---

# `Toast`: `duration` property

The **`duration`** property is how long the toast stays on screen.

## Value

A string, one of:

| Value | Effect |
| --- | --- |
| `'short'` | Shows for about 2 seconds |
| `'long'` | Shows for about 3.5 seconds |

The time from the [`show`](show-event.md) event to the [`close`](close-event.md) event is a little longer; the extra is the appearing and disappearing animations. Measured on a Pixel 6 (Android 17): about 2.6 seconds for `'short'` and about 4.1 seconds for `'long'`.

- Readable: yes. What you read back is the value you wrote.
- Writable: yes. It can be written at any time.
- Default: `'short'`.
- It is handed to the system when [`show()`](show.md) is called. Changing it while the toast is showing doesn't change the one showing; the next `show()` uses the new duration.
- The time counts from when the toast appears, not including the time it waits in the queue.
- With an accessibility service such as a screen reader turned on, the system may show the toast longer, following the user's settings.

### Invalid values

A value that is not one of the two names (including `null` and `undefined`) doesn't take effect, the value stays unchanged, and the console logs a warning:

```
[Nacre] duration has no value "medium"; expected one of: short / long, ignored
```

## Examples

```js
const notice = new Toast({ text: 'Switched to offline mode' });
console.log(notice.duration);
notice.duration = 'long';
console.log(notice.duration);
notice.show();
```

**Effect**: The console prints `short` first, then `long`; the toast shows for about 3.5 seconds.

## Corresponding Android API

`Toast.setDuration(int)` and `getDuration()`. Java's `LENGTH_SHORT` and `LENGTH_LONG` are `'short'` and `'long'` in JS. Java shows any other integer like `LENGTH_SHORT`; in JS a misspelled value doesn't take effect.

## See also

- [`text`](text.md): the text to show
- The [`close`](close-event.md) event: the toast went away
