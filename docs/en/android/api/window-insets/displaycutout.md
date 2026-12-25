---
type: reference
native: "android.view.WindowInsets#getInsets"
---

# `WindowInsets`: `displayCutout` property

The read-only **`displayCutout`** property is how much of each of the window's four edges is taken by the display cutout. The display cutout is an area of the screen cut out for the front camera, where no content can be shown: some are a small round hole, others a notch in the middle of the top edge.

## Value

An [`Insets`](../insets.md) whose four edges are in [dp](../units.md) and can be fractional.

- Readable: yes.
- Writable: no. Assigning to it throws `TypeError`.
- On a Pixel 6 (Android 17) in portrait, the cutout is at the top and `top` is about 48.76 dp (128 pixels), as tall as the status bar.
- When the screen is turned to landscape, the cutout moves to the left or right. [`systemBars`](systembars.md) doesn't include the cutout, so in landscape look at both and take the larger value for each edge.
- `WindowInsets` is a snapshot, and a value you have obtained doesn't change. After the screen rotates, the activity dispatches [`windowinsetschange`](../activity/windowinsetschange-event.md), and reading again gives the new value.

## Examples

```js
application.addEventListener('activitycreate', (e) => {
  const activity = e.activity;
  const root = new LinearLayout();
  activity.contentView = root;

  activity.addEventListener('windowinsetschange', () => {
    const insets = activity.windowInsets;
    if (insets === null) return;
    const bars = insets.systemBars;
    const cutout = insets.displayCutout;
    root.paddingTop = Math.max(bars.top, cutout.top);
    root.paddingBottom = Math.max(bars.bottom, cutout.bottom);
    const rtl = activity.configuration.layoutDirection === 'rtl';
    const left = Math.max(bars.left, cutout.left);
    const right = Math.max(bars.right, cutout.right);
    root.paddingStart = rtl ? right : left;
    root.paddingEnd = rtl ? left : right;
  });
});
```

**Effect**: In both portrait and landscape, the content of `root` isn't covered by the status bar, the navigation bar or the cutout. In landscape, the side with the cutout gets extra padding.

## Corresponding Android API

`WindowInsets.getInsets(WindowInsets.Type.displayCutout())`. Java returns integer pixels; here the values are in dp.

## See also

- [`systemBars`](systembars.md)
- [Avoiding the system bars and the display cutout](../../guides/window-insets.md)
