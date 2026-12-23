---
type: reference
native: UIColor
status: partial
---

# `UIColor`

**`UIColor`** represents a color object. Starting in `0.1.0`, every color property and method takes a **`UIColor` instance** directly (or `null` when nullable) and reads back a `UIColor` instance or `null`. Passing a string, number, or any other non-`UIColor` value throws `TypeError`.

```js
const view = new UIView();
view.backgroundColor = UIColor.systemIndigoColor;
const custom = UIColor.colorWithRed(0.345, { green: 0.337, blue: 0.839, alpha: 1 });
```

**Result**: The view's background turns system indigo, and `custom` is a custom RGBA color.

- **Only `UIColor` (or `null`) is accepted**: `#hex`, `rgb()`, and color name strings are no longer parsed by the runtime. If a higher-level framework wants string color syntax, convert strings to `UIColor.colorWithRed()` in JS.
- **System and semantic colors follow Light Mode and Dark Mode automatically**: Dynamic `UIColor` instances such as `UIColor.systemBackgroundColor` and `UIColor.labelColor` adapt when appearance changes; colors on `CALayer` are the exception (see [Light Mode and Dark Mode](#light-mode-and-dark-mode)).

**Inheritance**: `EventTarget` → `NSObject` → `UIColor`

For everyday examples and patterns, see the guide [Setting colors](../guides/colors.md).

## Constructor

`UIColor` can't be created with `new`, and neither can a subclass of it. `new UIColor()` and `new` on a subclass both throw:

```
TypeError: Illegal constructor: UIColor is created by the runtime, not by new
```

Obtain `UIColor` objects from the static properties below or `UIColor.colorWithRed()`.

## Static methods

### `UIColor.colorWithRed(red, options)`

Creates a fixed `UIColor` from red, green, blue, and alpha components in the range `0–1`:

```js
const tint = UIColor.colorWithRed(1, { green: 0.18, blue: 0.33, alpha: 0.35 });
```

## Static properties

There are 51 built-in colors, all read-only, all of type `UIColor`. Reading the same property returns the same native color object.

## Color names you can use

| Group | Properties |
| --- | --- |
| Fixed colors | [`UIColor.blackColor`](ui-color/blackcolor.md) [`UIColor.darkGrayColor`](ui-color/darkgraycolor.md) [`UIColor.lightGrayColor`](ui-color/lightgraycolor.md) [`UIColor.whiteColor`](ui-color/whitecolor.md) [`UIColor.grayColor`](ui-color/graycolor.md) [`UIColor.redColor`](ui-color/redcolor.md) [`UIColor.greenColor`](ui-color/greencolor.md) [`UIColor.blueColor`](ui-color/bluecolor.md) [`UIColor.cyanColor`](ui-color/cyancolor.md) [`UIColor.yellowColor`](ui-color/yellowcolor.md) [`UIColor.magentaColor`](ui-color/magentacolor.md) [`UIColor.orangeColor`](ui-color/orangecolor.md) [`UIColor.purpleColor`](ui-color/purplecolor.md) [`UIColor.brownColor`](ui-color/browncolor.md) [`UIColor.clearColor`](ui-color/clearcolor.md) |
| System colors | [`UIColor.systemRedColor`](ui-color/systemredcolor.md) [`UIColor.systemGreenColor`](ui-color/systemgreencolor.md) [`UIColor.systemBlueColor`](ui-color/systembluecolor.md) [`UIColor.systemOrangeColor`](ui-color/systemorangecolor.md) [`UIColor.systemYellowColor`](ui-color/systemyellowcolor.md) [`UIColor.systemPinkColor`](ui-color/systempinkcolor.md) [`UIColor.systemPurpleColor`](ui-color/systempurplecolor.md) [`UIColor.systemTealColor`](ui-color/systemtealcolor.md) [`UIColor.systemIndigoColor`](ui-color/systemindigocolor.md) [`UIColor.systemBrownColor`](ui-color/systembrowncolor.md) [`UIColor.systemMintColor`](ui-color/systemmintcolor.md) [`UIColor.systemCyanColor`](ui-color/systemcyancolor.md) [`UIColor.systemGrayColor`](ui-color/systemgraycolor.md) [`UIColor.systemGray2Color`](ui-color/systemgray2color.md) [`UIColor.systemGray3Color`](ui-color/systemgray3color.md) [`UIColor.systemGray4Color`](ui-color/systemgray4color.md) [`UIColor.systemGray5Color`](ui-color/systemgray5color.md) [`UIColor.systemGray6Color`](ui-color/systemgray6color.md) |
| Semantic colors | [`UIColor.labelColor`](ui-color/labelcolor.md) [`UIColor.secondaryLabelColor`](ui-color/secondarylabelcolor.md) [`UIColor.tertiaryLabelColor`](ui-color/tertiarylabelcolor.md) [`UIColor.quaternaryLabelColor`](ui-color/quaternarylabelcolor.md) [`UIColor.placeholderTextColor`](ui-color/placeholdertextcolor.md) [`UIColor.separatorColor`](ui-color/separatorcolor.md) [`UIColor.opaqueSeparatorColor`](ui-color/opaqueseparatorcolor.md) [`UIColor.linkColor`](ui-color/linkcolor.md) [`UIColor.systemBackgroundColor`](ui-color/systembackgroundcolor.md) [`UIColor.secondarySystemBackgroundColor`](ui-color/secondarysystembackgroundcolor.md) [`UIColor.tertiarySystemBackgroundColor`](ui-color/tertiarysystembackgroundcolor.md) [`UIColor.systemGroupedBackgroundColor`](ui-color/systemgroupedbackgroundcolor.md) [`UIColor.secondarySystemGroupedBackgroundColor`](ui-color/secondarysystemgroupedbackgroundcolor.md) [`UIColor.tertiarySystemGroupedBackgroundColor`](ui-color/tertiarysystemgroupedbackgroundcolor.md) [`UIColor.systemFillColor`](ui-color/systemfillcolor.md) [`UIColor.secondarySystemFillColor`](ui-color/secondarysystemfillcolor.md) [`UIColor.tertiarySystemFillColor`](ui-color/tertiarysystemfillcolor.md) [`UIColor.quaternarySystemFillColor`](ui-color/quaternarysystemfillcolor.md) |

## Instance properties

- `linearExposure` (readonly `number | undefined`; available starting in iOS 26.0, `undefined` on older iOS versions)
- `standardDynamicRangeColor` (readonly `UIColor | undefined`; available starting in iOS 26.0, `undefined` on older iOS versions)

## Type validation

Color properties and methods validate native objects strictly:

- A `UIColor` instance: assigned directly.
- `null` (on nullable color properties): clears the color or restores the default.
- A string (such as `'#fff'` or `'red'`), number, or any other value: **throws `TypeError`**.

## Light Mode and Dark Mode

System colors and semantic colors (such as `UIColor.systemBackgroundColor` and `UIColor.labelColor`) are dynamic colors resolved by UIKit as Light Mode, Dark Mode, and Increase Contrast change. Colors built with `UIColor.colorWithRed()` are fixed across modes.

**Colors on layers are an exception.** `layer.backgroundColor`, `layer.borderColor`, `layer.shadowColor`, `CAShapeLayer` `fillColor` / `strokeColor`, and `CAGradientLayer.colors` store the resolved `CGColor` at assignment time: switching appearance does not update existing layer colors automatically, so update them in a `traitchange` listener (see [Supporting Dark Mode](../guides/dark-mode.md)).

## Properties that accept colors

| Class | Members |
| --- | --- |
| [`UIView`](ui-view.md) | `backgroundColor`, `tintColor` |
| [`UILabel`](ui-label.md) | `textColor`, `highlightedTextColor`, `shadowColor` |
| [`UITextField`](ui-text-field.md) | `textColor` |
| [`UIImageView`](ui-image-view.md) | `tintColor` |
| [`UIButton`](ui-button.md) | `setTitleColor()`, `titleColorForState()`, `currentTitleColor`, `tintColor` |
| [`UITabBar` and `UITabBarItem`](ui-tab-bar-controller.md) | `tintColor`, `unselectedItemTintColor`, `badgeColor` |
| [`CALayer`](ca-layer.md) | `backgroundColor`, `borderColor`, `shadowColor` |
| [`CAGradientLayer`](ca-gradient-layer.md) | `colors` (array of `UIColor`) |
| [`CAShapeLayer`](ca-shape-layer.md) | `fillColor`, `strokeColor` |
| [`UIPasteboard`](ui-pasteboard.md) | `color`, `colors` |

## When you need a `UIColor` object

All color APIs take and return `UIColor` objects directly via the static properties above or `UIColor.colorWithRed()`.

## Corresponding iOS API

| Objective-C | JS |
| --- | --- |
| `[UIColor colorWithRed:1 green:0 blue:0 alpha:1]` | `UIColor.colorWithRed(1, { green: 0, blue: 0, alpha: 1 })` |
| `UIColor.systemBackgroundColor` | `UIColor.systemBackgroundColor` |
| `UIColor.labelColor` | `UIColor.labelColor` |
| `UIColor.clearColor` | `UIColor.clearColor` |
| `view.backgroundColor = nil` | `view.backgroundColor = null` |
| `layer.borderColor = UIColor.redColor.CGColor` | `layer.borderColor = UIColor.redColor` |

## See also

- [Setting colors](../guides/colors.md): common examples, custom RGBA, Light/Dark Mode, and layers
- [Supporting Dark Mode](../guides/dark-mode.md): reading appearance, overriding style, updating layer colors
- [`UIView`](ui-view.md)
- [`CALayer`](ca-layer.md)
