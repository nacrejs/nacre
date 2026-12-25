---
type: reference
native: "androidx.recyclerview.widget.RecyclerView#setItemAnimator"
---

# `RecyclerView`：`itemAnimator` 属性

**`itemAnimator`** 属性是列表增加、删除、挪动项时用的动画。

## 值

一个 [`DefaultItemAnimator`](../default-item-animator.md)、[`RecyclerViewItemAnimator`](../recycler-view-item-animator.md)，或者 `null`。

- 可读：是。
- 可写：是。视图自由时也能写。`undefined` 和 `null` 一样。
- 默认值：这个列表自己的一个 `DefaultItemAnimator`，时长都是默认值。第一次读的时候建出来，之后每次读到同一个。
- 写 `null`：增删、挪动项时没有动画，项直接出现在新的位置上。
- 同一个 `DefaultItemAnimator` 可以同时给几个列表用。改它的时长，用它的列表都按新的时长来。
- 动画的样子：新加的项淡入，其余的项挪到新的位置。这是在 Pixel 6（Android 17）上把时长调成 5 倍后看到的。

### 写错时

不是 `DefaultItemAnimator` 或 `RecyclerViewItemAnimator`（比如一个普通对象）：抛 `TypeError`，`Failed to set the 'itemAnimator' property on 'RecyclerView': the value is not a DefaultItemAnimator or RecyclerViewItemAnimator.`。值不变。

## 示例

```js
const list = new RecyclerView();
const slow = new DefaultItemAnimator();
slow.addDuration = 400;
slow.moveDuration = 400;
list.itemAnimator = slow;
```

**效果**：放进页面后，新加的项用 400 毫秒淡入，挪动的项用 400 毫秒挪到新位置。

```js
const list = new RecyclerView();
console.log(list.itemAnimator === list.itemAnimator, list.itemAnimator?.moveDuration);
list.itemAnimator = null;
console.log(list.itemAnimator);
```

**结果**：控制台先输出 `true 250`，再输出 `null`。

## 对应的 Android API

`RecyclerView.setItemAnimator()` 和 `getItemAnimator()`。Java 的列表默认带一个 `DefaultItemAnimator`，JS 里也是：读到的是列表自己的那一个。

## 参见

- [`DefaultItemAnimator`](../default-item-animator.md)：时长和换内容时的动画
- [`RecyclerViewItemAnimator`](../recycler-view-item-animator.md)：JS 自定义项动画
- [`items`](items.md)：增删、挪动项
