---
type: reference
native: "android.view.View#setOutlineSpotShadowColor"
---

# `View`：`outlineSpotShadowColor` 属性

**`outlineSpotShadowColor`** 属性是 [`elevation`](elevation.md) 阴影里**直射光**那一部分的颜色。直射光从屏幕上方照下来，这部分阴影主要落在视图的下边。阴影的另一部分是[环境光的阴影](outlineambientshadowcolor.md)。

## 值

[颜色](../colors.md)字符串。

- 可读：是。读回的是写进去的字符串，空格和大小写都不变。
- 可写：是。视图自由时也能写。
- 默认值：`'#000000'`，黑色。
- 视图没有高度（`elevation` 和 `translationZ` 都是 0）时没有阴影，这个颜色不起作用。

### 写错时

不抛异常。控制台输出一条警告，值不变，比如 `[Nacre] outlineSpotShadowColor: "#xyz" is not a valid color, ignored`。

## 示例

```js
const button = new TextView();
button.text = '购买';
const bg = new GradientDrawable();
bg.color = '#3366cc';
bg.cornerRadius = 8;
button.background = bg;
button.elevation = 6;
button.outlineSpotShadowColor = '#3366cc';
console.log(button.outlineSpotShadowColor);
```

**结果**：控制台输出 `#3366cc`。放进页面后，蓝色按钮下面的阴影带蓝色。

## 对应的 Android API

`View.setOutlineSpotShadowColor(int)` 和 `getOutlineSpotShadowColor()`。颜色写成 CSS 的字符串，见[颜色](../colors.md)。

## 参见

- [`outlineAmbientShadowColor`](outlineambientshadowcolor.md)：环境光阴影的颜色
- [`elevation`](elevation.md)：阴影的高度
