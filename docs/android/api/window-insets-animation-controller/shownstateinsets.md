---
type: reference
native: "android.view.WindowInsetsAnimationController#getShownStateInsets"
---

# `WindowInsetsAnimationController`：`shownStateInsets` 属性

**`shownStateInsets`** 只读属性表示所控制的窗口完全显示时的边衬（单位 dp）。

## 值

一个冻结的 [`Insets`](../insets.md) 对象。

- 可读：是。
- 可写：否。赋值抛 `TypeError`。

## 示例

```js
const ctrl = await activity.windowInsetsController.controlWindowInsetsAnimation(['ime']);
console.log('键盘完全弹出高度', ctrl.shownStateInsets.bottom);
```

**结果**：输出软键盘完全显示时的底边高度（dp）。

## 对应的 Android API

`WindowInsetsAnimationController.getShownStateInsets()`。

## 参见

- [`hiddenStateInsets`](hiddenstateinsets.md)
- [`currentInsets`](currentinsets.md)
