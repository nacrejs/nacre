---
type: reference
native: "android.view.WindowInsetsAnimationController#isFinished"
---

# `WindowInsetsAnimationController`：`isFinished` 属性

**`isFinished`** 只读属性表示控制器是否已经通过 [`finish()`](finish.md) 结束。

## 值

布尔值。

- 可读：是。
- 可写：否。赋值抛 `TypeError`。

## 示例

```js
const ctrl = await activity.windowInsetsController.controlWindowInsetsAnimation(['ime']);
ctrl.finish(true);
console.log(ctrl.isFinished);
```

**结果**：输出 `true`。

## 对应的 Android API

`WindowInsetsAnimationController.isFinished()`。

## 参见

- [`finish()`](finish.md)、[`isReady`](isready.md)、[`isCancelled`](iscancelled.md)
