---
type: reference
native: "android.view.WindowInsetsAnimationController#getHiddenStateInsets"
---

# `WindowInsetsAnimationController`：`hiddenStateInsets` 属性

**`hiddenStateInsets`** 只读属性表示所控制的窗口完全隐藏时的边衬（单位 dp）。

## 值

一个冻结的 [`Insets`](../insets.md) 对象。

- 可读：是。
- 可写：否。赋值抛 `TypeError`。

## 示例

```js
const ctrl = await activity.windowInsetsController.controlWindowInsetsAnimation(['ime']);
console.log('键盘收起时底边', ctrl.hiddenStateInsets.bottom);
```

**结果**：输出 `0`。

## 对应的 Android API

`WindowInsetsAnimationController.getHiddenStateInsets()`。

## 参见

- [`shownStateInsets`](shownstateinsets.md)
- [`currentInsets`](currentinsets.md)
