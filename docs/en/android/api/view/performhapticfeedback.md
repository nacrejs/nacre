---
type: reference
native: "android.view.View#performHapticFeedback"
---

# `View`: `performHapticFeedback()` method

The **`performHapticFeedback()`** method makes the phone vibrate once in a system-defined pattern (haptic feedback).

## Syntax

```
performHapticFeedback(feedbackConstant)
performHapticFeedback(feedbackConstant, { ignoreViewSetting, ignoreGlobalSetting })
```

### Parameters

**`feedbackConstant`**

The vibration pattern, one of the strings below. Each pattern corresponds to a use case, and exactly how it vibrates is up to the system.

| Value | Use case |
| --- | --- |
| `'longPress'` | Something was long-pressed |
| `'virtualKey'` | A virtual key on the screen was pressed |
| `'virtualKeyRelease'` | A virtual key on the screen was released |
| `'keyboardTap'` | A key on the soft keyboard was pressed |
| `'keyboardPress'` | The same as `'keyboardTap'` |
| `'keyboardRelease'` | A key on the soft keyboard was released |
| `'clockTick'` | Each step when choosing hours or minutes on a clock |
| `'contextClick'` | A context click was performed on something (a right mouse click, or a click while holding the stylus button) |
| `'textHandleMove'` | Dragging a handle of a text selection |
| `'gestureStart'` | A gesture started |
| `'gestureEnd'` | A gesture ended |
| `'confirm'` | An operation succeeded, a confirmation |
| `'reject'` | An operation failed, a rejection |
| `'noHaptics'` | No vibration. Only from Android 14 |
| `'toggleOn'` | A switch was turned on. Only from Android 14 |
| `'toggleOff'` | A switch was turned off. Only from Android 14 |
| `'gestureThresholdActivate'` | A gesture passed the position where it takes effect (for example a swipe to delete went past halfway). Only from Android 14 |
| `'gestureThresholdDeactivate'` | A gesture went back within the position where it takes effect. Only from Android 14 |
| `'dragStart'` | Dragging something started. Only from Android 14 |
| `'segmentTick'` | A control divided into several steps moved to another step. Only from Android 14 |
| `'segmentFrequentTick'` | A control with very dense steps moved to another step. Only from Android 14 |

On Android 13 and earlier, the ones marked "Only from Android 14" throw `TypeError`.

**`options.ignoreViewSetting`**

Optional boolean, converted with `Boolean()`. When it is `true`, it vibrates even if the view's [`isHapticFeedbackEnabled`](ishapticfeedbackenabled.md) is `false`. The default is `false`.

**`options.ignoreGlobalSetting`**

Optional boolean, converted with `Boolean()`. When it is `true`, it vibrates even if the user has turned off haptic feedback in the system settings. From Android 13, the system ignores this for apps. The default is `false`.

When the whole options is `null` or omitted, it is the same as an empty object.

### Return value

A boolean: `true` if the system performed the vibration, and `false` if it didn't.

When the view's `isHapticFeedbackEnabled` is `false` and `ignoreViewSetting: true` isn't passed, it returns `false`.

### Exceptions

The arguments are checked first, then whether the view is on an activity: when an argument is wrong, `TypeError` is thrown even if the view is free.

**`TypeError`**

- No argument passed: `Failed to execute 'performHapticFeedback': 1 argument required, but only 0 present.`
- The pattern isn't recognized, for example `'buzz'`. The error lists all the names available on this phone; on Android 14 and above it is:

  ```
  performHapticFeedback has no value "buzz"; expected one of: noHaptics / longPress / virtualKey / keyboardTap / keyboardPress / clockTick / contextClick / keyboardRelease / virtualKeyRelease / textHandleMove / gestureStart / gestureEnd / confirm / reject / toggleOn / toggleOff / gestureThresholdActivate / gestureThresholdDeactivate / dragStart / segmentTick / segmentFrequentTick
  ```

- options isn't an object, for example a number is passed: `performHapticFeedback: parameter is not of type 'object', got 5`.

**`DOMException`**

Called while the view is free, throws `InvalidStateError`: `Failed to execute 'performHapticFeedback': the view is not attached to an activity`.

## Examples

```js
application.addEventListener('activitycreate', (e) => {
  const save = new TextView();
  save.text = 'Save';
  save.addEventListener('click', () => {
    const vibrated = save.performHapticFeedback('confirm');
    console.log(vibrated);
  });
  e.activity.contentView = save;
});
```

**Effect**: Tapping `save` makes the phone vibrate once in the "confirm" pattern, and the console prints `true` or `false`.

```js
application.addEventListener('activitycreate', (e) => {
  const key = new TextView();
  key.text = 'Key';
  key.isHapticFeedbackEnabled = false;
  e.activity.contentView = key;
  console.log(key.performHapticFeedback('confirm'));
  console.log(typeof key.performHapticFeedback('confirm', { ignoreViewSetting: true }));
});
```

**Result**: The console prints `false` and `boolean`: with the view's haptic feedback turned off it doesn't vibrate; with `ignoreViewSetting: true` the call goes through as usual.

## Corresponding Android API

`View.performHapticFeedback(int, int)`. The pattern is a constant of `HapticFeedbackConstants`, written as a camelCase string with a lowercase first letter (`LONG_PRESS` → `'longPress'`); the two flags `FLAG_IGNORE_VIEW_SETTING` and `FLAG_IGNORE_GLOBAL_SETTING` are replaced by two booleans in options.

## See also

- [`isHapticFeedbackEnabled`](ishapticfeedbackenabled.md)
- [Enums](../enums.md)
- [Responding to touch and gestures](../../guides/touch.md#vibrating-once)
