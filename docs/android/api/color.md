---
type: reference
native: android.graphics.Color
---

# `Color`

**`Color`** 提供 Android 32 位有符号 ARGB 整数颜色常量与分量编解码静态方法。在绘图、[`Drawable`](drawable.md)、[`TextView`](text-view.md) 和 Span API 中，颜色均以这种 32 位整数表示。

**继承关系**：没有父类。

## 构造函数

不能用 `new` 创建。`new Color()` 抛 `TypeError`。

## 静态属性

| 常量 | 说明 |
| --- | --- |
| `Color.BLACK` | 不透明黑色 |
| `Color.BLUE` | 不透明蓝色 |
| `Color.CYAN` | 不透明青色 |
| `Color.DKGRAY` | 深灰色 |
| `Color.GRAY` | 灰色 |
| `Color.GREEN` | 不透明绿色 |
| `Color.LTGRAY` | 浅灰色 |
| `Color.MAGENTA` | 品红色 |
| `Color.RED` | 不透明红色 |
| `Color.TRANSPARENT` | 全透明（`0`） |
| `Color.WHITE` | 不透明白色 |
| `Color.YELLOW` | 不透明黄色 |

## 静态方法

| 方法 | 说明 |
| --- | --- |
| `Color.argb(alpha, red, green, blue)` | 用 `0..255` 的四个通道合成 32 位 ARGB 整数 |
| `Color.rgb(red, green, blue)` | 用 `0..255` 的三原色合成不透明 ARGB 整数（alpha 为 `255`） |
| `Color.parseColor(colorString)` | 解析 `#RRGGBB`、`#AARRGGBB` 或 Android 命名颜色字符串；格式无效抛异常 |
| `Color.alpha(color)` | 提取 alpha 通道（`0..255`） |
| `Color.red(color)` | 提取红色通道（`0..255`） |
| `Color.green(color)` | 提取绿色通道（`0..255`） |
| `Color.blue(color)` | 提取蓝色通道（`0..255`） |

## 示例

```js
const c = Color.argb(0xff, 0x12, 0x34, 0x56);
console.log(Color.alpha(c), Color.red(c), Color.green(c), Color.blue(c));
const parsed = Color.parseColor('#123456');
console.log(parsed === Color.rgb(0x12, 0x34, 0x56));
```

## 对应的 Android API

`android.graphics.Color`。

## 参见

- [`ColorStateList`](color-state-list.md)
- [`ColorDrawable`](color-drawable.md)
- [`Paint`](paint.md)
