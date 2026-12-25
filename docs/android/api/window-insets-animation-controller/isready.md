---
type: reference
native: "android.view.WindowInsetsAnimationController#isReady"
---

# `WindowInsetsAnimationController`：`isReady` 属性

**`isReady`** 只读属性表示控制器是否仍处于活跃可控制状态（既未结束也未被取消）。

## 值

布尔值。

- 可读：是。
- 可写：否。赋值抛 `TypeError`。
- 刚拿到控制器时为 `true`；调用 [`finish()`](finish.md) 或被取消之后变为 `false`。

## 示例

```js
const ctrl = await activity.windowInsetsController.controlWindowInsetsAnimation(['ime']);
console.log(ctrl.isReady);
ctrl.finish(false);
console.log(ctrl.isReady);
```

**结果**：先输出 `true`，调用 `finish(false)` 后输出 `false`。

## 对应的 Android API

`WindowInsetsAnimationController.isReady()`。

## 参见

- [`isFinished`](isfinished.md)、[`isCancelled`](iscancelled.md)
