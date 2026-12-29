---
type: reference
native: android.view.ViewGroup.MarginLayoutParams
---

# `MarginLayoutParams`

**`MarginLayoutParams`** 在 [`LayoutParams`](layout-params.md) 的基础上增加了四边外边距（`leftMargin`、`topMargin`、`rightMargin`、`bottomMargin`），单位均为原生物理像素（`px`）。

**继承关系**：[`LayoutParams`](layout-params.md) → `MarginLayoutParams`

## 构造函数

```js
new MarginLayoutParams(width, height)
new MarginLayoutParams(source)
```

- `width`、`height`：`number`，原生物理像素（`px`）或 `LayoutParams.MATCH_PARENT` / `LayoutParams.WRAP_CONTENT`。
- `source`：已有 [`LayoutParams`](layout-params.md) 实例。

## 实例属性

还继承 [`LayoutParams`](layout-params.md) 的 `width` 与 `height`。

| 属性 | 说明 |
| --- | --- |
| `leftMargin` | 左外边距（`px`） |
| `topMargin` | 上外边距（`px`） |
| `rightMargin` | 右外边距（`px`） |
| `bottomMargin` | 下外边距（`px`） |

## 实例方法

| 方法 | 说明 |
| --- | --- |
| `setMargins(left, top, right, bottom)` | 一次设置四边外边距（`px`） |

## 示例

```js
const lp = new MarginLayoutParams(LayoutParams.MATCH_PARENT, LayoutParams.WRAP_CONTENT);
lp.setMargins(16, 12, 16, 12);
```

## 对应的 Android API

`android.view.ViewGroup.MarginLayoutParams`。

## 参见

- [`LayoutParams`](layout-params.md)
- [`LinearLayoutParams`](linear-layout-params.md)
- [`FrameLayoutParams`](frame-layout-params.md)
- [`ConstraintLayoutParams`](constraint-layout-params.md)
- [`StaggeredGridLayoutManagerParams`](staggered-grid-layout-manager-params.md)
