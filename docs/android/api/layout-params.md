---
type: reference
native: android.view.ViewGroup.LayoutParams
---

# `LayoutParams`

**`LayoutParams`** 是所有视图布局参数类的基类，用来描述一个子视图在父容器里期望的宽高（`width` 与 `height`）。将其传入 `viewGroup.addView(child, params)`，或直接赋值给 `view.layoutParams`。

具体容器通常使用对应的子类，例如 [`MarginLayoutParams`](margin-layout-params.md)、[`LinearLayoutParams`](linear-layout-params.md)、[`FrameLayoutParams`](frame-layout-params.md)、[`ConstraintLayoutParams`](constraint-layout-params.md) 或 [`StaggeredGridLayoutManagerParams`](staggered-grid-layout-manager-params.md)。读取 `view.layoutParams` 时会返回其真实的精确子类实例。

**继承关系**：`LayoutParams`

## 构造函数

```js
new LayoutParams(width, height)
new LayoutParams(source)
```

- `width`、`height`：`number`，原生物理像素（`px`）或常量 `LayoutParams.MATCH_PARENT`（`-1`）、`LayoutParams.WRAP_CONTENT`（`-2`）。
- `source`：已有 [`LayoutParams`](layout-params.md) 实例，复制其宽高。

## 静态属性

| 属性 | 值 | 说明 |
| --- | --- | --- |
| `MATCH_PARENT` <small>只读</small> | `-1` | 填满父容器可用空间 |
| `WRAP_CONTENT` <small>只读</small> | `-2` | 按视图自身内容决定大小 |

## 实例属性

| 属性 | 说明 |
| --- | --- |
| `width` | 期望宽度（`px`、`MATCH_PARENT` 或 `WRAP_CONTENT`） |
| `height` | 期望高度（`px`、`MATCH_PARENT` 或 `WRAP_CONTENT`） |

## 示例

```js
const lp = new LayoutParams(LayoutParams.MATCH_PARENT, LayoutParams.WRAP_CONTENT);
view.layoutParams = lp;
```

## 对应的 Android API

`android.view.ViewGroup.LayoutParams`。

## 参见

- [`MarginLayoutParams`](margin-layout-params.md)
- [`LinearLayoutParams`](linear-layout-params.md)
- [`FrameLayoutParams`](frame-layout-params.md)
- [`ConstraintLayoutParams`](constraint-layout-params.md)
- [`View`](view.md)
