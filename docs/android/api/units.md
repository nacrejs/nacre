---
type: concept
---

# 单位

Nacre 在 Android 上的 API 里，屏幕上的长度一律是 dp，时间是毫秒，角度是度。各类文档里的每个数值属性都标了单位，这一页给出每种单位的定义和换算方法。

## 长度和坐标：dp

屏幕上的长度、坐标、尺寸、间距，单位都是 **dp**（density-independent pixel，和密度无关的像素）。包括内边距（`paddingTop`）、外边距（`layout.margin`）、视图的位置和大小（`frame`）、圆角、阴影的偏移、滚动位置、窗口边衬。

dp 是和屏幕像素密度无关的长度单位。1 dp 在屏幕上占几个像素由设备决定，运行时在把值交给系统时自动换算。布局代码只使用 dp，不需要按设备调整数值。

### 1 dp 等于几个像素

页面配置里的 [`density`](configuration/density.md) 表示 1 dp 在每个方向上占几个像素：

```js
application.addEventListener('activitycreate', (e) => {
  console.log(e.activity.configuration.density);
});
```

**结果**

- 在 Pixel 6（显示大小是出厂设置）上输出 `2.625`：1 dp 是 2.625 个像素。

画一条 1 像素高的线，高度写 `1 / density` dp：

```js
application.addEventListener('activitycreate', (e) => {
  const density = e.activity.configuration.density ?? 1;
  const line = new View();
  line.layout = { width: 'matchParent', height: 1 / density };
});
```

**效果**：`line` 放进页面后正好是 1 像素高。

### 小数

dp 可以是小数，写进去的值原样读回。交给系统时，系统要整数像素的地方（内边距、视图的宽高）按四舍五入取整，不是 0 的值至少是 1 像素；系统收小数的地方（平移、圆角）直接按小数换算，动画逐帧改位置时不会一顿一顿的。

### 用户改了显示大小

用户在系统设置里改「显示大小」时，`density` 跟着变。运行时把页面上所有视图写过的 dp 值按新的密度重新交给系统，JS 里的值不变，代码不需要处理。要知道密度变了，监听页面的 [`configurationchange`](activity/configurationchange-event.md) 事件。

### 坐标方向

原点在左上角，x 向右增大，y 向下增大。视图的 [`frame`](view/frame.md) 相对于父视图的左上角。

### 左右和起止

和水平方向有关的属性多数用 start、end 表示起止两边，不用 left、right：`paddingStart`、`paddingEnd`、`margin.start`。从左往右写的语言里 start 是左边；系统语言是阿拉伯语、希伯来语这类从右往左写的语言时，start 是右边。

## 字号：dp，跟着系统字号

[`TextView`](text-view.md) 的字号 `textSize` 的单位也是 dp，写的是系统字号为默认值时的大小。

`fontScaling` 是 `true`（默认）时，字号跟着用户在系统设置里调的字体大小一起放大缩小：用户把字体调大，同样写 `textSize = 16` 的字显示得更大。行高、首行和末行基线的距离、自动缩放字号的范围也一起跟着变。`fontScaling` 写成 `false`，这几项就是固定的 dp。

字号实际画出来是多大，读 [`resolvedTextSize`](text-view/resolvedtextsize.md)。

## 图片的像素

位图（[`Bitmap`](bitmap.md)）的宽高、解码时指定的尺寸、裁剪的范围，单位是**像素**：它们说的是图片数据里有多少个点，和屏幕无关。图片显示在屏幕上占多大，由显示它的视图的大小决定，那个大小是 dp。

## 时间：毫秒

时长和时刻都是毫秒，和定时器、`performance.now()` 一致：

- 动画的时长 `duration`、延迟 `startDelay`。
- 触摸事件的时刻（[`MotionEvent`](motion-event.md) 的 `eventTime`）。它和 `performance.now()` 用同一个时钟，可以直接相减。
- [`requestAnimationFrame()`](request-animation-frame.md) 回调收到的时刻。

## 角度：度

旋转角度的单位是度，正值是顺时针。比如 `rotation = 90` 是顺时针转 90°。

## 速度：dp 每秒

手指滑动的速度（[`VelocityTracker`](velocity-tracker.md) 量出的、快速滑动事件带的）单位是 dp/秒。

## 没有单位的数

| 数值 | 是什么 |
| --- | --- |
| 透明度 `alpha` | 0 到 1 的比例，0 是完全透明 |
| 缩放 `scaleX`、`scaleY` | 倍数，1 是原大小 |
| 字间距 `letterSpacing` | 字号的倍数（em），0.1 是字号的十分之一 |
| 动画进度、插值器的输入和输出 | 0 到 1 的比例 |
| 权重 `layout.weight` | 分剩余空间时的份数 |

## 与 Android 原生写法的对照

| Java | JS |
| --- | --- |
| `TypedValue.applyDimension(COMPLEX_UNIT_DIP, 16, metrics)` 换成像素再 `setPadding(px, …)` | `view.paddingStart = 16` |
| `tv.setTextSize(TypedValue.COMPLEX_UNIT_SP, 16)` | `tv.textSize = 16`（`fontScaling` 是 `true`） |
| `tv.setTextSize(TypedValue.COMPLEX_UNIT_DIP, 16)` | `tv.textSize = 16; tv.fontScaling = false` |
| `getResources().getDisplayMetrics().density` | `activity.configuration.density` |
| `v.setRotation(90)` | `v.rotation = 90` |

## 参见

- [运行时怎么工作](how-it-works.md)
- [`Configuration`](configuration.md)：`density` 和别的配置
- [`TextView`](text-view.md)：字号和 `fontScaling`
