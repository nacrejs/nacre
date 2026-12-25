---
type: reference
native: "androidx.constraintlayout.widget.ConstraintLayout#setMaxHeight"
---

# `ConstraintLayout`：`maxHeight` 属性

**`maxHeight`** 属性是 `ConstraintLayout` 自己高度是 `'wrapContent'` 时的最大高度，单位是 [dp](../units.md)。子视图加起来更高时，它也最多这么高。`null` 是不限。

## 值

一个大于 0 的数，或者 `null`。

- 可读：是。读回的是写进去的值。
- 可写：是。视图自由时就能写，放进页面之后生效。
- 默认值：`null`，不限。
- 写的值照 `Number()` 转。`null` 和 `undefined` 都是回到 `null`。

写错时（值不变）：

- 转不成有限的数抛 `TypeError`：`maxHeight: expected a finite number, got NaN`。
- 0 或负数抛 `RangeError`：`maxHeight: 0 is not greater than 0`。

说明：

- 只在 `ConstraintLayout` 的 [`layout.height`](../view/layout.md#width-和-height) 是 `'wrapContent'` 时起作用。写了具体的 dp 或 `'matchParent'` 时，高度照写的来。
- `maxWidth` 写 40、里面有一个 80 dp 宽的子视图时，排出来是 40 dp 宽；`maxHeight` 在高度上照样起作用。
- 超出去的子视图照它们的约束摆，超出 `ConstraintLayout` 的部分被裁掉，见 [`clipChildren`](../view-group/clipchildren.md)。

## 示例

```js
const bubble = new ConstraintLayout();
bubble.layout = { width: 'wrapContent', height: 'wrapContent' };
bubble.maxHeight = 120;
const text = new TextView();
text.text = '一条可能很长的消息';
text.layout = { constraints: { start: 'parent', top: 'parent' } };
bubble.addView(text);
console.log(bubble.maxHeight);
bubble.maxHeight = null;
console.log(bubble.maxHeight);
```

**结果**：控制台先输出 `120`，再输出 `null`：写 `null` 回到不限。

## 对应的 Android API

`ConstraintLayout.setMaxHeight(int)` 和 `getMaxHeight()`。Java 的单位是像素，不限是 `Integer.MAX_VALUE`；这里是 dp，不限写成 `null`。

## 参见

- [`minHeight`](minheight.md)：最小高度
- [`maxWidth`](maxwidth.md)：最大宽度
- [`ConstraintLayout`](../constraint-layout.md)：全部成员
