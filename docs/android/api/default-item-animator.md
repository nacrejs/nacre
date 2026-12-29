---
type: reference
native: androidx.recyclerview.widget.DefaultItemAnimator
---

# `DefaultItemAnimator`

**`DefaultItemAnimator`** 是 [`RecyclerView`](recycler-view.md) 的默认项动画器实现，在列表项插入、移除、移动和内容变更时提供淡入淡出和位移动画。

**继承关系**：[`RecyclerItemAnimator`](recycler-item-animator.md) → `DefaultItemAnimator`

## 构造函数

```js
new DefaultItemAnimator()
```

## 实例属性

还继承 [`RecyclerItemAnimator`](recycler-item-animator.md) 的 `addDuration`、`removeDuration`、`moveDuration`、`changeDuration` 与 `isRunning`。

| 属性 | 说明 |
| --- | --- |
| `supportsChangeAnimations` | `notifyItemChanged()` 时是否播放变更淡入淡出动画 |

## 实例方法

继承 [`RecyclerItemAnimator`](recycler-item-animator.md) 的 `endAnimations()`。

## 示例

```js
const animator = new DefaultItemAnimator();
animator.addDuration = 150;
animator.removeDuration = 160;
animator.moveDuration = 200;
animator.changeDuration = 220;
animator.supportsChangeAnimations = false;

recyclerView.itemAnimator = animator;
```

## 对应的 Android API

`androidx.recyclerview.widget.DefaultItemAnimator`。

## 参见

- [`RecyclerItemAnimator`](recycler-item-animator.md)
- [`RecyclerView`](recycler-view.md)
- [做一个列表](../guides/lists.md)
