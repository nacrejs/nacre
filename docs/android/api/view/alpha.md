---
type: reference
native: "android.view.View#setAlpha"
---

# `View`：`alpha` 属性

**`alpha`** 属性是视图的不透明度：0 是完全透明，1 是完全不透明。视图连同背景和子视图一起变透明。

## 值

数，0 到 1，可以是小数。

- 可读：是。
- 可写：是。视图自由时也能写。
- 默认值：`1`。
- 写 0 只是看不见，视图在布局里照样占着位置。要连位置一起去掉，用 [`visibility`](visibility.md)。
- 动画也会改它：[`animate()`](animate.md) 和 [`ObjectAnimator`](../object-animator.md)。视图在页面上时读到的是系统现在的值，动画跑到一半读到的是中间值；视图拿下来时，那一刻的值留在 JS 里。

### 写错时

- 不是有限的数（`'abc'`、`NaN`、`undefined`）：抛 `TypeError`，比如 `alpha: expected a finite number, got "abc"`。
- 不在 0 到 1 之间：抛 `RangeError`，比如 `alpha: expected a number between 0 and 1, got 1.5`。Java 的 0–255 写法（`255`）也是这一种。
- 抛了之后值不变。字符串里的数照常转换：`'0.5'` 得到 0.5。`null` 得到 0。

## 示例

```js
const box = new View();
box.alpha = 0.3;
console.log(box.alpha);
```

**结果**：控制台输出 `0.3`。放进页面后，`box` 是 30% 不透明的。

```js
const toast = new TextView();
toast.text = '已保存';
toast.alpha = 0;
application.addEventListener('activitycreate', async (e) => {
  e.activity.contentView = toast;
  await toast.animate({ alpha: 1 }, { duration: 200 });
  console.log(toast.alpha);
});
```

**效果**：「已保存」在 200 毫秒里淡入。动画跑完控制台输出 `1`。

## 对应的 Android API

`View.setAlpha(float)` 和 `getAlpha()`，取值范围一样。

## 参见

- [`visibility`](visibility.md)：隐藏视图
- [`Drawable`：`alpha`](../drawable/alpha.md)：只改一个 `Drawable` 的透明度
- [让视图动起来](../../guides/animation.md)
