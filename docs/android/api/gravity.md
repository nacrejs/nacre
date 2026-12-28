---
type: reference
native: android.view.Gravity
---

# `Gravity`

**`Gravity`** 提供 Android 对齐方式位掩码常量，用于 [`LinearLayoutParams.gravity`](linear-layout-params.md)、[`FrameLayoutParams.gravity`](frame-layout-params.md) 以及 [`TextView.gravity`](text-view.md)。

多个方向常量可以用按位或 `|` 组合（例如 `Gravity.TOP | Gravity.START`）。

## 构造函数

不可构造。调用 `new Gravity()` 抛 `TypeError`。

## 静态属性

| 属性 | 说明 |
| --- | --- |
| `TOP` <small>只读</small> | 贴近顶部 |
| `BOTTOM` <small>只读</small> | 贴近底部 |
| `LEFT` <small>只读</small> | 贴近左边 |
| `RIGHT` <small>只读</small> | 贴近右边 |
| `START` <small>只读</small> | 贴近布局起始边（LTR 下为左边，RTL 下为右边） |
| `END` <small>只读</small> | 贴近布局结束边（LTR 下为右边，RTL 下为左边） |
| `CENTER_HORIZONTAL` <small>只读</small> | 水平居中 |
| `CENTER_VERTICAL` <small>只读</small> | 竖直居中 |
| `CENTER` <small>只读</small> | 水平和竖直同时居中 |
| `FILL_HORIZONTAL` <small>只读</small> | 水平方向撑满可用空间 |
| `FILL_VERTICAL` <small>只读</small> | 竖直方向撑满可用空间 |
| `FILL` <small>只读</small> | 水平和竖直同时撑满可用空间 |

## 示例

```js
const lp = new FrameLayoutParams(
  LayoutParams.WRAP_CONTENT,
  LayoutParams.WRAP_CONTENT,
  Gravity.BOTTOM | Gravity.END,
);
textView.gravity = Gravity.CENTER;
```

## 对应的 Android API

`android.view.Gravity`。

## 参见

- [`FrameLayoutParams`](frame-layout-params.md)
- [`LinearLayoutParams`](linear-layout-params.md)
- [`TextView`](text-view.md)
