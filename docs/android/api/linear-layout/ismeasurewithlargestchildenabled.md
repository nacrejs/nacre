---
type: reference
native: "android.widget.LinearLayout#setMeasureWithLargestChildEnabled"
---

# `LinearLayout`：`isMeasureWithLargestChildEnabled` 属性

**`isMeasureWithLargestChildEnabled`** 属性决定带 `weight` 的子视图是否都按其中最大的那个算大小。用来做「几个按钮一样宽，宽度由最长的那个按钮的文字定」。

## 值

一个布尔值。

- 可读：是。读回的是写进去的值。
- 可写：是。视图自由时就能写，放进页面之后生效。
- 默认值：`false`。
- 写的值照 `Boolean()` 转：`'yes'` 是 `true`。不会抛。

说明：

- 写成 `true` 时，[`layout.weight`](../view/layout.md#weight) 大于 0 的子视图，在排列方向上都至少和其中内容最大的那个一样大。`weight` 是 0 的子视图不受影响。
- 只在 `LinearLayout` 自己在排列方向上是 `'wrapContent'` 时有用：这时没有剩余空间可分，`weight` 本身不起作用，这一项让它们一样大。`LinearLayout` 在排列方向上大小固定时，照 `weight` 分剩余空间。

## 示例

```js
const buttons = new LinearLayout();
buttons.isMeasureWithLargestChildEnabled = true;
buttons.layout = { width: 'wrapContent', height: 'wrapContent' };
for (const label of ['是', '以后再说', '否']) {
  const b = new TextView();
  b.text = label;
  b.paddingStart = 12;
  b.paddingEnd = 12;
  b.layout = { width: 0, height: 'wrapContent', weight: 1 };
  buttons.addView(b);
}
console.log(buttons.isMeasureWithLargestChildEnabled);
```

**效果**：控制台输出 `true`。`buttons` 放进页面后，三个文字按钮一样宽，都和「以后再说」那个一样宽。

## 对应的 Android API

`LinearLayout.setMeasureWithLargestChildEnabled(boolean)` 和 `isMeasureWithLargestChildEnabled()`。

## 参见

- [`View`：`layout`](../view/layout.md#weight)：子视图的 `weight`
- [`weightSum`](weightsum.md)：权重的总份数
