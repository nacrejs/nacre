---
type: reference
native: "android.util.DisplayMetrics#density"
---

# `Configuration`：`density` 属性

**`density`** 只读属性是屏幕的像素密度：1 dp 是几个像素。

dp 是 Android 上与像素密度无关的长度单位，运行时里屏幕上的长度都用它，见[单位](../units.md)。

## 值

正数，或者 `null`（系统没有给出）。

- 只读。给它赋值抛 `TypeError`。
- 乘以 160 是屏幕每英寸的点数（dpi），是整数。
- 运行时把视图的 dp 换成像素用的就是这个数。
- 在 Pixel 6（Android 17）上是 2.625（420 dpi）。
- 用户在系统设置里改「显示大小」时它会变，页面上派发 [`configurationchange`](../activity/configurationchange-event.md)。

## 示例

```js
application.addEventListener('activitycreate', (e) => {
  const density = e.activity.configuration.density;
  if (density === null) return;
  const width = 1080;
  console.log(width + ' 像素宽的图片', Math.round(width / density) + ' dp');
});
```

**效果**：在 Pixel 6 上输出 `1080 像素宽的图片 411 dp`。

## 对应的 Android API

`resources.getDisplayMetrics().density`。Java 的 `Configuration` 上是 `densityDpi`（每英寸的点数），`density` 等于它除以 160；`DENSITY_DPI_UNDEFINED` 写成 `null`。

## 参见

- [单位](../units.md)
- [`Configuration`](../configuration.md)
