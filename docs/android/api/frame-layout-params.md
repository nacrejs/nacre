---
type: reference
native: android.widget.FrameLayout.LayoutParams
---

# `FrameLayoutParams`

**`FrameLayoutParams`** 是 [`FrameLayout`](frame-layout.md)（及其子类 [`ScrollView`](scroll-view.md)、[`HorizontalScrollView`](horizontal-scroll-view.md)）子视图使用的布局参数，增加子视图对齐方式 `gravity`。

**继承关系**：[`LayoutParams`](layout-params.md) → [`MarginLayoutParams`](margin-layout-params.md) → `FrameLayoutParams`

## 构造函数

```js
new FrameLayoutParams(width, height)
new FrameLayoutParams(width, height, gravity)
new FrameLayoutParams(source)
```

- `width`、`height`：`number`，原生物理像素（`px`）或 `LayoutParams.MATCH_PARENT` / `LayoutParams.WRAP_CONTENT`。
- `gravity`：`number`，可选对齐位掩码整数（使用 [`Gravity`](gravity.md) 常量组合）。
- `source`：已有 [`LayoutParams`](layout-params.md) 实例。

## 静态属性

| 属性 | 说明 |
| --- | --- |
| `UNSPECIFIED_GRAVITY` <small>只读</small> | 表示未指定 `gravity`（`-1`） |

## 实例属性

还继承 [`MarginLayoutParams`](margin-layout-params.md) 与 [`LayoutParams`](layout-params.md) 的全部属性与方法。

| 属性 | 说明 |
| --- | --- |
| `gravity` | 对齐方式位掩码整数，使用 [`Gravity`](gravity.md) 常量组合，默认 `FrameLayoutParams.UNSPECIFIED_GRAVITY` |

## 示例

```js
const lp = new FrameLayoutParams(
  LayoutParams.WRAP_CONTENT,
  LayoutParams.WRAP_CONTENT,
  Gravity.TOP | Gravity.START,
);
lp.setMargins(8, 12, 8, 12);
frameLayout.addView(child, lp);
```

## 对应的 Android API

`android.widget.FrameLayout.LayoutParams`。

## 参见

- [`FrameLayout`](frame-layout.md)
- [`Gravity`](gravity.md)
- [`MarginLayoutParams`](margin-layout-params.md)
- [`LayoutParams`](layout-params.md)
