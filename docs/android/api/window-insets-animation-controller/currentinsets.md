---
type: reference
native: "android.view.WindowInsetsAnimationController#getCurrentInsets"
---

# `WindowInsetsAnimationController`：`currentInsets` 属性

**`currentInsets`** 只读属性表示控制器当前设置的边衬（单位 dp）。

## 值

一个冻结的 [`Insets`](../insets.md) 对象。

- 可读：是。
- 可写：否。赋值抛 `TypeError`；要改用 [`setInsetsAndAlpha()`](setinsetsandalpha.md)。

## 示例

```js
const ctrl = await activity.windowInsetsController.controlWindowInsetsAnimation(['ime']);
ctrl.setInsetsAndAlpha({ bottom: 100 }, 0.5, 0.5);
console.log(ctrl.currentInsets.bottom);
```

**结果**：输出接近 `100` 的数值（按像素取整后换算回 dp）。

## 对应的 Android API

`WindowInsetsAnimationController.getCurrentInsets()`。

## 参见

- [`setInsetsAndAlpha()`](setinsetsandalpha.md)
- [`shownStateInsets`](shownstateinsets.md)、[`hiddenStateInsets`](hiddenstateinsets.md)
