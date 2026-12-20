---
type: reference
native: UITabBar.translucent
---

# `UITabBar`: `isTranslucent` property

The **`isTranslucent`** property indicates whether the tab bar's background is translucent.

## Value

A boolean.

| Value | Effect |
| --- | --- |
| `true` | The tab bar's background is translucent, letting the content below show through |
| `false` | The tab bar's background is opaque |

- Readable and writable.
- Defaults to `true`.
- The default value, read/write behavior, and the visual difference between the two values are **not verified in the simulator**.
- Values of other types are converted to booleans by truthiness: `0` is `false`, and `'false'` is `true`.
- No change event: only the app's own code changes it.

## Examples

```js
const tabs = new UITabBarController();
tabs.tabBar.isTranslucent = false;
console.log(tabs.tabBar.isTranslucent);
```

**Result**: prints `false`. **Not verified in the simulator.**

## Corresponding iOS API

`UITabBar.translucent` (the getter is `isTranslucent`).

## See also

- [`barStyle`](barstyle.md): the tab bar's light/dark style
