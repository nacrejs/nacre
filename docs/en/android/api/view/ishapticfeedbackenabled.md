---
type: reference
native: "android.view.View#setHapticFeedbackEnabled"
---

# `View`: `isHapticFeedbackEnabled` property

The **`isHapticFeedbackEnabled`** property says whether operations on this view come with haptic feedback (vibration), such as the system vibrating once on a long press.

## Value

A boolean.

- Readable: yes.
- Writable: yes. It can be written while the view is free.
- Default: `true`.
- When it is `false`, [`performHapticFeedback()`](performhapticfeedback.md) doesn't vibrate and returns `false`, unless the call carries `{ ignoreViewSetting: true }`.

### Invalid values

There are no invalid values: the value you write is converted with `Boolean()`. Writing `1` gives `true`, writing `''` or `null` gives `false`, and writing the string `'false'` gives `true`.

## Examples

```js
application.addEventListener('activitycreate', (e) => {
  const key = new TextView();
  key.text = 'Key';
  key.isHapticFeedbackEnabled = false;
  e.activity.contentView = key;
  console.log(key.performHapticFeedback('confirm'));
});
```

**Result**: The console prints `false`: haptic feedback is turned off for this view.

## Corresponding Android API

`View.setHapticFeedbackEnabled(boolean)` and `View.isHapticFeedbackEnabled()`, combined into one read-write property.

## See also

- [`performHapticFeedback()`](performhapticfeedback.md)
- [`isSoundEffectsEnabled`](issoundeffectsenabled.md)
