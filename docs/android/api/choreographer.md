---
type: reference
native: android.view.Choreographer
---

# `Choreographer`

**`Choreographer`** 对接 Android 系统的显示 VSync 帧调度器，用于注册与下一次屏幕绘制同步执行的帧回调，或取消尚未执行的回调。

**继承关系**：`Choreographer` 不继承其他类。

## 构造函数

不能用 `new` 创建。`new Choreographer()` 抛 `TypeError`，请通过静态方法 `Choreographer.getInstance()` 获取当前线程的实例。

## 静态方法

| 方法 | 说明 |
| --- | --- |
| `Choreographer.getInstance()` | 获取主线程的 `Choreographer` 单例 |

## 实例方法

| 方法 | 说明 |
| --- | --- |
| `postFrameCallback(callback)` | 注册下一帧 VSync 回调 `(frameTimeNanos: number) => void`，返回用于取消的数字 `token` |
| `removeFrameCallback(token)` | 根据 `postFrameCallback()` 返回的 `token` 取消尚未执行的帧回调 |

## 示例

```js
const ch = Choreographer.getInstance();

const cancelMe = ch.postFrameCallback(() => {
  console.log('will not run');
});
ch.removeFrameCallback(cancelMe);

ch.postFrameCallback((frameTimeNanos) => {
  console.log('frame timestamp (ns):', frameTimeNanos);
});
```

## 对应的 Android API

`android.view.Choreographer` 的 `getInstance()`、`postFrameCallback(FrameCallback)` 与 `removeFrameCallback(FrameCallback)`。

## 参见

- [`requestAnimationFrame()`](request-animation-frame.md)：使用毫秒时间戳的 Web 标准帧回调
- [单位](units.md)
