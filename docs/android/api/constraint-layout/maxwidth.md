---
type: reference
native: "androidx.constraintlayout.widget.ConstraintLayout#setMaxWidth"
---

# `ConstraintLayout`：`maxWidth` 属性

**`maxWidth`** 属性是 `ConstraintLayout` 自己宽度是 `'wrapContent'` 时的最大宽度，单位是 [dp](../units.md)。子视图加起来更宽时，它也最多这么宽。`null` 是不限。

## 值

一个大于 0 的数，或者 `null`。

- 可读：是。读回的是写进去的值。
- 可写：是。视图自由时就能写，放进页面之后生效。
- 默认值：`null`，不限。
- 写的值照 `Number()` 转。`null` 和 `undefined` 都是回到 `null`。

写错时（值不变）：

- 转不成有限的数抛 `TypeError`：`maxWidth: expected a finite number, got NaN`。
- 0 或负数抛 `RangeError`：`maxWidth: 0 is not greater than 0`。

说明：

- 只在 `ConstraintLayout` 的 [`layout.width`](../view/layout.md#width-和-height) 是 `'wrapContent'` 时起作用。写了具体的 dp 或 `'matchParent'` 时，宽度照写的来。
- `maxWidth` 写 40、里面有一个 80 dp 宽的子视图时，`ConstraintLayout` 排出来是 40 dp 宽。
- 超出去的子视图照它们的约束摆，超出 `ConstraintLayout` 的部分被裁掉，见 [`clipChildren`](../view-group/clipchildren.md)。

## 示例

```js
const bubble = new ConstraintLayout();
bubble.layout = { width: 'wrapContent', height: 'wrapContent' };
bubble.maxWidth = 240;
const text = new TextView();
text.text = '一条可能很长的消息';
text.layout = { constraints: { start: 'parent', top: 'parent' } };
bubble.addView(text);
console.log(bubble.maxWidth);
bubble.maxWidth = null;
console.log(bubble.maxWidth);
```

**结果**：控制台先输出 `240`，再输出 `null`：写 `null` 回到不限。

## 对应的 Android API

`ConstraintLayout.setMaxWidth(int)` 和 `getMaxWidth()`。Java 的单位是像素，不限是 `Integer.MAX_VALUE`；这里是 dp，不限写成 `null`。

## 参见

- [`minWidth`](minwidth.md)：最小宽度
- [`maxHeight`](maxheight.md)：最大高度
- [`ConstraintLayout`](../constraint-layout.md)：全部成员
