---
type: reference
native: UIColor
status: partial
---

# `UIColor`

**`UIColor`** 表示一个颜色对象。从 `0.1.0` 起，所有接受颜色的属性和方法都**直接传 `UIColor` 对象**（以及标注了 `UIColor | null` 时可传 `null`），读回来的也是 `UIColor` 对象或 `null`；传入字符串、数字或其它非 `UIColor` 值会直接抛 `TypeError`。

```js
const view = new UIView();
view.backgroundColor = UIColor.systemIndigoColor;
const custom = UIColor.colorWithRed(0.345, { green: 0.337, blue: 0.839, alpha: 1 });
```

**结果**：视图的底色变成系统靛蓝色，`custom` 为自定义 RGBA 颜色。

- **只能传 `UIColor`（或 `null`）**：不再在运行时解析 `#hex`、`rgb()` 或颜色名字符串；若上层框架需要支持字符串颜色写法，请在业务层自行封装转换到 `UIColor.colorWithRed()`。
- **语义色、系统色自动跟随浅色和深色模式**：`UIColor.systemBackgroundColor`、`UIColor.labelColor` 等动态色对象随外观自动切换；`CALayer` 上的颜色是例外（见[浅色模式和深色模式](#浅色模式和深色模式)）。

**继承关系**：`EventTarget` → `NSObject` → `UIColor`

用法和常见场景见指南[设置颜色](../guides/colors.md)。

## 构造函数

不能用 `new` 创建，继承它的子类也不能 `new`。`new UIColor()` 和 `new` 它的子类都抛：

```
TypeError: Illegal constructor: UIColor is created by the runtime, not by new
```

请通过下面的静态属性或 `UIColor.colorWithRed()` 获取 `UIColor` 对象。

## 静态方法

### `UIColor.colorWithRed(red, options)`

用 0–1 范围的红、绿、蓝和不透明度分量构造一个 `UIColor` 对象：

```js
const tint = UIColor.colorWithRed(1, { green: 0.18, blue: 0.33, alpha: 0.35 });
```

## 静态属性

51 个系统预置颜色，全部只读，类型都是 `UIColor`。同一个属性每次读出的是同一个原生颜色对象。

## 能用的颜色名

| 分组 | 属性 |
| --- | --- |
| 固定色 | [`UIColor.blackColor`](ui-color/blackcolor.md) [`UIColor.darkGrayColor`](ui-color/darkgraycolor.md) [`UIColor.lightGrayColor`](ui-color/lightgraycolor.md) [`UIColor.whiteColor`](ui-color/whitecolor.md) [`UIColor.grayColor`](ui-color/graycolor.md) [`UIColor.redColor`](ui-color/redcolor.md) [`UIColor.greenColor`](ui-color/greencolor.md) [`UIColor.blueColor`](ui-color/bluecolor.md) [`UIColor.cyanColor`](ui-color/cyancolor.md) [`UIColor.yellowColor`](ui-color/yellowcolor.md) [`UIColor.magentaColor`](ui-color/magentacolor.md) [`UIColor.orangeColor`](ui-color/orangecolor.md) [`UIColor.purpleColor`](ui-color/purplecolor.md) [`UIColor.brownColor`](ui-color/browncolor.md) [`UIColor.clearColor`](ui-color/clearcolor.md) |
| 系统色 | [`UIColor.systemRedColor`](ui-color/systemredcolor.md) [`UIColor.systemGreenColor`](ui-color/systemgreencolor.md) [`UIColor.systemBlueColor`](ui-color/systembluecolor.md) [`UIColor.systemOrangeColor`](ui-color/systemorangecolor.md) [`UIColor.systemYellowColor`](ui-color/systemyellowcolor.md) [`UIColor.systemPinkColor`](ui-color/systempinkcolor.md) [`UIColor.systemPurpleColor`](ui-color/systempurplecolor.md) [`UIColor.systemTealColor`](ui-color/systemtealcolor.md) [`UIColor.systemIndigoColor`](ui-color/systemindigocolor.md) [`UIColor.systemBrownColor`](ui-color/systembrowncolor.md) [`UIColor.systemMintColor`](ui-color/systemmintcolor.md) [`UIColor.systemCyanColor`](ui-color/systemcyancolor.md) [`UIColor.systemGrayColor`](ui-color/systemgraycolor.md) [`UIColor.systemGray2Color`](ui-color/systemgray2color.md) [`UIColor.systemGray3Color`](ui-color/systemgray3color.md) [`UIColor.systemGray4Color`](ui-color/systemgray4color.md) [`UIColor.systemGray5Color`](ui-color/systemgray5color.md) [`UIColor.systemGray6Color`](ui-color/systemgray6color.md) |
| 语义色 | [`UIColor.labelColor`](ui-color/labelcolor.md) [`UIColor.secondaryLabelColor`](ui-color/secondarylabelcolor.md) [`UIColor.tertiaryLabelColor`](ui-color/tertiarylabelcolor.md) [`UIColor.quaternaryLabelColor`](ui-color/quaternarylabelcolor.md) [`UIColor.placeholderTextColor`](ui-color/placeholdertextcolor.md) [`UIColor.separatorColor`](ui-color/separatorcolor.md) [`UIColor.opaqueSeparatorColor`](ui-color/opaqueseparatorcolor.md) [`UIColor.linkColor`](ui-color/linkcolor.md) [`UIColor.systemBackgroundColor`](ui-color/systembackgroundcolor.md) [`UIColor.secondarySystemBackgroundColor`](ui-color/secondarysystembackgroundcolor.md) [`UIColor.tertiarySystemBackgroundColor`](ui-color/tertiarysystembackgroundcolor.md) [`UIColor.systemGroupedBackgroundColor`](ui-color/systemgroupedbackgroundcolor.md) [`UIColor.secondarySystemGroupedBackgroundColor`](ui-color/secondarysystemgroupedbackgroundcolor.md) [`UIColor.tertiarySystemGroupedBackgroundColor`](ui-color/tertiarysystemgroupedbackgroundcolor.md) [`UIColor.systemFillColor`](ui-color/systemfillcolor.md) [`UIColor.secondarySystemFillColor`](ui-color/secondarysystemfillcolor.md) [`UIColor.tertiarySystemFillColor`](ui-color/tertiarysystemfillcolor.md) [`UIColor.quaternarySystemFillColor`](ui-color/quaternarysystemfillcolor.md) |

## 实例属性

- `linearExposure`（只读 `number | undefined`，iOS 26.0 起可用，低版本返回 `undefined`）
- `standardDynamicRangeColor`（只读 `UIColor | undefined`，iOS 26.0 起可用，低版本返回 `undefined`）

## 类型校验

颜色属性和方法严格按原生对象校验：

- 传入 `UIColor` 实例：直接写入。
- 传入 `null`（在允许置空的属性上）：清空或恢复默认颜色。
- 传入字符串（例如 `'#fff'`、`'red'`）、数字或其它原生对象：**直接抛 `TypeError`**。

## 浅色模式和深色模式

系统色和语义色（如 `UIColor.systemBackgroundColor`、`UIColor.labelColor`）本身是动态色，系统会在浅色、深色以及「增强对比度」外观变化时自动取对应的色值绘制。`UIColor.colorWithRed()` 创建的是固定色，在两种模式下相同。

**图层上的颜色是例外。** `layer.backgroundColor`、`layer.borderColor`、`layer.shadowColor`、`CAShapeLayer` 的 `fillColor` / `strokeColor`、`CAGradientLayer` 的 `colors` 在底层接收的是当前时刻的 `CGColor` 快照：切换外观后图层颜色不会自动变化，需要在 `traitchange` 事件回调中重新赋值，见[适配深色模式](../guides/dark-mode.md)。

## 接受颜色的属性

| 类 | 成员 |
| --- | --- |
| [`UIView`](ui-view.md) | `backgroundColor`、`tintColor` |
| [`UILabel`](ui-label.md) | `textColor`、`highlightedTextColor`、`shadowColor` |
| [`UITextField`](ui-text-field.md) | `textColor` |
| [`UIImageView`](ui-image-view.md) | `tintColor` |
| [`UIButton`](ui-button.md) | `setTitleColor()`、`titleColorForState()`、`currentTitleColor`、`tintColor` |
| [`UITabBar` 和 `UITabBarItem`](ui-tab-bar-controller.md) | `tintColor`、`unselectedItemTintColor`、`badgeColor` |
| [`CALayer`](ca-layer.md) | `backgroundColor`、`borderColor`、`shadowColor` |
| [`CAGradientLayer`](ca-gradient-layer.md) | `colors`（`UIColor` 数组） |
| [`CAShapeLayer`](ca-shape-layer.md) | `fillColor`、`strokeColor` |
| [`UIPasteboard`](ui-pasteboard.md) | `color`、`colors` |

## 什么时候需要 `UIColor` 对象

所有颜色属性和方法都直接使用 `UIColor` 对象，直接读取静态属性或调用 `UIColor.colorWithRed()` 即可。

## 对应的 iOS API

| Objective-C | JS |
| --- | --- |
| `[UIColor colorWithRed:1 green:0 blue:0 alpha:1]` | `UIColor.colorWithRed(1, { green: 0, blue: 0, alpha: 1 })` |
| `UIColor.systemBackgroundColor` | `UIColor.systemBackgroundColor` |
| `UIColor.labelColor` | `UIColor.labelColor` |
| `UIColor.clearColor` | `UIColor.clearColor` |
| `view.backgroundColor = nil` | `view.backgroundColor = null` |
| `layer.borderColor = UIColor.redColor.CGColor` | `layer.borderColor = UIColor.redColor` |

## 参见

- [设置颜色](../guides/colors.md)：常用写法、自定义 RGBA、深浅色与图层颜色
- [适配深色模式](../guides/dark-mode.md)：读当前外观、强制深浅色、图层颜色跟随外观
- [`UIView`](ui-view.md)
- [`CALayer`](ca-layer.md)
