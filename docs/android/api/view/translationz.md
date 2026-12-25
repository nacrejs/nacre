---
type: reference
native: "android.view.View#setTranslationZ"
---

# `View`：`translationZ` 属性

**`translationZ`** 属性在 [`elevation`](elevation.md) 之上再把视图抬高一段，单位是 [dp](../units.md)。视图实际的高度是两者之和，阴影和上下的遮挡按这个和算。

## 值

数，dp，可以是小数和负数。

- 可读：是。
- 可写：是。视图自由时也能写。
- 默认值：`0`。
- `elevation` 是视图静止时的高度，`translationZ` 适合用来做临时的抬起，比如按住时浮起来、松手后落回去。
- 动画也会改它：[`animate()`](animate.md) 和 [`ObjectAnimator`](../object-animator.md)。视图在页面上时读到的是系统现在的值，动画跑到一半读到的是中间值；视图拿下来时，那一刻的值留在 JS 里。

### 写错时

不是有限的数（`'x'`、`NaN`、`undefined`）：抛 `TypeError`，比如 `translationZ: expected a finite number, got "x"`，值不变。字符串里的数照常转换。

## 示例

```js
const card = new View();
card.elevation = 4;
card.translationZ = 2;
console.log(card.elevation + card.translationZ);
```

**结果**：控制台输出 `6`。放进页面后，`card` 按 6 dp 的高度投阴影。

```js
const tile = new TextView();
tile.text = '拖我';
tile.elevation = 2;
tile.addEventListener('longclick', () => {
  tile.animate({ translationZ: 8 }, { duration: 150 });
});
```

**效果**：长按 `tile` 时，它在 150 毫秒里再抬高 8 dp，阴影变大。

## 对应的 Android API

`View.setTranslationZ(float)` 和 `getTranslationZ()`。Java 收像素，这里是 dp。

## 参见

- [`elevation`](elevation.md)：静止时的高度
- [设置背景、圆角、边框和阴影](../../guides/appearance.md)
