---
type: reference
native: "android.widget.Toast#show"
---

# `Toast`: `show()` method

The **`show()`** method hands the toast to the system and puts it in the system's toast queue; when its turn comes, it appears on screen.

## Syntax

```
show()
```

### Parameters

None.

### Return value

None (`undefined`). The [`show`](show-event.md) event is dispatched when the toast appears.

### Exceptions

None.

## Description

- What is handed to the system is the [`text`](text.md) and [`duration`](duration.md) at the moment of the call. Changing them afterward doesn't change this showing.
- The system shows one toast at a time. Its turn comes after the toasts ahead of it have gone away, and `duration` counts from when it appears.
- Calling `show()` again while the toast is waiting or showing doesn't show it a second time, and its place in the queue doesn't change.
- Calling `show()` after the toast has gone away shows it again.
- An App can have at most 5 toasts in the queue, counting the one that is showing. `show()` on a sixth doesn't throw, but the system doesn't take it: it doesn't show, and neither `show` nor `close` is dispatched.
- No activity is needed, and the toast is not put in any activity.
- While the App is not in the foreground, the system doesn't show the toasts of an App without notification permission: from Android 13 that is an App not granted `POST_NOTIFICATIONS`, and on 12 and earlier an App whose notifications the user turned off in Settings. While the App has no activity in the foreground, the system also limits how many toasts it shows in a period of time. In both cases the toast doesn't show and no event is dispatched.
- From the call to `show()` until [`close`](close-event.md) arrives, the runtime keeps the toast. It doesn't need to be stored in a variable to get `show` and `close`.

## Examples

```js
const copied = new Toast({ text: 'Copied' });
copied.addEventListener('show', () => {
  console.log('Appeared');
});
copied.show();
copied.show();
```

**Effect**: "Copied" appears once on screen and goes away after about 2 seconds; the console prints `Appeared` once.

```js
new Toast({ text: 'First' }).show();
new Toast({ text: 'Second', duration: 'long' }).show();
```

**Effect**: "First" shows for about 2 seconds, and after it goes away "Second" shows for about 3.5 seconds.

## Corresponding Android API

`Toast.show()`.

## See also

- [`cancel()`](cancel.md): take it away early, or out of the queue
- The [`show`](show-event.md) event: the toast appeared
