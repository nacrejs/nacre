---
type: reference
native: UIProgressView.trackTintColor
---

# `UIProgressView`: `trackTintColor` property

The **`trackTintColor`** property is the color of the progress bar's unfilled portion.

## Value

A [`UIColor`](../ui-color.md) object, or `null`.

- Readable and writable.
- Defaults to `null`: not set separately, so the system default color is used.
- Accepts only a `UIColor` object or `null` on write; reads back a `UIColor` object or `null`.
- Writing `null` restores the system default color.
- Either this or [`trackImage`](trackimage.md), not both: writing a color sets `trackImage` to `null`. Writing `null` to the color doesn't affect the image; see [Color or image, not both](../ui-progress-view.md#color-or-image-not-both).
- How the color looks on screen is **not verified in the simulator**.
- There is no change event. Only the app's own code changes it.

### Invalid values

Writing a non-`UIColor` value (other than `null`) throws `TypeError`; see [Colors](../ui-color.md#type-validation).

## Examples

```js
const bar = new UIProgressView();
bar.trackTintColor = UIColor.systemGray5Color;
console.log(bar.trackTintColor === UIColor.systemGray5Color);
```

**Result**: Prints `true`. The progress bar's unfilled portion takes this color.

## Corresponding iOS API

`UIProgressView.trackTintColor`.

## See also

- [`trackImage`](trackimage.md): using an image instead of a color
- [Colors](../ui-color.md): available colors and type validation
