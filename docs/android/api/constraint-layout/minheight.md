---
type: reference
native: "androidx.constraintlayout.widget.ConstraintLayout#setMinHeight"
---

# `ConstraintLayout`：`minHeight` 属性

**`minHeight`** 属性是 `ConstraintLayout` 自己高度是 `'wrapContent'` 时的最小高度，单位是 [dp](../units.md)。子视图加起来没那么高时，它也至少这么高。

## 值

一个数，dp，可以带小数。

- 可读：是。读回的是写进去的值。
- 可写：是。视图自由时就能写，放进页面之后生效。
- 默认值：`0`。
- 写的值照 `Number()` 转：`'32'` 得到 32，`null` 得到 0。

写错时（值不变）：

- 转不成有限的数抛 `TypeError`：`minHeight: expected a finite number, got NaN`。
- 负数抛 `RangeError`：`minHeight: -1 is negative`。

说明：

- 只在 `ConstraintLayout` 的 [`layout.height`](../view/layout.md#width-和-height) 是 `'wrapContent'` 时起作用。写了具体的 dp 或 `'matchParent'` 时，高度照写的来。
- 一个空的 `ConstraintLayout`，宽高都是 `'wrapContent'`，`minWidth` 写 64、`minHeight` 写 32 时，排出来是 64 × 32 dp。
- 它和 `View` 上的 [`minimumHeight`](../view/minimumheight.md) 是两个属性。`ConstraintLayout` 算自己的大小时用这一个。

## 示例

```js
const chip = new ConstraintLayout();
chip.layout = { width: 'wrapContent', height: 'wrapContent' };
chip.minWidth = 64;
chip.minHeight = 32;
const label = new TextView();
label.text = '新';
label.layout = { constraints: { start: 'parent', end: 'parent', top: 'parent', bottom: 'parent' } };
chip.addView(label);
console.log(chip.minHeight);
```

**效果**：控制台输出 `32`。`chip` 放进页面后至少 64 × 32 dp，一个字也撑得开，字在正中。

## 对应的 Android API

`ConstraintLayout.setMinHeight(int)` 和 `getMinHeight()`。Java 的单位是像素，这里是 dp。

## 参见

- [`maxHeight`](maxheight.md)：最大高度
- [`minWidth`](minwidth.md)：最小宽度
- [`ConstraintLayout`](../constraint-layout.md)：全部成员
