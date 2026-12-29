---
type: reference
native: android.graphics.drawable.AnimatedImageDrawable
---

# `AnimatedImageDrawable`

**`AnimatedImageDrawable`** 表示可播放的多帧动图（如 GIF、动态 WebP），由 [`AImageDecoder.decodeDrawable()`](a-image-decoder.md) 解码得到。写进 [`ImageView.setImageDrawable()`](image-view.md) 或 [`View.background`](view.md) 后调用 `start()` 开始播放。

**继承关系**：[`Drawable`](drawable.md) → `AnimatedImageDrawable`

怎么在界面里播放、循环和停止动图，见指南[显示图片](../guides/images.md)。

## 构造函数

不能用 `new` 创建。`new AnimatedImageDrawable()` 抛 `TypeError`，须通过 [`AImageDecoder.decodeDrawable()`](a-image-decoder.md) 获取。

## 实例属性

还继承 [`Drawable`](drawable.md) 的属性，如 `alpha`、`colorFilter`。

| 属性 | 说明 |
| --- | --- |
| `isRunning` <small>只读</small> | 当前是否正在播放 |
| `repeatCount` | 播完第一遍之后的重复次数（非负整数）或 `'infinite'`；写负数抛 `RangeError`，写其他非法值抛 `TypeError` |

## 实例方法

| 方法 | 说明 |
| --- | --- |
| `start()` | 开始播放 |
| `stop()` | 停止播放 |
| `addEventListener(type, callback, options?)` | 注册事件监听器（支持 `{ once }`） |
| `removeEventListener(type, callback)` | 移除事件监听器 |
| `dispatchEvent(event)` | 派发 [`Event`](event.md) 对象 |

## 事件

| 事件 | 事件类 | 什么时候派发 |
| --- | --- | --- |
| `animationstart` | [`Event`](event.md) | 动画开始播放时 |
| `animationend` | [`Event`](event.md) | 动画播完或调用 `stop()` 停止时 |

## 示例

```js
const d = await AImageDecoder.decodeDrawable('images/spin.gif');
if (d instanceof AnimatedImageDrawable) {
  d.repeatCount = 2;
  d.addEventListener('animationend', () => console.log('done'), { once: true });
  imageView.setImageDrawable(d);
  d.start();
}
```

## 对应的 Android API

`android.graphics.drawable.AnimatedImageDrawable`。

## 参见

- [`AImageDecoder`](a-image-decoder.md)
- [`Drawable`](drawable.md)
- [`ImageView`](image-view.md)
- [显示图片](../guides/images.md)
