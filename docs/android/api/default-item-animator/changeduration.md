---
type: reference
native: "androidx.recyclerview.widget.RecyclerView.ItemAnimator#setChangeDuration"
---

# `DefaultItemAnimator`：`changeDuration` 属性

**`changeDuration`** 属性是交叉淡入淡出的动画用多久，单位是毫秒：一项的 id 没变、`viewType` 变了时，旧格子淡出、新格子淡入。

## 值

数，0 或更大，单位是毫秒。

- 可读：是。
- 可写：是。随时能写，读回的是写进去的值。可以是小数，交给系统时四舍五入到整毫秒。
- 默认值：`250`。
- 用着它的列表在页面上时，改了马上生效，下一次变化就按新的时长播放。几个列表用着同一个 `DefaultItemAnimator` 时，一起生效。
- 0 是没有过渡，直接到最后的样子。
- 只在 [`supportsChangeAnimations`](supportschangeanimations.md) 是 `true` 时用到。
- 在 Pixel 6（Android 17）上，四个时长都放慢到默认的 5 倍时，交叉淡入淡出用了一秒多。

### 写错时

- 不是有限的数（`'x'`、`NaN`、`undefined`）：抛 `TypeError`，比如 `changeDuration: expected a finite number, got "x"`。
- 负数：抛 `RangeError`，比如 `changeDuration: expected a number not less than 0, got -1`。
- 抛了之后值不变。

## 示例

```js
const list = new RecyclerView();
const animator = list.itemAnimator;
if (animator !== null) {
  animator.changeDuration = 500;
  console.log(animator.changeDuration);
}
```

**结果**：控制台输出 `500`。之后这个列表上交叉淡入淡出的动画用 500 毫秒。

## 对应的 Android API

`RecyclerView.ItemAnimator.setChangeDuration(long)` 和 `getChangeDuration()`。

## 参见

- [`DefaultItemAnimator`](../default-item-animator.md)：四种动画各是什么
- [`itemAnimator`](../recycler-view/itemanimator.md)
- [单位](../units.md#时间毫秒)
