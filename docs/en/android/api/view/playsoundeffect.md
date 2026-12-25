---
type: reference
native: "android.view.View#playSoundEffect"
---

# `View`: `playSoundEffect()` method

The **`playSoundEffect()`** method plays one of the system's sound effects, such as the click sound.

## Syntax

```
playSoundEffect(soundConstant)
```

### Parameters

**`soundConstant`**

Which sound to play, one of the strings below. Each sound belongs to an occasion; what it actually sounds like is up to the system.

| Value | Occasion |
| --- | --- |
| `'click'` | Something was tapped |
| `'navigationLeft'` | Focus moved left with the arrow keys of a keyboard or remote |
| `'navigationUp'` | Focus moved up |
| `'navigationRight'` | Focus moved right |
| `'navigationDown'` | Focus moved down |
| `'navigationRepeatLeft'` | An arrow key is held down and focus keeps moving left. Android 12 and later only |
| `'navigationRepeatUp'` | Focus keeps moving up. Android 12 and later only |
| `'navigationRepeatRight'` | Focus keeps moving right. Android 12 and later only |
| `'navigationRepeatDown'` | Focus keeps moving down. Android 12 and later only |

On Android 11, the ones marked "Android 12 and later only" throw `TypeError`.

### Return value

None (`undefined`).

### Exceptions

The argument is checked first, then whether the view is in an activity: when the argument is wrong, `TypeError` is thrown even if the view is free.

**`TypeError`**

- No argument passed: `Failed to execute 'playSoundEffect' on 'View': 1 argument required, but only 0 present.`
- The name isn't recognized, for example `'beep'`. The error lists all the names available on this phone; on Android 12 and above it is:

  ```
  playSoundEffect has no value "beep"; expected one of: click / navigationLeft / navigationUp / navigationRight / navigationDown / navigationRepeatLeft / navigationRepeatUp / navigationRepeatRight / navigationRepeatDown
  ```

**`DOMException`**

Called while the view is free, throws `InvalidStateError`: `Failed to execute 'playSoundEffect': the view is not attached to an activity`.

## Description

- When the view's [`isSoundEffectsEnabled`](issoundeffectsenabled.md) is `false`, or the user has turned off touch sounds in the system settings, nothing sounds and nothing is thrown.
- When the user taps a view that has a [`click`](click-event.md) listener, the system plays the click sound itself, and there is no need to call this. It is for places where the system makes no sound of its own, such as a tap you work out from touch events yourself, or swiping to the next page.

## Examples

```js
application.addEventListener('activitycreate', (e) => {
  const pager = new FrameLayout();
  e.activity.contentView = pager;
  console.log(pager.playSoundEffect('click'));
});
```

**Effect**: The console prints `undefined`. With touch sounds on in the system settings, the phone plays a click sound.

```js
const free = new View();
try {
  free.playSoundEffect('click');
} catch (err) {
  if (err instanceof DOMException) console.log(err.name);
}
```

**Result**: The console prints `InvalidStateError`: `free` hasn't been put in an activity.

## Corresponding Android API

`View.playSoundEffect(int)`. The sound is a `SoundEffectConstants` constant, written as a camelCase string with a lowercase first letter (`NAVIGATION_LEFT` → `'navigationLeft'`). Java does nothing when the view isn't in a window; here, `InvalidStateError` is thrown.

## See also

- [`isSoundEffectsEnabled`](issoundeffectsenabled.md): whether a click sound plays on a click
- [`performHapticFeedback()`](performhapticfeedback.md): vibrate once
- [`click` event](click-event.md)
