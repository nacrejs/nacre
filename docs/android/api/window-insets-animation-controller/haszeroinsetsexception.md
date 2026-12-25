---
type: reference
native: "android.view.WindowInsetsAnimationController"
---

# `WindowInsetsAnimationController`：`hasZeroInsetsException` 属性

**`hasZeroInsetsException`** 只读属性表示即使完全显示与完全隐藏的边衬都为 0，系统仍授出了这次控制权。

## 值

布尔值。

- 可读：是。
- 可写：否。赋值抛 `TypeError`。

## 示例

```js
const ctrl = await activity.windowInsetsController.controlWindowInsetsAnimation(['ime']);
console.log(ctrl.hasZeroInsetsException);
```

**结果**：输出布尔值。

## 对应的 Android API

对应 `WindowInsetsAnimationController` 中隐藏状态与显示状态边衬均为 `Insets.NONE` 的例外情况。

## 参见

- [`shownStateInsets`](shownstateinsets.md)、[`hiddenStateInsets`](hiddenstateinsets.md)
