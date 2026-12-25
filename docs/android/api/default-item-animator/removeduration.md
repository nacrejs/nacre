---
type: reference
native: "androidx.recyclerview.widget.RecyclerView.ItemAnimator#setRemoveDuration"
---

# `DefaultItemAnimator`：`removeDuration` 属性

**`removeDuration`** 属性是删掉的项淡出的动画用多久，单位是毫秒。

## 值

数，0 或更大，单位是毫秒。

- 可读：是。
- 可写：是。随时能写，读回的是写进去的值。可以是小数，交给系统时四舍五入到整毫秒。
- 默认值：`120`。
- 用着它的列表在页面上时，改了马上生效，下一次变化就按新的时长播放。几个列表用着同一个 `DefaultItemAnimator` 时，一起生效。
- 0 是没有过渡，直接到最后的样子。
- 拖动删除时，划走被取消、格子弹回原位的动画也用这个时长。见[拖动排序和滑动删除](../../guides/list-drag-and-swipe.md)。

### 写错时

- 不是有限的数（`'x'`、`NaN`、`undefined`）：抛 `TypeError`，比如 `removeDuration: expected a finite number, got "x"`。
- 负数：抛 `RangeError`，比如 `removeDuration: expected a number not less than 0, got -1`。
- 抛了之后值不变。

## 示例

```js
const list = new RecyclerView();
const animator = list.itemAnimator;
if (animator !== null) {
  animator.removeDuration = 240;
  console.log(animator.removeDuration);
}
```

**结果**：控制台输出 `240`。之后这个列表上删掉的项淡出的动画用 240 毫秒。

## 对应的 Android API

`RecyclerView.ItemAnimator.setRemoveDuration(long)` 和 `getRemoveDuration()`。

## 参见

- [`DefaultItemAnimator`](../default-item-animator.md)：四种动画各是什么
- [`itemAnimator`](../recycler-view/itemanimator.md)
- [单位](../units.md#时间毫秒)
