---
type: reference
native: "android.view.View#setOutlineAmbientShadowColor"
---

# `View`：`outlineAmbientShadowColor` 属性

**`outlineAmbientShadowColor`** 属性是 [`elevation`](elevation.md) 阴影里**环境光**那一部分的颜色。环境光的阴影均匀地散在视图四周，不偏向哪一边。阴影的另一部分是[直射光的阴影](outlinespotshadowcolor.md)。

## 值

[颜色](../colors.md)字符串。

- 可读：是。读回的是写进去的字符串，空格和大小写都不变。
- 可写：是。视图自由时也能写。
- 默认值：`'#000000'`，黑色。
- 视图没有高度（`elevation` 和 `translationZ` 都是 0）时没有阴影，这个颜色不起作用。

### 写错时

不抛异常。控制台输出一条警告，值不变，比如 `[Nacre] outlineAmbientShadowColor: "#xyz" is not a valid color, ignored`。

## 示例

```js
const card = new View();
card.elevation = 8;
card.outlineAmbientShadowColor = 'rgba(0, 0, 0, 0.3)';
console.log(card.outlineAmbientShadowColor);
```

**结果**：控制台输出 `rgba(0, 0, 0, 0.3)`。放进页面后，`card` 四周的阴影变淡。

## 对应的 Android API

`View.setOutlineAmbientShadowColor(int)` 和 `getOutlineAmbientShadowColor()`。颜色写成 CSS 的字符串，见[颜色](../colors.md)。

## 参见

- [`outlineSpotShadowColor`](outlinespotshadowcolor.md)：直射光阴影的颜色
- [`elevation`](elevation.md)：阴影的高度
