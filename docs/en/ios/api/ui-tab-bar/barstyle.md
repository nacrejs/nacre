---
type: reference
native: UITabBar.barStyle
---

# `UITabBar`: `barStyle` property

The **`barStyle`** property is the tab bar's light/dark style.

## Value

A string, one of the following two:

| Value | Effect |
| --- | --- |
| `'default'` | Follows the system's light or dark appearance |
| `'black'` | A dark tab bar |

- Readable and writable.
- Defaults to `'default'`.
- The default value, read/write behavior, and the visual difference between the two values are **not verified in the simulator**.
- No change event: only the app's own code changes it.

### Invalid values

Writing a value not in the table doesn't throw: the console prints a warning, and `barStyle` keeps its previous value.

```
[Nacre] barStyle has no value "dark"; expected one of: default / black, ignored
```

## Examples

```js
const tabs = new UITabBarController();
tabs.tabBar.barStyle = 'black';
console.log(tabs.tabBar.barStyle);
```

**Result**: prints `black`. **Not verified in the simulator.**

## Corresponding iOS API

`UITabBar.barStyle`. `UIBarStyleBlack` is written as `'black'`. `UIBarStyleBlackOpaque` and `UIBarStyleBlackTranslucent` have been deprecated since iOS 13 and have no corresponding values.

## See also

- [Enums](../enums.md): why an invalid property value produces a warning
- [`isTranslucent`](istranslucent.md): whether the tab bar's background is translucent
