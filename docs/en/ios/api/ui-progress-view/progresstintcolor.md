---
type: reference
native: UIProgressView.progressTintColor
---

# `UIProgressView`: `progressTintColor` property

The **`progressTintColor`** property is the color of the progress bar's filled portion.

## Value

A [`UIColor`](../ui-color.md) object, or `null`.

- Readable and writable.
- Defaults to `null`: not set separately, so the system default color is used.
- Accepts only a `UIColor` object or `null` on write; reads back a `UIColor` object or `null`.
- Writing `null` restores the system default color.
- Either this or [`progressImage`](progressimage.md), not both: writing a color sets `progressImage` to `null`. Writing `null` to the color doesn't affect the image; see [Color or image, not both](../ui-progress-view.md#color-or-image-not-both).
- How the color looks on screen is **not verified in the simulator**.
- There is no change event. Only the app's own code changes it.

### Invalid values

Writing a non-`UIColor` value (other than `null`) throws `TypeError`; see [Colors](../ui-color.md#type-validation).

## Examples

```js
const bar = new UIProgressView();
bar.progressTintColor = UIColor.systemGreenColor;
console.log(bar.progressTintColor === UIColor.systemGreenColor);
```

**Result**: Prints `true`. The progress bar's filled portion takes this color.

## Corresponding iOS API

`UIProgressView.progressTintColor`.

## See also

- [`progressImage`](progressimage.md): using an image instead of a color
- [Colors](../ui-color.md): available colors and type validation
