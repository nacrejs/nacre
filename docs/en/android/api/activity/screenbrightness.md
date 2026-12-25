---
type: reference
native: "android.view.WindowManager.LayoutParams#screenBrightness"
---

# `Activity`: `screenBrightness` property

The **`screenBrightness`** property is the screen brightness while this activity is in the foreground. Activities that show a QR code or barcode for someone else to scan often turn it up to full.

## Value

A number from 0 to 1, or `null`:

| Value | Effect |
| --- | --- |
| 0 to 1 | While this activity is in the foreground, the screen uses this brightness. 0 is the darkest, 1 the brightest. It has no unit; it is a fraction from darkest to brightest |
| `null` | Follows the system's brightness setting, auto-brightness included |

- Readable: yes. What you read back is the value you wrote: writing `0.3` reads back `0.3`.
- Writable: yes. The value you write is converted with `Number()`: writing `'1'` gives `1`. Writing `undefined` is the same as writing `null`.
- Default: `null`.
- It doesn't change the brightness in the system settings. When the activity leaves the foreground or is closed, the screen goes back to the system's brightness.
- Only JS changes it, so there is no change event.
- After the activity is destroyed it can still be read and written, reading back the last value written, but it no longer has any effect.

### Invalid values

It throws, and the value doesn't change.

When the converted value isn't a finite number, it throws `TypeError`:

```
TypeError: screenBrightness: expected a finite number or null, got "abc"
```

When it is less than 0 or greater than 1, it throws `RangeError`:

```
RangeError: screenBrightness: expected a number between 0 and 1, got 1.5
```

## Examples

```js
application.addEventListener('activitycreate', (e) => {
  const activity = e.activity;
  activity.screenBrightness = 1;
  console.log(activity.screenBrightness);
  activity.screenBrightness = null;
  console.log(activity.screenBrightness);
});
```

**Result**: The console prints `1`, then `null`.

## Corresponding Android API

The window parameter `WindowManager.LayoutParams.screenBrightness`. Java uses a number less than 0 (`BRIGHTNESS_OVERRIDE_NONE`, −1) to mean following the system; here it is `null`. After changing the parameters Java has to hand them back with `getWindow().setAttributes(attrs)`; here you write the property directly.

## See also

- [`isSecure`](issecure.md): keep this activity out of screenshots and screen recordings
- [`keepScreenOn`](../view/keepscreenon.md): keep the screen from turning off by itself
