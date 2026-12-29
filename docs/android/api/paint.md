---
type: reference
native: android.graphics.Paint
---

# `Paint`

**`Paint`** 保存用 [`Canvas`](canvas.md) 绘制几何图形、位图和文字时的颜色、描边、着色器、滤镜与字体样式。长度单位是像素（px）。

**继承关系**：没有父类。

## 构造函数

```js
new Paint()
new Paint(flags)
new Paint(paint)
```

- 无参创建默认画笔。
- `flags`：位标志整数，例如 `Paint.ANTI_ALIAS_FLAG`。
- `paint`：从已有 `Paint` 复制全部设置。

## 静态属性

| 常量 | 说明 |
| --- | --- |
| `Paint.ANTI_ALIAS_FLAG` | 抗锯齿标志 |
| `Paint.FILTER_BITMAP_FLAG` | 位图缩放过滤标志 |
| `Paint.DITHER_FLAG` | 抖动标志 |
| `Paint.FAKE_BOLD_TEXT_FLAG` | 伪粗体文字标志 |
| `Paint.STRIKE_THRU_TEXT_FLAG` | 文字删除线标志 |
| `Paint.UNDERLINE_TEXT_FLAG` | 文字下划线标志 |

## 实例属性

| 属性 | 说明 |
| --- | --- |
| `color` | 32 位 ARGB 整数颜色（见 [`Color`](color.md)） |
| `alpha` | 透明度，整数 `0..255` |
| `flags` | 启用的标志字符串数组（`PaintFlags[]`），如 `'antiAliasFlag'`、`'filterBitmapFlag'`、`'ditherFlag'`、`'underlineTextFlag'`、`'strikeThruTextFlag'`、`'fakeBoldTextFlag'`、`'linearTextFlag'`、`'subpixelTextFlag'`、`'embeddedBitmapTextFlag'`、`'textRunFlagLeftEdge'`、`'textRunFlagRightEdge'` |
| `style` | 绘制模式：`'fill'`、`'stroke'` 或 `'fillAndStroke'` |
| `strokeWidth` | 描边宽度，px |
| `strokeCap` | 线端帽：`'butt'`、`'round'` 或 `'square'` |
| `strokeJoin` | 折线拐角：`'miter'`、`'round'` 或 `'bevel'` |
| `strokeMiter` | 斜接尖角上限比例 |
| `isAntiAlias` | 是否开启抗锯齿 |
| `isDither` | 是否开启抖动 |
| `isFilterBitmap` | 缩放绘制位图时是否双线性插值过滤 |
| `shader` | [`Shader`](shader.md) 或 `null` |
| `colorFilter` | [`ColorFilter`](color-filter.md) 或 `null` |
| `maskFilter` | [`MaskFilter`](mask-filter.md) 或 `null` |
| `textSize` | 文字字号，px |
| `textAlign` | 水平对齐基点：`'left'`、`'center'` 或 `'right'` |
| `letterSpacing` | 字符间距（em） |
| `isFakeBoldText` | 是否伪粗体 |
| `isUnderlineText` | 是否文字下划线 |
| `isStrikeThruText` | 是否文字删除线 |
| `shadowLayerRadius` <small>只读</small> | 阴影层半径，px |
| `shadowLayerDx` <small>只读</small> | 阴影层水平偏移，px |
| `shadowLayerDy` <small>只读</small> | 阴影层竖直偏移，px |
| `shadowLayerColor` <small>只读</small> | 阴影层 32 位 ARGB 整数颜色 |

## 实例方法

| 方法 | 说明 |
| --- | --- |
| `reset()` | 恢复默认设置 |
| `set(src)` | 从另一个 `Paint` 复制设置 |
| `setARGB(a, r, g, b)` | 用 `0..255` 分量设置颜色 |
| `setShadowLayer(radius, dx, dy, shadowColor)` | 设置阴影层（`radius`、`dx`、`dy` 单位 px；`shadowColor` 为 32 位 ARGB 整数） |
| `clearShadowLayer()` | 清除阴影层 |
| `getShader()` / `setShader(shader)` | 读取或设置 [`Shader`](shader.md)（`setShader` 返回传入的着色器或 `null`） |
| `getColorFilter()` / `setColorFilter(filter)` | 读取或设置 [`ColorFilter`](color-filter.md) |
| `getMaskFilter()` / `setMaskFilter(filter)` | 读取或设置 [`MaskFilter`](mask-filter.md) |
| `measureText(text)` | 返回 `text` 的排版宽度，px |
| `ascent()` | 当前字号下基线到上坡度的距离（负值），px |
| `descent()` | 当前字号下基线到下坡度的距离（正值），px |
| `getFontSpacing()` | 推荐行距，px |

## 示例

```js
const paint = new Paint(Paint.ANTI_ALIAS_FLAG);
paint.color = Color.BLUE;
paint.style = 'fill';
paint.strokeWidth = 6;
paint.strokeCap = 'round';
paint.textSize = 24;
console.log(paint.measureText('ABC'));
```

## 对应的 Android API

`android.graphics.Paint`。

## 参见

- [`Canvas`](canvas.md)
- [`Shader`](shader.md)
- [`ColorFilter`](color-filter.md)
- [`MaskFilter`](mask-filter.md)
- [`Color`](color.md)
