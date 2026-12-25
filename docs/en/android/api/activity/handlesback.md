---
type: reference
native: "androidx.activity.OnBackPressedCallback#setEnabled"
---

# `Activity`: `handlesBack` property

The **`handlesBack`** property decides whether this activity's back key and back gesture are handled by JS or left to the system.

The back gesture is swiping in from the left or right edge of the screen. The back key is the back button on the three-button navigation bar.

## Value

A boolean. Default `false`.

- **Readable**: what you read is the value you wrote.
- **Writable**: converted by truthiness. `'false'` gives `true`, and `0` and `null` give `false`.
- **`false`**: the system goes back in its own way, and no back events are dispatched on the activity.
- **`true`**: the system doesn't go back; instead [`backstart`](backstart-event.md), [`backprogress`](backprogress-event.md), [`back`](back-event.md), and [`backcancel`](backcancel-event.md) are dispatched on the activity, and JS decides in the callback what to do: close an overlay, go back to the previous screen, or do nothing.
- **Set it ahead of time.** The system needs to know before the user starts swiping whether this activity handles back, so it can decide which back animation to play. None of the back events can be canceled: whether back is handled is decided by the value of this property before the back.
- Only JS changes it, so there is no change event.

How the system goes back when it is `false`:

| How the activity was opened | After back key or back swipe |
| --- | --- |
| Started with adb from a computer | The activity finishes: [`activitydestroy`](../application/activitydestroy-event.md) is dispatched on `application`. The process is still there; opening the app again gives a new activity, and `main.js` doesn't run again |
| Opened by the user tapping the icon on the home screen (Android 12 and later) | The app goes to the background and the activity doesn't finish |

### After the activity is destroyed

Still readable and writable, but no longer has any effect.

## Examples

### When the activity has an overlay, back closes the overlay first

```js
application.addEventListener('activitycreate', (e) => {
  const activity = e.activity;
  const root = new FrameLayout();
  const sheet = new TextView();
  sheet.text = 'Overlay';
  sheet.paddingTop = 80;
  activity.contentView = root;

  const openSheet = () => {
    root.addView(sheet);
    activity.handlesBack = true;
  };
  const closeSheet = () => {
    root.removeView(sheet);
    activity.handlesBack = false;
  };

  activity.addEventListener('back', closeSheet);
  openSheet();
});
```

**Effect**: When the activity is shown, the overlay is on top. Pressing back once closes the overlay and the app doesn't leave; pressing back again, the system goes back in its own way.

## Corresponding Android API

`OnBackPressedCallback` of AndroidX, added to the activity's `getOnBackPressedDispatcher()`. `handlesBack` is the `isEnabled()` / `setEnabled()` of this callback; the four methods of the callback are four events in JS.

## See also

- [Handle the back key and back gesture](../../guides/back.md)
- [`back`](back-event.md), [`backstart`](backstart-event.md), [`backprogress`](backprogress-event.md), [`backcancel`](backcancel-event.md)
- [`BackEvent`](../back-event.md)
