---
type: reference
native: "android.view.accessibility.AccessibilityManager#isHighContrastTextEnabled"
---

# `AccessibilityManager`: `isHighContrastTextEnabled` property

The read-only **`isHighContrastTextEnabled`** property says whether the user turned on "High contrast text" in the system's accessibility settings. A user turns it on to get stronger contrast between text and its background, so that text is easier to read.

Where the app sets its own text color and background (text over an image, for example), it can switch to colors with stronger contrast while this property is `true`.

> **Note**: This property only exists from Android 16. On Android 11 to 15 it is missing; check `'isHighContrastTextEnabled' in manager` before using it.

## Value

A boolean.

- Readable: yes. Every read asks the system for the current value.
- Writable: no. Assigning to it throws `TypeError`.
- `true`: the user turned on high contrast text.
- `false`: it is off.
- When the user changes the setting, [`highcontrasttextenabledchange`](highcontrasttextenabledchange-event.md) is dispatched.
- Verified on a Pixel 6 (Android 17): it reads `false` while the setting is off; after turning it on in Settings it reads `true`, and after turning it off it is `false` again.

## Examples

```js
application.addEventListener('activitycreate', (e) => {
  const manager = application.accessibilityManager;
  const caption = new TextView(e.activity);
  caption.text = 'Night view';

  function applyContrast() {
    const high = 'isHighContrastTextEnabled' in manager && manager.isHighContrastTextEnabled === true;
    caption.setTextColor(high ? Color.WHITE : Color.argb(0xcc, 0xff, 0xff, 0xff));
    caption.background = high ? new ColorDrawable(Color.BLACK) : null;
  }

  applyContrast();
  manager.addEventListener('highcontrasttextenabledchange', applyContrast);
  e.activity.setContentView(caption);
});
```

**Effect**: Once `caption` is in an activity, when the user turns on high contrast text, the text becomes opaque white on a black background; when they turn it off, it goes back to translucent white text with no background. On Android 11 to 15 it stays translucent white text.

## Corresponding Android API

`AccessibilityManager.isHighContrastTextEnabled()`, turned into a read-only property.

## See also

- [`highcontrasttextenabledchange`](highcontrasttextenabledchange-event.md): when it changes
- [`isAudioDescriptionRequested`](isaudiodescriptionrequested.md): another of the user's accessibility settings
