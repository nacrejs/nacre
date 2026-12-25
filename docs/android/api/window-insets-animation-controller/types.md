---
type: reference
native: "android.view.WindowInsetsAnimationController#getTypes"
---

# `WindowInsetsAnimationController`：`types` 属性

**`types`** 只读属性表示这一次控制器正在动画化的是哪几类边衬，比如软键盘是 `['ime']`。

## 值

冻结的字符串数组。

- 可读：是。
- 可写：否。给它赋值抛 `TypeError`。
- 元素名与 [`WindowInsetsAnimation.types`](../window-insets-animation/types.md) 相同。

## 示例

```js
const ctrl = await activity.windowInsetsController.controlWindowInsetsAnimation(['ime']);
console.log(ctrl.types);
```

**结果**：控制台输出 `['ime']`。

## 对应的 Android API

`WindowInsetsAnimationController.getTypes()`。Java 返回 `WindowInsets.Type` 的位掩码；这里是名字的数组。

## 参见

- [`WindowInsetsAnimationController`](../window-insets-animation-controller.md)
