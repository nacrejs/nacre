---
type: reference
native: "android.view.WindowManager.LayoutParams#softInputMode"
---

# `Activity`: `softInputAdjust` property

The **`softInputAdjust`** property says whether, when the soft keyboard appears, the system should push the whole activity up so that the focused input is revealed.

When JS makes room for the keyboard itself (for example, making the input bar move with the keyboard), set it to `'resize'` and the system won't push.

## Value

One of these strings:

| Value | Effect |
| --- | --- |
| `'unspecified'` | The system chooses: when the activity has a visible scrollable view it acts as `'resize'`, otherwise as `'pan'` |
| `'resize'` | Doesn't push. The activity doesn't get shorter either; only [`ime`](../window-insets/ime.md) in the window insets changes |
| `'pan'` | Pushes the whole activity up until the line with the cursor is revealed |
| `'nothing'` | Doesn't push |

- Readable: yes. What you read back is the value you wrote.
- Writable: yes.
- Default: `'unspecified'`.
- Only JS changes it, so there is no change event.
- Whichever it is set to, the window insets still change when the keyboard appears and disappears, and [`windowinsetschange`](windowinsetschange-event.md) and the four `windowinsetsanimation…` events are still dispatched.
- After the activity is destroyed it can still be read and written, reading back the last value written, but it no longer has any effect.

Measured on a Pixel 6 (Android 17, Gboard): an input at the very bottom of the activity, no scrollable view in the activity, tapping the input to bring up the keyboard:

| Value | y of the whole activity on the screen (dp) | y of the input (dp) |
| --- | --- | --- |
| `'unspecified'` | 0 → −287.2 | 826.3 → 539.0 |
| `'pan'` | 0 → −287.2 | 826.3 → 539.0 |
| `'resize'` | doesn't move | doesn't move |
| `'nothing'` | doesn't move | doesn't move |

- When pushing, it pushes only until the cursor is revealed: the top edge of the keyboard is at 568 dp, the top edge of the input is pushed to 539 dp, and the lower half of the input is still pressed under the keyboard. To reveal the whole input bar, set it to `'resize'` and move it yourself according to the window insets.
- With `'resize'` the height of the whole activity is still 914.3 dp, the same as when the keyboard is hidden.
- When the activity has a scrollable view, `'unspecified'` behaves as `'resize'`.

### Invalid values

Doesn't throw. The console prints a warning listing all valid names, and the value doesn't change:

```
[Nacre] softInputAdjust has no value "scroll"; expected one of: unspecified / resize / pan / nothing, ignored
```

## Examples

```js
application.addEventListener('activitycreate', (e) => {
  const activity = e.activity;
  activity.softInputAdjust = 'resize';
  console.log(activity.softInputAdjust);
});
```

**Result**: The console prints `resize`. After that, when the keyboard appears on this activity, the system doesn't push the activity, and JS moves things itself according to the window insets. For the complete way to make an input bar move with the keyboard frame by frame, see the example in [`WindowInsetsAnimation`](../window-insets-animation.md#move-an-input-bar-with-the-keyboard).

## Corresponding Android API

The bits of the window parameter `WindowManager.LayoutParams.softInputMode` that handle adjusting, `SOFT_INPUT_ADJUST_*` with the prefix removed: `SOFT_INPUT_ADJUST_RESIZE` is written `'resize'`, and so on. Java sets it in the manifest's `android:windowSoftInputMode` or with `Window.setSoftInputMode()`; here you write it directly on the activity. `SOFT_INPUT_ADJUST_RESIZE` is marked deprecated in Java (a window that fills the whole screen no longer gets shorter), but it is still the "doesn't push" value.

## See also

- [`windowinsetschange`](windowinsetschange-event.md): the insets changed
- [`WindowInsetsAnimation`](../window-insets-animation.md): the frame-by-frame insets while the keyboard appears and disappears
- [Move the interface with the keyboard](../../guides/keyboard.md)
