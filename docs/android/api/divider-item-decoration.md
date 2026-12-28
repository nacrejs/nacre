---
type: reference
native: androidx.recyclerview.widget.DividerItemDecoration
---

# `DividerItemDecoration`

**`DividerItemDecoration`** 是 [`RecyclerItemDecoration`](recycler-item-decoration.md) 的子类，在 [`RecyclerView`](recycler-view.md) 的相邻项之间绘制原生分割线，并支持通过 `drawable` 属性自定义分割线外观（例如 [`ColorDrawable`](color-drawable.md) 或 [`GradientDrawable`](gradient-drawable.md)）。

**继承关系**：[`RecyclerItemDecoration`](recycler-item-decoration.md) → `DividerItemDecoration`

## 构造函数

```js
new DividerItemDecoration(activity, orientation?)
```

- `activity`：[`Activity`](activity.md)。必传。
- `orientation`：可选 `'vertical'`（默认，用于竖向列表项之间的横线）或 `'horizontal'`（用于横向列表项之间的竖线）。

## 实例属性

| 属性 | 说明 |
| --- | --- |
| `drawable` | 用于绘制分割线的 [`Drawable`](drawable.md)，或 `null` |

## 实例方法

还继承 [`RecyclerItemDecoration`](recycler-item-decoration.md) 的 `setOffsets()`、`dispose()`。

| 方法 | 说明 |
| --- | --- |
| `setOrientation(orientation)` | 设置分割线方向：`'vertical'` 或 `'horizontal'`；传非法值抛 `TypeError` |

## 示例

```js
const divider = new DividerItemDecoration(activity, 'vertical');
divider.drawable = new ColorDrawable(0xffe0e0e0 | 0);
recyclerView.addItemDecoration(divider);
```

## 对应的 Android API

`androidx.recyclerview.widget.DividerItemDecoration`。

## 参见

- [`RecyclerItemDecoration`](recycler-item-decoration.md)
- [`RecyclerView`](recycler-view.md)
- [`ColorDrawable`](color-drawable.md)
- [做一个列表](../guides/lists.md)
