---
type: reference
native: "android.graphics.Insets#right"
---

# `Insets`: `right` property

The read-only **`right`** property is how much the right side takes up toward the inside, in [dp](../units.md).

## Value

A number, which can be fractional.

- Readable: yes.
- Writable: no. Assigning to it throws `TypeError`.
- The values in window insets are always finite numbers that are not less than 0.
- `Insets` is a snapshot; this value doesn't change after you get it.
- It is the right side of the screen and doesn't change with the writing direction of the language. When you write it into `paddingStart` or `paddingEnd`, start is the right side in right-to-left languages; see [Units](../units.md#left-and-right-versus-start-and-end).
- On a Pixel 6 (Android 17) in portrait, the right of [`systemBars`](../window-insets/systembars.md) is 0. In landscape the camera cutout moves to the side; look at that side of [`displayCutout`](../window-insets/displaycutout.md).

## Examples

```js
application.addEventListener('activitycreate', (e) => {
  const activity = e.activity;
  const root = new LinearLayout();
  activity.contentView = root;
  activity.addEventListener('windowinsetschange', () => {
    const insets = activity.windowInsets;
    if (insets === null) return;
    const rtl = activity.configuration.layoutDirection === 'rtl';
    if (rtl) root.paddingStart = insets.systemBars.right;
    else root.paddingEnd = insets.systemBars.right;
  });
});
```

**Effect**: The right side of `root` is inset by the width the system bars take up. On a Pixel 6 this value is 0 in both portrait and landscape; it is not 0 only when the system bars are at the side.

## Corresponding Android API

The `right` field of `android.graphics.Insets`. Java uses integer pixels; here it is dp.

## See also

- [`Insets`](../insets.md)
- [`WindowInsets`](../window-insets.md)
