---
type: reference
native: "android.view.View#setSoundEffectsEnabled"
---

# `View`: `isSoundEffectsEnabled` property

The **`isSoundEffectsEnabled`** property says whether the system's click sound plays when this view is tapped.

## Value

A boolean.

- Readable: yes.
- Writable: yes. It can be written while the view is free.
- Default: `true`.

### Invalid values

There are no invalid values: the value you write is converted with `Boolean()`. Writing `1` gives `true`, writing `''` or `null` gives `false`, and writing the string `'false'` gives `true`.

## Examples

```js
const pad = new TextView();
pad.text = 'Silent button';
pad.addEventListener('click', () => console.log('Tapped'));
pad.isSoundEffectsEnabled = false;
console.log(pad.isSoundEffectsEnabled);
```

**Effect**: The console prints `false`. After `pad` is put in an activity, tapping it still dispatches `click` and doesn't play the click sound.

## Corresponding Android API

`View.setSoundEffectsEnabled(boolean)` and `View.isSoundEffectsEnabled()`, combined into one read-write property.

## See also

- [`isHapticFeedbackEnabled`](ishapticfeedbackenabled.md)
- [`click` event](click-event.md)
