---
type: reference
native: "android.view.WindowInsets#getInsets"
---

# `WindowInsets`：`displayCutout` 属性

**`displayCutout`** 只读属性是屏幕上的开孔占了窗口四条边的多少。开孔是屏幕上为前置摄像头挖掉、不能显示内容的一块，有的是一个小圆孔，有的是顶边中间的一个缺口（刘海）。

## 值

一个 [`Insets`](../insets.md)，四条边的单位是 [dp](../units.md)，可以是小数。

- 可读：是。
- 可写：否。给它赋值抛 `TypeError`。
- 在 Pixel 6（Android 17）上竖屏时开孔在顶上，`top` 约是 48.76 dp（128 像素），和状态栏一样高。
- 屏幕横过来之后，开孔转到左边或右边。[`systemBars`](systembars.md) 不包括开孔，所以横屏时要同时看这两项，每条边取大的。
- `WindowInsets` 是快照，这个值拿到之后不会变。转屏之后页面派发 [`windowinsetschange`](../activity/windowinsetschange-event.md)，再读一次是新的值。

## 示例

```js
application.addEventListener('activitycreate', (e) => {
  const activity = e.activity;
  const root = new LinearLayout();
  activity.contentView = root;

  activity.addEventListener('windowinsetschange', () => {
    const insets = activity.windowInsets;
    if (insets === null) return;
    const bars = insets.systemBars;
    const cutout = insets.displayCutout;
    root.paddingTop = Math.max(bars.top, cutout.top);
    root.paddingBottom = Math.max(bars.bottom, cutout.bottom);
    const rtl = activity.configuration.layoutDirection === 'rtl';
    const left = Math.max(bars.left, cutout.left);
    const right = Math.max(bars.right, cutout.right);
    root.paddingStart = rtl ? right : left;
    root.paddingEnd = rtl ? left : right;
  });
});
```

**效果**：竖屏和横屏时，`root` 的内容都不被状态栏、导航条和开孔挡住。横屏时开孔那一侧多出内边距。

## 对应的 Android API

`WindowInsets.getInsets(WindowInsets.Type.displayCutout())`。Java 返回整数像素，这里是 dp。

## 参见

- [`systemBars`](systembars.md)
- [避开系统栏和刘海](../../guides/window-insets.md)
