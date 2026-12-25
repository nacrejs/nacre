---
type: reference
native: "android.widget.TextView#getTextSize"
---

# `TextView`: `resolvedTextSize` property

The read-only **`resolvedTextSize`** property is the text size actually used to draw the text, in dp. It accounts for the system's font size setting and the size shrunk by [`autoSize`](autosize.md).

## Value

A number, or `null`.

- Readable: yes.
- Writable: no. Assigning to it throws `TypeError`.
- `null` while the view is free. It has a value once the view is in an activity, without waiting for layout.
- When [`fontScaling`](fontscaling.md) is `false` and `autoSize` is off, it equals [`textSize`](textsize.md).
- When the system font size is at its default, it also equals `textSize`. After the user makes the system font larger, text with `fontScaling` set to `true` reads larger than `textSize`: on a Pixel 6, with the system font at 2x, text with a `textSize` of 14 reads 26.
- After the user changes the system's font size, the runtime sets the text size again, and reading it then gives the new value. To know that this happened, listen for the activity's [`configurationchange`](../activity/configurationchange-event.md).

## Examples

```js
application.addEventListener('activitycreate', (e) => {
  const label = new TextView();
  label.text = 'Size';
  label.textSize = 16;
  console.log(label.resolvedTextSize);
  e.activity.contentView = label;
  console.log(label.resolvedTextSize);
});
```

**Result**: The console first prints `null` (not in an activity yet), then `16` (when the system font size is at its default).

## Corresponding Android API

`TextView.getTextSize()`. Java returns pixels; here it is converted to dp.

## See also

- [`textSize`](textsize.md): the text size you write
- [Units](../units.md#text-size-dp-following-the-systems-font-size)
