---
type: reference
native: "-[UIView effectiveRadiusForCorner:]"
---

# `UIView`：`effectiveRadiusForCorner()` 方法

**`effectiveRadiusForCorner()`** 方法返回视图某个角实际的圆角半径。

## 语法

```
effectiveRadiusForCorner(corner)
```

### 参数

**`corner`**

角的名字的数组：`'topLeft'`、`'topRight'`、`'bottomLeft'`、`'bottomRight'`。

### 返回值

数，单位 [pt](../units.md)。

### 异常

传入的不是数组时抛 `TypeError: effectiveRadiusForCorner needs an array of names; expected any of: topLeft / topRight / bottomLeft / bottomRight`；有不认识的角名时抛 `TypeError: effectiveRadiusForCorner has no value "…"; expected one of: topLeft / topRight / bottomLeft / bottomRight`。

## 说明

在 UIKit（iOS 26 起）中这个方法读取的是 `cornerConfiguration`，当前 Nacre 尚未接入 `cornerConfiguration`，仅设置 `layer.cornerRadius` 时返回 `0`。

## 示例

```js
const card = new UIView();
card.layer.cornerRadius = 12;
console.log(card.effectiveRadiusForCorner(['topLeft']));
```

**结果**：仅设置 `layer.cornerRadius` 时输出 `0`。

## 对应的 iOS API

`-[UIView effectiveRadiusForCorner:]`。`UIRectCornerTopLeft` 写成 `['topLeft']`。

## 参见

- [`layer`](layer.md)：`cornerRadius`
