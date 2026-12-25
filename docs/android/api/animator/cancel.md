---
type: reference
native: "android.animation.Animator#cancel"
---

# `Animator`：`cancel()` 方法

**`cancel()`** 方法让正在播放的 animator 停下，值停在当前的位置。

## 语法

```
cancel()
```

### 参数

无。

### 返回值

无（`undefined`）。

### 异常

无。

## 说明

- 先派发 [`cancel`](cancel-event.md)，再派发 [`end`](end-event.md)。两个事件都在稍后派发。
- 值停在取消那一刻：[`animatedValue`](../value-animator/animatedvalue.md) 是中途的值，`ObjectAnimator` 改的视图属性也停在中途，之后不再变。
- [`repeatCount`](../value-animator/repeatcount.md) 是 `Infinity` 的动画只能这样停下。
- 取消之后 [`isRunning`](../value-animator/isrunning.md) 是 `false`，可以再调 `start()` 从头播。

## 示例

```js
const spin = new ValueAnimator({ values: [0, 360], duration: 1000, repeatCount: Infinity });
spin.addEventListener('cancel', () => { console.log('取消了'); });
spin.addEventListener('end', () => { console.log('结束了', spin.animatedValue); });
spin.start();
setTimeout(() => { spin.cancel(); }, 2500);
```

**结果**：2.5 秒后控制台先输出 `取消了`，再输出 `结束了` 和停下时的值（0 到 360 之间的某个数）。

## 对应的 Android API

`Animator.cancel()`。

## 参见

- [`end()`](end.md)：跳到终点再停
- [`pause()`](pause.md)：暂停，之后还能接着播
