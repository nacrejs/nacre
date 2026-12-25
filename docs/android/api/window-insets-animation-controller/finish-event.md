---
type: reference
native: "android.view.WindowInsetsAnimationControlListener#onFinished"
---

# `WindowInsetsAnimationController`：`finish` 事件

**`finish`** 事件在控制器通过 [`finish()`](finish.md) 结束之后派发。

## 语法

```
controller.addEventListener('finish', (event) => { })
```

## 事件对象

[`Event`](../event.md)。`target` 是这个控制器，不能取消，不带别的数据。

## 什么时候派发

- 调用 [`finish()`](finish.md) 并由系统回调 `onFinished` 之后。

## 示例

```js
const ctrl = await activity.windowInsetsController.controlWindowInsetsAnimation(['ime']);
ctrl.addEventListener('finish', () => {
  console.log('完成，isFinished =', ctrl.isFinished);
});
ctrl.finish(false);
```

**结果**：输出 `完成，isFinished = true`。

## 对应的 Android API

`WindowInsetsAnimationControlListener.onFinished(WindowInsetsAnimationController)`。

## 参见

- [`cancel`](cancel-event.md)
- [`finish()`](finish.md)
