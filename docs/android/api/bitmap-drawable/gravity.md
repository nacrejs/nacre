---
type: reference
native: "android.graphics.drawable.BitmapDrawable#setGravity"
---

# `BitmapDrawable`：`gravity` 属性

**`gravity`** 属性表示图放在画的区域里的哪个位置：拉伸到铺满，还是按本来的大小贴着某条边或者居中。

## 值

字符串数组。每个方向最多一个名字，另外可以加两个裁切的开关：

| 方向 | 名字 | 效果 |
| --- | --- | --- |
| 水平 | `'left'` | 按本来的宽，靠左，不随视图的方向变 |
| 水平 | `'right'` | 按本来的宽，靠右，不随视图的方向变 |
| 水平 | `'start'` | 按本来的宽，靠起始的一边。视图从左往右排时是左边 |
| 水平 | `'end'` | 按本来的宽，靠结束的一边。视图从左往右排时是右边 |
| 水平 | `'centerHorizontal'` | 按本来的宽，水平居中 |
| 水平 | `'fillHorizontal'` | 水平方向拉伸到画的区域的宽 |
| 竖直 | `'top'` | 按本来的高，靠上 |
| 竖直 | `'bottom'` | 按本来的高，靠下 |
| 竖直 | `'centerVertical'` | 按本来的高，竖直居中 |
| 竖直 | `'fillVertical'` | 竖直方向拉伸到画的区域的高 |
| 裁切 | `'clipHorizontal'` | 图比画的区域宽时，超出左右两边的部分裁掉 |
| 裁切 | `'clipVertical'` | 图比画的区域高时，超出上下两边的部分裁掉 |

- 可读：是。读回的是写进去的数组的冻结副本，顺序和写的一样。写进去之后再改原来的数组，`gravity` 不变。
- 可写：是。随时能写，和 `BitmapDrawable` 有没有用在视图上无关。
- 默认值：`['fillHorizontal', 'fillVertical']`：图拉伸到画的区域的大小。
- 只写了一个方向时，另一个方向按本来的大小，贴着左边或者上边。
- 图本来的大小由 [`Bitmap`](../bitmap.md) 的 [`density`](../bitmap/density.md) 决定。
- 用在视图的 [`background`](../view/background.md) 上时，画的区域是整个视图。用在 [`ImageView`](../image-view.md) 的 `drawable` 上时，除了 [`scaleType`](../image-view/scaletype.md) 是 `'fitXY'`，画的区域就是图本来的大小，`gravity` 看不出效果。
- [`tileModeX`](tilemodex.md)、[`tileModeY`](tilemodey.md) 有一个不是 `null` 时（平铺），不看 `gravity`。
- 只有 JS 自己会改它，所以没有变化事件。

### 写错时

这一次赋值整个不生效，值不变：

- 不认识的名字（包括 `'center'`、`'fill'`）：输出一条警告，比如 `[Nacre] gravity has no value "center"; expected one of: left / right / centerHorizontal / fillHorizontal / start / end / top / bottom / centerVertical / fillVertical / clipHorizontal / clipVertical, ignored`。两个方向都居中写 `['centerHorizontal', 'centerVertical']`。
- 同一个方向写了两个名字：输出一条警告，比如 `[Nacre] gravity: "top" and "bottom" are both vertical; give at most one per direction, ignored`。
- 不是数组（比如只写 `'center'`）：抛 `TypeError`，`gravity: expected an array of gravity names, got "center"`。

## 示例

```js
async function splashBackground() {
  // 文件在项目的 assets/images/logo.png
  const bitmap = await AImageDecoder.decodeBitmap('images/logo.png');
  bitmap.density = 160;
  const logo = new BitmapDrawable(bitmap);
  logo.gravity = ['centerHorizontal', 'centerVertical'];
  const splash = new FrameLayout();
  splash.background = logo;
  console.log(logo.gravity.join(', '));
  return splash;
}
splashBackground();
```

**效果**：控制台输出 `centerHorizontal, centerVertical`。`splash` 放进页面后，logo 按每个像素 1 dp 的大小画在背景的正中，不拉伸。

## 对应的 Android API

`BitmapDrawable.setGravity(int)` 和 `getGravity()`。Java 的位掩码 `Gravity.CENTER_HORIZONTAL | Gravity.BOTTOM` 在这里写成数组 `['centerHorizontal', 'bottom']`；`Gravity.CENTER` 写成 `['centerHorizontal', 'centerVertical']`，默认的 `Gravity.FILL` 写成 `['fillHorizontal', 'fillVertical']`。`Gravity.LEFT`、`Gravity.RIGHT` 写成 `'left'`、`'right'`，`Gravity.START`、`Gravity.END` 写成 `'start'`、`'end'`。

## 参见

- [`tileModeX`](tilemodex.md)、[`tileModeY`](tilemodey.md)：平铺
- [`TextView`：`gravity`](../text-view/gravity.md)：同样的名字、同样写法的数组
- [枚举](../enums.md#可以同时选多个的字符串数组)：数组写法的规则
