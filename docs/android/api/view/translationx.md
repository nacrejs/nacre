---
type: reference
native: "android.view.View#setTranslationX"
---

# `View`：`translationX` 属性

**`translationX`** 属性把视图从布局排定的位置往右挪一段距离，单位是 [dp](../units.md)。

## 值

数，dp，可以是小数。正数往右，负数往左。

- 可读：是。
- 可写：是。视图自由时也能写。
- 默认值：`0`。
- 只改视图画在哪里，不改排版：父视图和别的子视图的位置不受影响。
- 动画也会改它：[`animate()`](animate.md) 和 [`ObjectAnimator`](../object-animator.md)。视图在页面上时读到的是系统现在的值，动画跑到一半读到的是中间值；视图拿下来时，那一刻的值留在 JS 里。

### 写错时

不是有限的数（`'x'`、`NaN`、`undefined`）：抛 `TypeError`，比如 `translationX: expected a finite number, got "x"`，值不变。字符串里的数照常转换。

## 示例

```js
const badge = new TextView();
badge.text = '新';
badge.translationX = 12.5;
console.log(badge.translationX);
```

**结果**：控制台输出 `12.5`。放进页面后，`badge` 画在比排版位置往右 12.5 dp 的地方。

## 对应的 Android API

`View.setTranslationX(float)` 和 `getTranslationX()`。Java 收像素，这里是 dp。

## 参见

- [`translationX`](translationx.md)、[`translationY`](translationy.md)、[`translationZ`](translationz.md)
- [`animate()`](animate.md)：用动画改它
- [单位](../units.md#小数)：小数的 dp 怎么交给系统
