---
type: reference
native: "android.graphics.drawable.AnimatedImageDrawable#stop"
---

# `AnimatedImageDrawable`：`stop()` 方法

**`stop()`** 方法让动图停止播放。

## 语法

```
stop()
```

### 参数

无。

### 返回值

无（`undefined`）。

### 异常

无。动图没在播、没写进任何视图时调用也不抛。

## 说明

- 调用之后 [`isRunning`](isrunning.md) 马上是 `false`。
- 正在播放时停下，派发 [`animationend`](animationend-event.md)。`repeatCount` 是 `'infinite'` 的动图只能这样停下。
- 同一个动图用在好几个视图上时，所有视图一起停。

## 示例

```js
const d = await AImageDecoder.decodeDrawable('images/spin.gif');
if (d instanceof AnimatedImageDrawable) {
  d.repeatCount = 'infinite';
  d.addEventListener('animationend', () => console.log('停了'));
  d.start();
  setTimeout(() => d.stop(), 3000);
}
```

**效果**：`d` 写进一个在页面上的视图后，动图循环播放 3 秒后停下，控制台输出 `停了`。

## 对应的 Android API

`AnimatedImageDrawable.stop()`。

## 参见

- [`start()`](start.md)：开始播放
- [`animationend`](animationend-event.md)
