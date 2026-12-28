---
type: reference
native: android.widget.LinearLayout.LayoutParams
---

# `LinearLayoutParams`

**`LinearLayoutParams`** 是 [`LinearLayout`](linear-layout.md) 子视图使用的布局参数，在外边距之上增加剩余空间分配权重 `weight` 与交叉轴对齐 `gravity`。

**继承关系**：[`LayoutParams`](layout-params.md) → [`MarginLayoutParams`](margin-layout-params.md) → `LinearLayoutParams`

## 构造函数

```js
new LinearLayoutParams(width, height)
new LinearLayoutParams(width, height, weight)
new LinearLayoutParams(source)
```

- `width`、`height`：`number`，原生物理像素（`px`）或 `LayoutParams.MATCH_PARENT` / `LayoutParams.WRAP_CONTENT`。
- `weight`：`number`，可选的分配权重（浮点数，默认 `0`）。
- `source`：已有 [`LayoutParams`](layout-params.md) 实例。

## 实例属性

还继承 [`MarginLayoutParams`](margin-layout-params.md) 与 [`LayoutParams`](layout-params.md) 的全部属性与方法。

| 属性 | 说明 |
| --- | --- |
| `weight` | 剩余空间分配权重；设为大于 `0` 且主轴尺寸为 `0` 时按比例分配剩余空间 |
| `gravity` | 交叉轴对齐位掩码整数，使用 [`Gravity`](gravity.md) 常量按位或组合（如 `Gravity.CENTER_VERTICAL`） |

## 示例

```js
const lp = new LinearLayoutParams(0, LayoutParams.WRAP_CONTENT, 1);
lp.gravity = Gravity.CENTER_VERTICAL;
lp.setMargins(16, 0, 16, 0);
linearLayout.addView(child, lp);
```

## 对应的 Android API

`android.widget.LinearLayout.LayoutParams`。

## 参见

- [`LinearLayout`](linear-layout.md)
- [`Gravity`](gravity.md)
- [`MarginLayoutParams`](margin-layout-params.md)
- [`LayoutParams`](layout-params.md)
