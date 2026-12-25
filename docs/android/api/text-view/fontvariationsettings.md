---
type: reference
native: "android.widget.TextView#setFontVariationSettings"
---

# `TextView`：`fontVariationSettings` 属性

**`fontVariationSettings`** 属性设可变字体的轴。可变字体是一个字体文件里带着可以连续调节的参数，每个参数叫一个**轴**，比如粗细（`wght`）、宽窄（`wdth`）。调一个轴，字形跟着连续变化，不限于几档。

## 值

字符串或 `null`。字符串的写法和 CSS 的 `font-variation-settings` 一样：每个轴写成「引号括起来的 4 个字符的轴名，空格，数」，几个轴用逗号隔开。

```
'wght' 700
'wght' 650.5, "wdth" 80
```

- 可读：是。读回的是写进去的字符串。
- 可写：是。视图自由时也能写。
- 默认值：`null`，不设任何轴。
- 轴名用单引号或双引号括起来都可以。数可以是小数、负数。
- 字体没有的轴不起作用，和没写一样。写进去的字符串照样原样读回。
- 换了 [`typeface`](typeface.md) 之后，写过的轴自动用到新字体上，不需要重写。
- `undefined` 等于 `null`。别的类型的值按 `String()` 转成字符串再检查写法。

### 写错时

写法不对：不抛异常，控制台输出一条警告，值不变。比如少了引号的 `'wght 700'`：

```
[Nacre] fontVariationSettings: "wght 700" is not a valid font-variation-settings value, ignored
```

轴名不是 4 个字符（`"'wg' 7"`）也是这样。

## 示例

```js
const heading = new TextView();
heading.text = 'MMMMMM';
heading.textSize = 20;
heading.fontVariationSettings = "'wght' 900";
console.log(heading.fontVariationSettings);
```

**结果**：控制台输出 `'wght' 900`。放进页面后，在 Pixel 6（Android 17）上系统默认的字体变粗，整行文字比没写时宽。

```js
const label = new TextView();
label.text = '可变字体';
label.fontVariationSettings = "'wght' 700";
label.typeface = Typeface.create('sans-serif');
console.log(label.fontVariationSettings);
```

**结果**：控制台输出 `'wght' 700`。换了字体，轴照样用在新字体上。

## 对应的 Android API

`TextView.setFontVariationSettings(String)` 和 `getFontVariationSettings()`。Java 的方法返回布尔值表示有没有字体用上了这些轴；JS 里是属性，读回写进去的字符串。Java 写法不对时抛异常，JS 里是警告、值不变。

## 参见

- [`typeface`](typeface.md)：字体
- [`fontFeatureSettings`](fontfeaturesettings.md)：字体的特性，比如等宽数字
- [`Typeface.create()`](../typeface/create.md)：按档位换粗细
