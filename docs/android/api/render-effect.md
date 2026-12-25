---
type: reference
native: android.graphics.RenderEffect
status: partial
---

# `RenderEffect`

**`RenderEffect`** 表示加在整个视图上的画面效果，现在能建的是高斯模糊。把它写进视图的 [`renderEffect`](view/rendereffect.md)，视图连同它的子视图画好之后整体模糊。

模糊的是视图自己画出来的内容，不是它后面的东西。

> **注意**：`RenderEffect` 从 Android 12 起才有。Android 11 上全局没有 `RenderEffect` 这个名字，直接写 `RenderEffect` 会抛 `ReferenceError`，视图上也没有 `renderEffect` 属性。用之前先判断 `typeof RenderEffect !== 'undefined'`。

`RenderEffect` 建出来就不能改，也没有能读的成员。同一个 `RenderEffect` 可以同时用在几个视图上。要换一种模糊，建一个新的，再写给视图。

**继承关系**：`RenderEffect` 不继承别的类。

## 构造函数

不能用 `new` 创建。`new RenderEffect()` 抛 `TypeError`：`Illegal constructor: use RenderEffect.createBlurEffect()`。用下面的静态方法建。

## 静态方法

[`RenderEffect.createBlurEffect()`](render-effect/createblureffect.md)

建一个高斯模糊，水平和竖直的半径单独给，单位是 dp。

## 示例

### 把一段文字模糊掉

从空白 App 开始，页面上显示一段被模糊的余额，点一下变清楚。

```js
application.addEventListener('activitycreate', (e) => {
  const activity = e.activity;
  const root = new LinearLayout();
  root.orientation = 'vertical';
  root.paddingStart = 24;
  root.paddingEnd = 24;

  const balance = new TextView();
  balance.text = '¥ 12,345.00';
  balance.textSize = 32;
  if (typeof RenderEffect !== 'undefined') {
    balance.renderEffect = RenderEffect.createBlurEffect({ radiusX: 12, radiusY: 12 });
  }
  balance.addEventListener('click', () => {
    balance.renderEffect = null;
  });

  root.addView(balance);
  activity.contentView = root;

  activity.addEventListener('windowinsetschange', () => {
    const insets = activity.windowInsets;
    if (insets === null) return;
    root.paddingTop = insets.systemBars.top + 24;
  });
});
```

**效果**

- Android 12 起：状态栏下面的余额是模糊的，看不清数字；点一下变清楚。
- Android 11 上：余额一开始就是清楚的。

## 对应的 Android API

| Java | JS |
| --- | --- |
| `RenderEffect.createBlurEffect(8f, 8f, Shader.TileMode.CLAMP)` | `RenderEffect.createBlurEffect({ radiusX: 8, radiusY: 8 })` |
| `RenderEffect.createBlurEffect(8f, 8f, Shader.TileMode.DECAL)` | `RenderEffect.createBlurEffect({ radiusX: 8, radiusY: 8, edgeTreatment: 'decal' })` |
| `view.setRenderEffect(effect)` | `view.renderEffect = effect` |
| `view.setRenderEffect(null)` | `view.renderEffect = null` |
| `Build.VERSION.SDK_INT >= Build.VERSION_CODES.S` | `typeof RenderEffect !== 'undefined'` |

Java 的半径是像素，这里是 dp。

## 参见

- [`View`：`renderEffect`](view/rendereffect.md)
- [设置背景、圆角、边框和阴影](../guides/appearance.md#把视图模糊)
