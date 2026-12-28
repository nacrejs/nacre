---
type: concept
---

# 单位

Nacre 在 Android 上的 API 直接使用**原生物理像素（`px`）**作为屏幕长度与坐标单位，时间是毫秒（`Choreographer` 帧回调为纳秒），角度是度。

## 长度和坐标：原生像素（px）

运行时不做隐式的 `dp` 自动缩放。所有视图尺寸、位置、间距、绘图与窗口边衬都直接以原生物理像素（`px`）表示，与 Android Java/Kotlin 底层接口一致：

- 视图位置、尺寸与内边距：`left`、`top`、`right`、`bottom`、`width`、`height`、`measuredWidth`、`measuredHeight`、`minimumWidth`、`minimumHeight`、`setPadding(left, top, right, bottom)`、`paddingLeft`、`paddingTop`、`paddingRight`、`paddingBottom`、`elevation`、`translationX`、`translationY`、`scrollX`、`scrollY`。
- 布局参数：`LayoutParams`（`width`、`height`）、`MarginLayoutParams`（`setMargins(left, top, right, bottom)`、`leftMargin` 等）。
- 窗口边衬与动画边界：[`Insets`](insets.md)（`left`、`top`、`right`、`bottom`）、[`WindowInsets`](window-insets.md)（`getInsets()` 等）、[`WindowInsetsAnimation`](window-insets-animation.md)（`lowerBound`、`upperBound`）。
- 触摸与返回手势：[`MotionEvent`](motion-event.md) 指针坐标、[`BackEvent`](back-event.md) 的 `touchX` 与 `touchY`。
- 绘图与位图：[`Bitmap`](bitmap.md)、[`Canvas`](canvas.md)、[`Paint`](paint.md) 的 `strokeWidth` 与 `textSize`。

### 在 JS 中按 `dp` 换算：`activity.density`

如果需要按屏幕密度无关像素（`dp`）编写布局或间距，可以在 JS 中乘以 [`activity.density`](activity.md)（该值与 `activity.configuration.density` 一致）：

```js
application.addEventListener('activitycreate', (e) => {
  const activity = e.activity;
  const dp = (n) => Math.round(n * activity.density);

  const box = new View(activity);
  box.setPadding(dp(16), dp(12), dp(16), dp(12));
  box.layoutParams = new LayoutParams(LayoutParams.MATCH_PARENT, dp(48));
});
```

**说明**：`activity.density` 是 1 dp 对应的物理像素倍数（例如 420 dpi 设备上为 `2.625`）。`activity.configuration` 中还提供以 dp 为单位的窗口参考尺寸 `screenWidthDp`、`screenHeightDp` 与 `smallestScreenWidthDp`。

### 坐标方向

原点在左上角，x 向右增大，y 向下增大。视图的 `left`、`top`、`right`、`bottom` 相对于父视图的左上角。

## 字号

[`TextView`](text-view.md) 提供两种设置字号的方式：

- `textSize` 属性：直接以原生像素（`px`）读写字号。
- `setTextSize(unit, size)` 方法：与 Android 原生 `TextView.setTextSize(int unit, float size)` 一致，第一个参数传 `TypedValue` 单位常量（例如 `0` 表示 `COMPLEX_UNIT_PX`，`1` 表示 `COMPLEX_UNIT_DIP`，`2` 表示 `COMPLEX_UNIT_SP`）。
- [`AbsoluteSizeSpan`](absolute-size-span.md)：`new AbsoluteSizeSpan(size, dip?)`，第二个参数 `dip` 默认为 `false`（`px`），传 `true` 时按 `dp` 解释。

系统字体缩放倍数可通过 `activity.configuration.fontScale` 读取；设备屏幕配置或字体大小变化时，页面派发 `configurationchange` 事件。

## 时间：毫秒与纳秒

- 动画时长 `duration`、`durationMillis`、`startDelay`、触摸事件 `downTime` / `eventTime`、定时器以及 `performance.now()`、`requestAnimationFrame()` 回调的时刻均以**毫秒**为单位。
- [`Choreographer`](choreographer.md) 的 `postFrameCallback()` 回调参数 `frameTimeNanos` 以**纳秒**为单位。

## 角度：度

旋转角度的单位是度，正值是顺时针（例如 `view.rotation = 90`）。

## 没有单位的数

| 数值 | 是什么 |
| --- | --- |
| 透明度 `alpha` | 0 到 1 的比例（`View.alpha`、`WindowInsetsAnimation.alpha`），0 是完全透明 |
| 缩放 `scaleX`、`scaleY` | 倍数，1 是原大小 |
| 字间距 `letterSpacing` | 字号的倍数（em） |
| 动画进度与插值 | 0 到 1 的比例（`fraction`、`interpolatedFraction`、`BackEvent.progress`） |
| 权重 `LinearLayoutParams.weight` | 分剩余空间时的份数 |

## 与 Android 原生写法的对照

| Java | JS |
| --- | --- |
| `view.setPadding(px, px, px, px)` | `view.setPadding(px, px, px, px)` |
| `TypedValue.applyDimension(COMPLEX_UNIT_DIP, 16, metrics)` | `16 * activity.density` |
| `tv.setTextSize(TypedValue.COMPLEX_UNIT_PX, 42)` | `tv.setTextSize(0, 42)` 或 `tv.textSize = 42` |
| `getResources().getDisplayMetrics().density` | `activity.density` 或 `activity.configuration.density` |
| `v.setRotation(90)` | `v.rotation = 90` |

## 参见

- [运行时怎么工作](how-it-works.md)
- [`Activity`](activity.md)：`density` 与 `configuration`
- [`TextView`](text-view.md)：`textSize` 与 `setTextSize()`
