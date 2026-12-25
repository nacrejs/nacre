---
type: reference
native: "android.content.res.Configuration#fontScale"
---

# `Configuration`：`fontScale` 属性

**`fontScale`** 只读属性是用户在系统设置里选的字号缩放。

## 值

正数。`1` 是默认字号，比 1 大是用户把字调大了。

- 只读。给它赋值抛 `TypeError`。
- 在 Pixel 6（Android 17）默认设置下是 `1`。
- 用户在系统设置里改字号时它会变，页面上派发 [`configurationchange`](../activity/configurationchange-event.md)。

文字的字号跟不跟着它变，见 [`TextView`](../text-view.md) 的 [`fontScaling`](../text-view/fontscaling.md)。

## 示例

```js
application.addEventListener('activitycreate', (e) => {
  const scale = e.activity.configuration.fontScale;
  if (scale > 1.3) console.log('用户调大了字号', scale);
});
```

**效果**：用户在系统设置里把字号调到大于 1.3 的档位时，页面建好时输出这一行。

## 对应的 Android API

`Configuration.fontScale`。

## 参见

- [`fontScaling`](../text-view/fontscaling.md)：字号跟不跟着系统的字体大小
- [`Configuration`](../configuration.md)
