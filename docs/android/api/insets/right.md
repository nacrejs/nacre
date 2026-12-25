---
type: reference
native: "android.graphics.Insets#right"
---

# `Insets`：`right` 属性

**`right`** 只读属性是右边往里占了多少，单位是 [dp](../units.md)。

## 值

数，可以是小数。

- 可读：是。
- 可写：否。给它赋值抛 `TypeError`。
- 窗口边衬里的值都是不小于 0 的有限数。
- `Insets` 是快照，这个值拿到之后不会变。
- 是屏幕上的右边，不随语言的书写方向变。写进 `paddingStart`、`paddingEnd` 时，从右往左写的语言里 start 是右边，见[单位](../units.md#左右和起止)。
- 在 Pixel 6（Android 17）上竖屏时，[`systemBars`](../window-insets/systembars.md) 的右边是 0。横屏时摄像头开孔转到侧边，看 [`displayCutout`](../window-insets/displaycutout.md) 的这一边。

## 示例

```js
application.addEventListener('activitycreate', (e) => {
  const activity = e.activity;
  const root = new LinearLayout();
  activity.contentView = root;
  activity.addEventListener('windowinsetschange', () => {
    const insets = activity.windowInsets;
    if (insets === null) return;
    const rtl = activity.configuration.layoutDirection === 'rtl';
    if (rtl) root.paddingStart = insets.systemBars.right;
    else root.paddingEnd = insets.systemBars.right;
  });
});
```

**效果**：`root` 的右边按系统栏占的宽度往里缩。在 Pixel 6 上竖屏、横屏时这个值都是 0，系统栏在侧边时才不是 0。

## 对应的 Android API

`android.graphics.Insets` 的 `right` 字段。Java 是整数像素，这里是 dp。

## 参见

- [`Insets`](../insets.md)
- [`WindowInsets`](../window-insets.md)
