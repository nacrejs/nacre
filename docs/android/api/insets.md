---
type: reference
native: android.graphics.Insets
status: partial
---

# `Insets`

**`Insets`** 表示一个矩形的四条边（`left`、`top`、`right`、`bottom`）各向内占用的尺寸，单位为**原生物理像素（`px`）**。

`Insets` 出现在两处：

- [`WindowInsets`](window-insets.md) 的 `getInsets(typeMask)` 和 `getInsetsIgnoringVisibility(typeMask)` 返回值。
- [`WindowInsetsAnimation`](window-insets-animation.md) 的 `lowerBound` 和 `upperBound`。

也可以通过静态方法 `Insets.of()` 以及 `Insets.add()`、`Insets.max()`、`Insets.min()`、`Insets.subtract()` 构造或组合 `Insets` 对象。

**继承关系**：`Insets` 不继承其他类。

## 构造函数

不能用 `new` 创建。`new Insets()` 抛 `TypeError`，请使用静态方法 `Insets.of()` 或从 [`WindowInsets`](window-insets.md) 获取。

## 静态方法

| 方法 | 说明 |
| --- | --- |
| `Insets.of(left, top, right, bottom)` | 使用四条边的原生 `px` 数值创建 `Insets` 实例 |
| `Insets.add(a, b)` | 逐边相加，返回新的 `Insets` |
| `Insets.subtract(a, b)` | 逐边相减，返回新的 `Insets` |
| `Insets.max(a, b)` | 逐边取较大值，返回新的 `Insets` |
| `Insets.min(a, b)` | 逐边取较小值，返回新的 `Insets` |

## 实例属性

| 属性 | 说明 |
| --- | --- |
| `left` <small>只读</small> | 左边占用的原生 `px` 数 |
| `top` <small>只读</small> | 上边占用的原生 `px` 数 |
| `right` <small>只读</small> | 右边占用的原生 `px` 数 |
| `bottom` <small>只读</small> | 下边占用的原生 `px` 数 |

## 示例

```js
const a = Insets.of(10, 20, 30, 40);
const b = Insets.of(1, 2, 3, 4);
const sum = Insets.add(a, b);
console.log(sum.left, sum.top, sum.right, sum.bottom); // 11 22 33 44
```

## 对应的 Android API

`android.graphics.Insets`。

## 参见

- [`WindowInsets`](window-insets.md)
- [`WindowInsetsType`](window-insets-type.md)
- [`WindowInsetsAnimation`](window-insets-animation.md)
- [单位](units.md)：原生 `px`
