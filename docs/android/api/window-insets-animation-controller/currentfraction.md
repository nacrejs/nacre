---
type: reference
native: "android.view.WindowInsetsAnimationController#getCurrentFraction"
---

# `WindowInsetsAnimationController`：`currentFraction` 属性

**`currentFraction`** 只读属性表示控制器当前报告的动画进度，范围 `0` 到 `1`。

## 值

数字（0 到 1）。

- 可读：是。
- 可写：否。赋值抛 `TypeError`；要改用 [`setInsetsAndAlpha()`](setinsetsandalpha.md)。

## 示例

```js
const ctrl = await activity.windowInsetsController.controlWindowInsetsAnimation(['ime']);
ctrl.setInsetsAndAlpha(ctrl.shownStateInsets, 1, 0.25);
console.log(ctrl.currentFraction);
```

**结果**：输出 `0.25`。

## 对应的 Android API

`WindowInsetsAnimationController.getCurrentFraction()`。

## 参见

- [`setInsetsAndAlpha()`](setinsetsandalpha.md)
- [`currentAlpha`](currentalpha.md)
