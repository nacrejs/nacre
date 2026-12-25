---
type: reference
native: "android.animation.Animator#pause"
---

# `Animator`：`pause()` 方法

**`pause()`** 方法让正在播放的 animator 暂停，值停在当前的位置，之后可以用 [`resume()`](resume.md) 接着播。

## 语法

```
pause()
```

### 参数

无。

### 返回值

无（`undefined`）。

### 异常

无。

## 说明

- 调完之后 [`isPaused`](../value-animator/ispaused.md) 马上是 `true`。
- 派发 [`pause`](pause-event.md)，在稍后派发。
- 暂停不算结束，不派发 `end`。

## 示例

```js
const slow = new ValueAnimator({ values: [0, 1], duration: 2000 });
slow.start();
setTimeout(() => {
  slow.pause();
  console.log(slow.isPaused);
}, 500);
```

**结果**：0.5 秒后控制台输出 `true`，值停在中途。

## 对应的 Android API

`Animator.pause()`。

## 参见

- [`resume()`](resume.md)：继续
- [`cancel()`](cancel.md)：停下，不再继续
