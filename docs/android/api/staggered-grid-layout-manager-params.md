---
type: reference
native: androidx.recyclerview.widget.StaggeredGridLayoutManager.LayoutParams
---

# `StaggeredGridLayoutManagerParams`

**`StaggeredGridLayoutManagerParams`** 是 [`StaggeredGridLayoutManager`](staggered-grid-layout-manager.md) 下表项视图使用的布局参数，提供 `fullSpan` 属性以支持让某一项横跨所有列（或行）。

**继承关系**：[`LayoutParams`](layout-params.md) → [`MarginLayoutParams`](margin-layout-params.md) → `StaggeredGridLayoutManagerParams`

## 构造函数

```js
new StaggeredGridLayoutManagerParams(width, height)
new StaggeredGridLayoutManagerParams(source)
```

- `width`、`height`：`number`，原生物理像素（`px`）或 `LayoutParams.MATCH_PARENT` / `LayoutParams.WRAP_CONTENT`。
- `source`：已有 [`LayoutParams`](layout-params.md) 实例。

## 实例属性

还继承 [`MarginLayoutParams`](margin-layout-params.md) 与 [`LayoutParams`](layout-params.md) 的全部属性与方法。

| 属性 | 说明 |
| --- | --- |
| `fullSpan` | 为 `true` 时该项横跨所有列（或行），默认 `false` |

## 示例

```js
const lp = new StaggeredGridLayoutManagerParams(LayoutParams.MATCH_PARENT, 120);
lp.fullSpan = true;
itemView.layoutParams = lp;
```

## 对应的 Android API

`androidx.recyclerview.widget.StaggeredGridLayoutManager.LayoutParams`。

## 参见

- [`StaggeredGridLayoutManager`](staggered-grid-layout-manager.md)
- [`MarginLayoutParams`](margin-layout-params.md)
- [`LayoutParams`](layout-params.md)
