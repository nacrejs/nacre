---
type: reference
native: "android.view.View#setOutlineProvider"
---

# `View`：`outlineProvider` 属性

**`outlineProvider`** 属性表示视图的**轮廓**从哪里来。轮廓是系统眼里视图的形状：[`elevation`](elevation.md) 的阴影按它的形状画，[`clipToOutline`](cliptooutline.md) 按它裁切内容。

## 值

下面的字符串之一：

| 取值 | 轮廓 |
| --- | --- |
| `'background'` | 背景的形状。比如 [`background`](background.md) 是带圆角的 [`GradientDrawable`](../gradient-drawable.md) 时，轮廓是那个圆角矩形 |
| `'bounds'` | 视图的矩形范围 |
| `'paddedBounds'` | 视图的矩形范围减掉四周的内边距 |
| `'none'` | 没有轮廓：不投阴影 |

- 可读：是。
- 可写：是。视图自由时也能写。
- 默认值：`'background'`。所有视图都是。
- 用 `'background'` 时，没有背景的视图投不出阴影；不想加背景又要阴影时用 `'bounds'`。

### 写错时

不抛异常。控制台输出一条警告，列出全部可用的名字，值不变：

```
[Nacre] outlineProvider has no value "oval"; expected one of: background / bounds / paddedBounds / none, ignored
```

## 示例

```js
const avatar = new ImageView();
avatar.layout = { width: 48, height: 48 };
const circle = new GradientDrawable();
circle.shape = 'oval';
circle.color = '#dddddd';
avatar.background = circle;
avatar.outlineProvider = 'background';
avatar.clipToOutline = true;
console.log(avatar.outlineProvider);
```

**结果**：控制台输出 `background`。放进页面后，`avatar` 的图片被裁成圆形。

```js
const panel = new LinearLayout();
panel.elevation = 6;
panel.outlineProvider = 'bounds';
```

**效果**：`panel` 没有背景，也按自己的矩形范围投阴影。

## 对应的 Android API

`View.setOutlineProvider(ViewOutlineProvider)` 和 `getOutlineProvider()`。`ViewOutlineProvider.BACKGROUND`、`BOUNDS`、`PADDED_BOUNDS` 写成 `'background'`、`'bounds'`、`'paddedBounds'`；`setOutlineProvider(null)` 写成 `'none'`。

## 参见

- [`clipToOutline`](cliptooutline.md)：按轮廓裁切
- [`elevation`](elevation.md)：按轮廓投阴影
- [枚举](../enums.md)
