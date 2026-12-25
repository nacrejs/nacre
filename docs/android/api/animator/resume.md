---
type: reference
native: "android.animation.Animator#resume"
---

# `Animator`：`resume()` 方法

**`resume()`** 方法让用 [`pause()`](pause.md) 暂停的 animator 从停下的地方接着播。

## 语法

```
resume()
```

### 参数

无。

### 返回值

无（`undefined`）。

### 异常

无。

## 说明

- 调完之后 [`isPaused`](../value-animator/ispaused.md) 马上是 `false`。
- 派发 [`resume`](resume-event.md)，在稍后派发。
- 接着播的是剩下的那一段，不从头开始。

## 示例

```js
const slow = new ValueAnimator({ values: [0, 1], duration: 2000 });
slow.addEventListener('pause', () => { console.log('暂停'); });
slow.addEventListener('resume', () => { console.log('继续'); });
slow.start();
setTimeout(() => { slow.pause(); }, 500);
setTimeout(() => { slow.resume(); }, 1500);
```

**结果**：控制台在 0.5 秒时输出 `暂停`，在 1.5 秒时输出 `继续`。

## 对应的 Android API

`Animator.resume()`。

## 参见

- [`pause()`](pause.md)
