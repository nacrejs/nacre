---
type: reference
native: "android.view.WindowInsetsAnimationController#isCancelled"
---

# `WindowInsetsAnimationController`：`isCancelled` 属性

**`isCancelled`** 只读属性表示控制器是否已经被取消。

## 值

布尔值。

- 可读：是。
- 可写：否。赋值抛 `TypeError`。

## 示例

```js
const ac = new AbortController();
const ctrl = await activity.windowInsetsController.controlWindowInsetsAnimation(['ime'], { signal: ac.signal });
ctrl.addEventListener('cancel', () => { console.log(ctrl.isCancelled); });
ac.abort();
```

**结果**：`cancel` 事件触发时输出 `true`。

## 对应的 Android API

`WindowInsetsAnimationController.isCancelled()`。

## 参见

- [`cancel`](cancel-event.md)、[`isReady`](isready.md)、[`isFinished`](isfinished.md)
