---
type: reference
native: android.graphics.drawable.AnimatedImageDrawable
status: partial
---

# `AnimatedImageDrawable`

**`AnimatedImageDrawable`** 表示一张动图：多帧的 GIF、动图 WebP 这类按时间一帧帧播放的图。它是一个 [`Drawable`](drawable.md)，写进 [`ImageView`](image-view.md) 的 [`drawable`](image-view/drawable.md) 或者视图的 [`background`](view/background.md) 就显示在视图上，调 [`start()`](animated-image-drawable/start.md) 开始播放。

同一个动图可以同时用在好几个视图上。这些视图显示同一帧，一起播放、一起停：`start()`、`stop()`、[`repeatCount`](animated-image-drawable/repeatcount.md) 和事件都只有一份，事件也只派发一次，不是每个视图一次。每个 `ImageView` 的 [`imageAlpha`](image-view/imagealpha.md)、[`colorFilter`](image-view/colorfilter.md) 各管各的。

它不是视图，不分自由和挂上：拿到就能用，没写进任何视图时也能调 `start()`、`stop()`，只是要画到屏幕上才看得到它在动。

**继承关系**：`EventTarget` → [`Drawable`](drawable.md) → `AnimatedImageDrawable`

怎么播放动图、让它只播几遍、停下，见指南[显示图片](../guides/images.md)。

## 构造函数

不能用 `new` 创建。`new AnimatedImageDrawable()` 抛：

```
TypeError: Illegal constructor: AnimatedImageDrawable is created by AImageDecoder.decodeDrawable()
```

动图由 [`AImageDecoder.decodeDrawable()`](a-image-decoder/decodedrawable.md) 解码动图文件得到。

## 实例属性

还继承 [`Drawable`](drawable.md) 的 [`alpha`](drawable/alpha.md)（不透明度，0 到 1）和 [`colorFilter`](drawable/colorfilter.md)（用一种颜色上色）。

| 属性 | 说明 |
| --- | --- |
| [`repeatCount`](animated-image-drawable/repeatcount.md) | 播完第一遍之后再重复几遍，或者一直循环 |
| [`isRunning`](animated-image-drawable/isrunning.md) <small>只读</small> | 是不是正在播 |
| [`isAutoMirrored`](animated-image-drawable/isautomirrored.md) | 视图从右往左排时是否左右翻过来画。每个视图按自己的方向决定翻不翻 |

## 实例方法

| 方法 | 说明 |
| --- | --- |
| [`start()`](animated-image-drawable/start.md) | 开始播放 |
| [`stop()`](animated-image-drawable/stop.md) | 停止播放 |

## 事件

| 事件 | 什么时候派发 |
| --- | --- |
| [`animationstart`](animated-image-drawable/animationstart-event.md) | 开始播放 |
| [`animationend`](animated-image-drawable/animationend-event.md) | 播完了，或者被 `stop()` 停下 |

## 示例

### 播放一个动图

从空白 App 开始，在页面上循环播放 `assets/images/loading.gif`。

```js
application.addEventListener('activitycreate', async (e) => {
  const loading = new ImageView();
  loading.layout = { width: 64, height: 64 };
  e.activity.contentView = loading;

  const d = await AImageDecoder.decodeDrawable('images/loading.gif');
  loading.drawable = d;
  if (d instanceof AnimatedImageDrawable) {
    d.repeatCount = 'infinite';
    d.start();
  }
});
```

**效果**：解码完成后，页面上 64 × 64 dp 的视图里一直循环播放 `loading.gif`。

### 只播一遍，播完做下一件事

```js
const d = await AImageDecoder.decodeDrawable('images/success.gif');
if (d instanceof AnimatedImageDrawable) {
  d.repeatCount = 0;
  d.addEventListener('animationend', () => {
    console.log('播完了');
  }, { once: true });
  d.start();
}
```

**效果**：`d` 写进一个在页面上的视图后，动图播一遍就停在最后一帧，控制台输出 `播完了`。

## 对应的 Android API

| Java | JS |
| --- | --- |
| `(AnimatedImageDrawable) ImageDecoder.decodeDrawable(source)` | `await AImageDecoder.decodeDrawable(input)`，用 `instanceof AnimatedImageDrawable` 判断 |
| `d.setRepeatCount(AnimatedImageDrawable.REPEAT_INFINITE)` | `d.repeatCount = 'infinite'` |
| `d.getRepeatCount()` | `d.repeatCount` |
| `d.isRunning()` | `d.isRunning` |
| `d.setAutoMirrored(true)` | `d.isAutoMirrored = true` |
| `d.start()` / `d.stop()` | `d.start()` / `d.stop()` |
| `d.registerAnimationCallback(callback)` | `d.addEventListener('animationstart', …)`、`d.addEventListener('animationend', …)` |

## 参见

- [`AImageDecoder.decodeDrawable()`](a-image-decoder/decodedrawable.md)：解码动图
- [`ImageView`](image-view.md)：显示动图
- [`Drawable`](drawable.md)：`alpha`
- [显示图片](../guides/images.md)
