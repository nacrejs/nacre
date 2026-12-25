---
type: reference
native: "android.widget.LinearLayout#setBaselineAligned"
---

# `LinearLayout`：`isBaselineAligned` 属性

**`isBaselineAligned`** 属性决定横排的 `LinearLayout` 里，几段文字是否按基线（文字底下那条看不见的线，字母坐在它上面）对齐。字号不同的几段字挨着排时，按基线对齐读起来是一条线。

## 值

一个布尔值。

- 可读：是。读回的是写进去的值。
- 可写：是。视图自由时就能写，放进页面之后生效。
- 默认值：`true`。
- 写的值照 `Boolean()` 转：`0` 是 `false`。不会抛。

说明：

- 只在 [`orientation`](orientation.md) 是 `'horizontal'` 时起作用，竖排时没有效果。
- 只对有基线的子视图起作用：[`TextView`](../text-view.md) 和它的子类，以及设了 [`baseline`](../image-view/baseline.md) 或 [`baselineAlignBottom`](../image-view/baselinealignbottom.md) 的 [`ImageView`](../image-view.md)。别的视图照 `layout.gravity` 摆。
- 实测：`true` 时，横排里两个字号一样的 `TextView` 顶边对齐，一个接一个。
- 写成 `false` 时，文字视图和别的视图一样照竖直方向的 `gravity` 摆。

## 示例

```js
const price = new LinearLayout();
const amount = new TextView();
const unit = new TextView();
amount.text = '128';
amount.textSize = 32;
unit.text = '元';
unit.textSize = 14;
price.addView(amount);
price.addView(unit);
console.log(price.isBaselineAligned);
```

**效果**：控制台输出 `true`。`price` 放进页面后，大字「128」和小字「元」底部的基线在一条线上。

```js
const row = new LinearLayout();
row.isBaselineAligned = false;
row.gravity = ['start', 'centerVertical'];
console.log(row.isBaselineAligned);
```

**效果**：控制台输出 `false`。`row` 里的文字视图不再按基线对齐，改为照 `gravity` 竖直居中。

## 对应的 Android API

`LinearLayout.setBaselineAligned(boolean)` 和 `isBaselineAligned()`。

## 参见

- [`TextView`：`baseline`](../text-view/baseline.md)：文字视图的基线在哪
- [`gravity`](gravity.md)：子视图整体靠哪边
