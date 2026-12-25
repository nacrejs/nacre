---
type: reference
native: "android.view.WindowInsetsAnimationController#getCurrentAlpha"
---

# `WindowInsetsAnimationController`：`currentAlpha` 属性

**`currentAlpha`** 只读属性表示所控制窗口当前的不透明度，范围 `0` 到 `1`。

## 值

数字（0 到 1）。

- 可读：是。
- 可写：否。赋值抛 `TypeError`；要改用 [`setInsetsAndAlpha()`](setinsetsandalpha.md)。

## 示例

```js
const ctrl = await activity.windowInsetsController.controlWindowInsetsAnimation(['ime']);
ctrl.setInsetsAndAlpha(ctrl.shownStateInsets, 0.5, 0.5);
console.log(ctrl.currentAlpha);
```

**结果**：输出 `0.5`。

## 对应的 Android API

`WindowInsetsAnimationController.getCurrentAlpha()`。

## 参见

- [`setInsetsAndAlpha()`](setinsetsandalpha.md)
- [`currentFraction`](currentfraction.md)
