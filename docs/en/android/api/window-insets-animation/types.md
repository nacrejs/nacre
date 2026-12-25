---
type: reference
native: "android.view.WindowInsetsAnimation#getTypeMask"
---

# `WindowInsetsAnimation`: `types` property

The read-only **`types`** property is which kinds of insets are moving in this animation, for example `['ime']` when the keyboard pops up.

## Value

A frozen array of strings.

- Readable: yes.
- Writable: no. Assigning to it throws `TypeError`. The array is frozen, and its elements can't be changed.
- It doesn't change in the same animation from start to end.
- The elements are the names in the table below, in the order of the table:

| Name | Which kind of insets |
| --- | --- |
| `'statusBars'` | The status bar |
| `'navigationBars'` | The navigation bar |
| `'captionBar'` | The window's caption bar |
| `'ime'` | The soft keyboard |
| `'systemGestures'` | The areas the system uses to recognize gestures |
| `'mandatorySystemGestures'` | The areas the system always uses to recognize gestures |
| `'tappableElement'` | The tappable areas of the system bars |
| `'displayCutout'` | The camera cutout |
| `'systemOverlays'` | What the system shows over the app. Available from Android 14 |

On a Pixel 6 (Android 17, Gboard), the animations for the keyboard popping up, hiding and the screen rotating all have `types` of `['ime']`.

## Examples

```js
application.addEventListener('activitycreate', (e) => {
  const activity = e.activity;
  activity.addEventListener('windowinsetsanimationstart', (ev) => {
    const animation = ev.animation;
    if (animation === null) return;
    if (animation.types.includes('ime')) console.log('The keyboard animation started');
  });
});
```

**Result**: When the activity has an input field, tap it to bring up the keyboard, and it prints `The keyboard animation started`; it prints once more when the keyboard hides.

## Corresponding Android API

`WindowInsetsAnimation.getTypeMask()`. Java returns a bit mask of `WindowInsets.Type`; here it is an array of names, and the names are the method names in `WindowInsets.Type`.

## See also

- [`WindowInsetsAnimation`](../window-insets-animation.md)
- [`WindowInsets`](../window-insets.md)
