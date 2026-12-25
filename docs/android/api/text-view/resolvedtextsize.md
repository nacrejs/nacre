---
type: reference
native: "android.widget.TextView#getTextSize"
---

# `TextView`：`resolvedTextSize` 属性

**`resolvedTextSize`** 只读属性是实际画字用的字号，单位是 dp。它算进了系统的字体大小设置和 [`autoSize`](autosize.md) 缩过的字号。

## 值

数，或者 `null`。

- 可读：是。
- 可写：否。给它赋值抛 `TypeError`。
- 视图自由时是 `null`。放进页面之后就有值，不用等排版。
- [`fontScaling`](fontscaling.md) 是 `false`、也没开 `autoSize` 时，它等于 [`textSize`](textsize.md)。
- 系统字体大小是默认值时，它也等于 `textSize`。用户把系统字体调大后，`fontScaling` 是 `true` 的字它比 `textSize` 大：在 Pixel 6 上，系统字体调到 2 倍时，`textSize` 是 14 的字读到 26。
- 用户改了系统的字体大小后，运行时重新设好字号，再读就是新的值。要知道这件事发生了，监听页面的 [`configurationchange`](../activity/configurationchange-event.md)。

## 示例

```js
application.addEventListener('activitycreate', (e) => {
  const label = new TextView();
  label.text = '字号';
  label.textSize = 16;
  console.log(label.resolvedTextSize);
  e.activity.contentView = label;
  console.log(label.resolvedTextSize);
});
```

**结果**：控制台先输出 `null`（还没放进页面），再输出 `16`（系统字体大小是默认值时）。

## 对应的 Android API

`TextView.getTextSize()`。Java 返回像素，这里换成了 dp。

## 参见

- [`textSize`](textsize.md)：写进去的字号
- [单位](../units.md#字号dp跟着系统字号)
