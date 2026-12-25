---
type: reference
native: "android.widget.TextView#setFontFeatureSettings"
---

# `TextView`：`fontFeatureSettings` 属性

**`fontFeatureSettings`** 属性打开或关闭字体的特性。特性是 OpenType 字体里可以选择的替代画法，比如等宽数字（`tnum`）、连字（`liga`）、小型大写字母（`smcp`）。

## 值

字符串或 `null`。字符串的写法和 CSS 的 `font-feature-settings` 一样：每个特性写成引号括起来的 4 个字符的特性名，后面可以跟一个数（`1` 打开、`0` 关闭，不写是打开），几个特性用逗号隔开。

```
'tnum'
'liga' 0
'smcp', 'tnum'
```

- 可读：是。读回的是写进去的字符串。
- 可写：是。视图自由时也能写。
- 默认值：`null`，用字体默认的特性。
- 字体本身要带这个特性才有效果。
- `undefined` 等于 `null`。别的类型的值按 `String()` 转成字符串。

### 写错时

运行时不检查写法，不输出警告，写进去的字符串原样交给系统、原样读回。

## 示例

```js
const clock = new TextView();
clock.text = '09:41:07';
clock.fontFeatureSettings = "'tnum'";
console.log(clock.fontFeatureSettings);
```

**结果**：控制台输出 `'tnum'`。放进页面后每个数字占一样的宽度，时间跳动时文字不会左右晃。

```js
const price = new TextView();
price.fontFeatureSettings = "'tnum', 'liga' 0";
price.fontFeatureSettings = null;
console.log(price.fontFeatureSettings);
```

**结果**：控制台输出 `null`。`price` 回到字体默认的特性。

## 对应的 Android API

`TextView.setFontFeatureSettings(String)` 和 `getFontFeatureSettings()`。

## 参见

- [`fontVariationSettings`](fontvariationsettings.md)：可变字体的轴
- [`Typeface.MONOSPACE`](../typeface/monospace.md)：所有字符都等宽的字体
