---
type: reference
native: "android.graphics.drawable.AnimatedImageDrawable#stop"
---

# `AnimatedImageDrawable`: `stop()` method

The **`stop()`** method makes the animated image stop playing.

## Syntax

```
stop()
```

### Parameters

None.

### Return value

None (`undefined`).

### Exceptions

None. Calling it when the animated image isn't playing or hasn't been written to any view doesn't throw either.

## Description

- Right after the call, [`isRunning`](isrunning.md) is `false`.
- Stopping while it is playing dispatches [`animationend`](animationend-event.md). An animated image whose `repeatCount` is `'infinite'` can only be stopped this way.
- When the same animated image is used on several views, all the views stop together.

## Examples

```js
const d = await AImageDecoder.decodeDrawable('images/spin.gif');
if (d instanceof AnimatedImageDrawable) {
  d.repeatCount = 'infinite';
  d.addEventListener('animationend', () => console.log('Stopped'));
  d.start();
  setTimeout(() => d.stop(), 3000);
}
```

**Effect**: After `d` is written to a view that is on an activity, the animated image loops for 3 seconds and then stops, and the console prints `Stopped`.

## Corresponding Android API

`AnimatedImageDrawable.stop()`.

## See also

- [`start()`](start.md): starts playing
- [`animationend`](animationend-event.md)
