---
type: reference
native: android.graphics.Paint
status: partial
---

# `Paint`

**`Paint`** 保存用 [`Canvas`](canvas.md) 绘制几何形状、位图和文字时的颜色、描边、混合模式、着色器和字体样式。长度单位是像素（px）。

**继承关系**：没有父类。

## 构造函数

`new Paint()`

创建一个全部取 Android 原生默认值的画笔（默认填充模式 `'fill'`、黑色 `'#000000'`）。

## 实例属性

| 属性 | 说明 |
| --- | --- |
| `color` | CSS 颜色字符串；读回 `'#rrggbb'` 或 `'#rrggbbaa'`，默认 `'#000000'`。无效颜色打警告并忽略 |
| `alpha` | 不透明度 `0`–`1`（与 `color` 的透明通道同步），默认 `1`；超范围抛 `RangeError` |
| `style` | 绘制方式：`'fill'`（默认）、`'stroke'` 或 `'fillAndStroke'` |
| `strokeWidth` | 描边线宽，px（>= `0`），默认 `0` |
| `strokeCap` | 线端帽样式：`'butt'`（默认）、`'round'` 或 `'square'` |
| `strokeJoin` | 折线拐角样式：`'miter'`（默认）、`'round'` 或 `'bevel'` |
| `strokeMiter` | 斜接尖角上限比例（>= `0`），默认 `4` |
| `isAntiAlias` | 是否抗锯齿，默认随系统（Pixel 6 / Android 17 实测为 `true`） |
| `isDither` | 是否颜色抖动，默认 `false` |
| `isFilterBitmap` | 缩放绘制位图时是否双线性插值过滤，默认随系统（Pixel 6 / Android 17 实测为 `true`） |
| `shader` | [`Shader`](shader.md) 或 `null`（默认），覆盖纯色填充/描边 |
| `blendMode` | Porter-Duff 混合模式（同 `PorterDuffMode`）或 `null`（默认） |
| `textSize` | 文字字号，px（> `0`），默认 `12` |
| `textAlign` | 水平对齐基点：`'left'`（默认）、`'center'` 或 `'right'` |
| `typeface` | [`Typeface`](typeface.md) 或 `null`（默认） |
| `letterSpacing` | 字符间距（em），默认 `0` |
| `isFakeBoldText` | 伪粗体，默认 `false` |
| `isUnderlineText` | 文字下划线，默认 `false` |
| `isStrikeThruText` | 文字删除线，默认 `false` |

## 实例方法

| 方法 | 说明 |
| --- | --- |
| `measureText(text)` | 返回 `text` 的排版宽度，px |
| `getFontMetrics()` | 返回冻结对象 `{ top, ascent, descent, bottom, leading }`，单位 px |
| `setShadowLayer(options)` | 设置投影 `{ radius, dx, dy, color }`，传 `null` 清除投影 |
| `reset()` | 恢复默认设置，并清除 `shader`、`blendMode` 和 `typeface` |

## 对应的 Android API

`android.graphics.Paint`。

## 参见

- [`Canvas`](canvas.md)
- [`Shader`](shader.md)
- [`Typeface`](typeface.md)
