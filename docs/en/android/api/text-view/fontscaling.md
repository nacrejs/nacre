---
type: reference
native: "android.util.TypedValue#COMPLEX_UNIT_SP"
---

# `TextView`: `fontScaling` property

The **`fontScaling`** property says whether the size of the text scales with the font size the user sets in the system settings.

## Value

A boolean.

- Readable: yes.
- Writable: yes. It can be written while the view is free.
- Default: `true`.
- `true`: [`textSize`](textsize.md), [`lineHeight`](lineheight.md), [`firstBaselineToTopHeight`](firstbaselinetotopheight.md), [`lastBaselineToBottomHeight`](lastbaselinetobottomheight.md) and the text sizes in [`autoSize`](autosize.md) scale with the system's font size. The number you write is in dp for when the system font size is at its default.
- `false`: these are fixed dp, no matter how large the user makes the system font.
- These properties always read back the number you wrote, and it doesn't change with the system's font size. For the text size actually used to draw, read [`resolvedTextSize`](resolvedtextsize.md).
- From Android 14 the scaling isn't proportional: large text is scaled less. On a Pixel 6 (Android 17), with the system font set to 2 times, 14 dp text is drawn at 26 dp and 100 dp text stays 100 dp.
- After the user changes the system's font size, the runtime hands these properties of every `TextView` on the activity to the system again with the new setting, and your code doesn't need to handle it. A view put in an activity later is the same size as those already there.
- The system's font size is read from the activity configuration's [`fontScale`](../configuration/fontscale.md), where 1 is the default.

### Invalid values

No error. The value is converted as a truthy or falsy value: `'yes'` gives `true`, and `0` gives `false`.

## Examples

```js
const price = new TextView();
price.text = '¥ 128.00';
price.textSize = 30;
price.fontScaling = false;
console.log(price.textSize, price.fontScaling);
```

**Result**: The console prints `30 false`. After being put in an activity, `price` is drawn at 30 dp no matter how large the system font is.

```js
application.addEventListener('activitycreate', (e) => {
  const activity = e.activity;
  const body = new TextView();
  body.text = 'Body';
  activity.contentView = body;

  activity.addEventListener('configurationchange', () => {
    console.log(activity.configuration.fontScale, body.resolvedTextSize);
  });
});
```

**Effect**: When the user sets the font to 2 times in the system settings and returns to the app, the console prints `2 26` (on a Pixel 6). `body.textSize` is still the default 14.

## Corresponding Android API

The unit of `TextView.setTextSize(int unit, float size)`. When `fontScaling` is `true`, these properties are set with `TypedValue.COMPLEX_UNIT_SP`, and when `false`, with `COMPLEX_UNIT_DIP`. Java doesn't recompute a text size and line height that were already set after the system font size changes; in Nacre the runtime sets them again.

## See also

- [`textSize`](textsize.md): the text size
- [`resolvedTextSize`](resolvedtextsize.md): the text size actually used to draw
- [Units](../units.md#text-size-dp-following-the-systems-font-size)
