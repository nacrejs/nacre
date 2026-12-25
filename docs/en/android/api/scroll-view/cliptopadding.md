---
type: reference
native: "android.view.ViewGroup#setClipToPadding"
---

# `ScrollView`: `clipToPadding` property

The **`clipToPadding`** property decides whether the content is clipped when it scrolls into the padding of the `ScrollView`.

Padding is the blank space left between a view's edge and its content; see [`paddingTop`](../view/paddingtop.md).

## Value

A boolean.

- Readable: yes.
- Writable: yes. It can be written while the view is free.
- Default: `true`: the content is drawn only inside the padding, and the part that scrolls into the padding can't be seen.
- Writes are converted with `Boolean()`.
- When it is `false`, the content is drawn even when it scrolls into the padding. A common use is a `ScrollView` that fills the screen and uses padding to stay clear of the status bar: the content starts below the status bar, and when scrolling up it slides under the status bar.

## Examples

```js
application.addEventListener('activitycreate', (e) => {
  const activity = e.activity;
  const scroller = new ScrollView();
  scroller.clipToPadding = false;
  const column = new LinearLayout();
  column.orientation = 'vertical';
  for (let i = 1; i <= 60; i++) {
    const row = new TextView();
    row.text = 'Row ' + i;
    row.textSize = 20;
    column.addView(row);
  }
  scroller.contentView = column;
  activity.contentView = scroller;

  activity.addEventListener('windowinsetschange', () => {
    const insets = activity.windowInsets;
    if (insets === null) return;
    scroller.paddingTop = insets.systemBars.top;
    scroller.paddingBottom = insets.systemBars.bottom;
  });
});
```

**Effect**: At first row 1 is below the status bar and isn't covered; when scrolling up, the content slides under the status bar and isn't cut off at the status bar's lower edge.

## Corresponding Android API

`ViewGroup.setClipToPadding(boolean)` and `getClipToPadding()`. Java's `ScrollView` is a `ViewGroup`, and this member is inherited from `ViewGroup`; JS's `ScrollView` is not a `ViewGroup`, so this member is defined on it separately.

## See also

- [`clipChildren`](clipchildren.md)
- [Staying clear of the system bars and the display cutout](../../guides/window-insets.md)
- [Making a scrollable activity](../../guides/scrolling.md#letting-the-content-scroll-under-the-system-bars)
