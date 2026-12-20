---
type: reference
native: UIActivityIndicatorView.color
---

# `UIActivityIndicatorView`: `color` property

The **`color`** property is the color of the activity indicator.

## Value

A [`UIColor`](../ui-color.md) object, or `null`.

- Readable and writable.
- The default is `UIColor.secondaryLabelColor`, a gray that changes with light and dark mode.
- Accepts only a `UIColor` object or `null` on write; reading returns a `UIColor` object (writing `null` restores the default color, and reading afterward returns `UIColor.secondaryLabelColor`).
- Changing the style doesn't change the color.
- There's no change event. Only the app's own code changes it.
- What the color looks like on screen is **not verified in the simulator**.

### Invalid values

Writing a non-`UIColor` value (other than `null`) throws `TypeError`; see [Colors](../ui-color.md#type-validation).

## Examples

```js
const spinner = new UIActivityIndicatorView();
spinner.color = UIColor.systemRedColor;
console.log(spinner.color === UIColor.systemRedColor);
spinner.color = null;
console.log(spinner.color === UIColor.secondaryLabelColor);
```

**Result**: First prints `true`, and the indicator is red. After writing `null` it prints `true`, and the indicator returns to the default gray.

For a white indicator on a dark background, write `spinner.color = UIColor.whiteColor`.

## Corresponding iOS API

`UIActivityIndicatorView.color`.

## See also

- [Colors](../ui-color.md): available colors and type validation
