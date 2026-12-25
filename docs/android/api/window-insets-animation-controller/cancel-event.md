---
type: reference
native: "android.view.WindowInsetsAnimationControlListener#onCancelled"
---

# `WindowInsetsAnimationController`：`cancel` 事件

**`cancel`** 事件在已就绪的控制器被系统取消或被传入的 [`AbortSignal`](../abort-signal.md) 中止时派发。

## 语法

```
controller.addEventListener('cancel', (event) => { })
```

## 事件对象

[`Event`](../event.md)。`target` 是这个控制器，不能取消，不带别的数据。

## 什么时候派发

- 控制器处于活跃状态时，传入 `controlWindowInsetsAnimation()` 的 `signal` 中止。
- 系统因焦点变化、页面关闭或新的动画接管而取消了控制。

## 示例

```js
const ac = new AbortController();
const ctrl = await activity.windowInsetsController.controlWindowInsetsAnimation(['ime'], { signal: ac.signal });
ctrl.addEventListener('cancel', () => {
  console.log('已取消，isCancelled =', ctrl.isCancelled);
});
ac.abort();
```

**结果**：输出 `已取消，isCancelled = true`。

## 对应的 Android API

`WindowInsetsAnimationControlListener.onCancelled(WindowInsetsAnimationController)`。

## 参见

- [`finish`](finish-event.md)
- [`isCancelled`](iscancelled.md)
