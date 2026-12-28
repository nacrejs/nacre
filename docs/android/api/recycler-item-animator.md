---
type: reference
native: androidx.recyclerview.widget.RecyclerView.ItemAnimator
---

# `RecyclerItemAnimator`

**`RecyclerItemAnimator`** 是 [`RecyclerView`](recycler-view.md) 列表项动画器的抽象基类，用于读取和控制添加、删除、移动和变更动画的时长、查询运行状态以及立即结束动画。

`RecyclerItemAnimator` 不能直接 `new`，请使用其具体子类 [`DefaultItemAnimator`](default-item-animator.md)。

## 构造函数

不可直接构造。调用 `new RecyclerItemAnimator()` 会抛出 `TypeError`。

## 实例属性

| 属性 | 说明 |
| --- | --- |
| `addDuration` | 添加项动画时长（毫秒，非负整数；负数抛 `RangeError`，非整数抛 `TypeError`） |
| `removeDuration` | 移除项动画时长（毫秒，非负整数；负数抛 `RangeError`，非整数抛 `TypeError`） |
| `moveDuration` | 移动项动画时长（毫秒，非负整数；负数抛 `RangeError`，非整数抛 `TypeError`） |
| `changeDuration` | 变更项动画时长（毫秒，非负整数；负数抛 `RangeError`，非整数抛 `TypeError`） |
| `isRunning` <small>只读</small> | 当前是否有动画正在运行 |

## 实例方法

| 方法 | 说明 |
| --- | --- |
| `endAnimations()` | 立即结束所有正在进行的列表项动画 |

## 对应的 Android API

`androidx.recyclerview.widget.RecyclerView.ItemAnimator`。

## 参见

- [`DefaultItemAnimator`](default-item-animator.md)
- [`RecyclerView`](recycler-view.md)
