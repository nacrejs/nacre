---
type: reference
native: "-[UIView exerciseAmbiguityInLayout]"
---

# `UIView`：`exerciseAmbiguityInLayout()` 方法

**`exerciseAmbiguityInLayout()`** 方法让视图在几种可能的结果之间切换一次，方便用眼睛看出哪里约束不够。

## 语法

```
exerciseAmbiguityInLayout()
```

### 参数

无。

### 返回值

无（`undefined`）。

### 异常

无。

## 示例

```js
const card = new UIView();
if (card.hasAmbiguousLayout) {
  card.exerciseAmbiguityInLayout();
}
```

**效果**：存在多个合法解时（例如不等式约束留出活动范围），调用并重新布局后视图位置或大小跳到另一个合法解。

## 对应的 iOS API

`-[UIView exerciseAmbiguityInLayout]`。

## 参见

- [`hasAmbiguousLayout`](hasambiguouslayout.md)
