---
type: reference
native: android.widget.TextView
---

# `TextView`

**`TextView`** 表示在屏幕上显示文字或富文本（[`SpannableStringBuilder`](spannable-string-builder.md)）的视图。字号、行高、阴影和宽高限制等长度属性与方法均以原生像素（px）为单位；如需指定其他 Android 单位（如 dp 或 sp），可使用 [`setTextSize(unit, size)`](#实例方法)。

**继承关系**：[`EventTarget`](event-target.md) → [`View`](view.md) → `TextView`

子类：[`EditText`](edit-text.md)。

怎么排版标题、正文、多行省略和富文本，见指南[显示文字](../guides/text.md)。

## 构造函数

```js
new TextView(activity)
```

- `activity`：[`Activity`](activity.md) 实例。

## 实例属性

还继承 [`View`](view.md) 的属性（例如 `textAlignment`、`layoutParams`、`background`、内边距）。标有「Android 13 起」的属性在 Android 12 及以下设备上不存在，使用前建议先判断 `'lineBreakStyle' in tv`。

内容、字体与字号：

| 属性 | 说明 |
| --- | --- |
| `text` | 显示文字；写字符串或 [`SpannableStringBuilder`](spannable-string-builder.md)（读取时返回字符串） |
| `hint` | 内容为空时显示的提示文字 |
| `typeface` | [`Typeface`](typeface.md) 或 `null` |
| `textSize` | 字号，px（写负数抛 `RangeError`） |
| `textScaleX` | 字形横向缩放比例（默认 `1`） |
| `fontVariationSettings` | 可变字体轴设置字符串或 `null` |
| `fontFeatureSettings` | OpenType 字体特性字符串或 `null` |
| `autoSize` | 自动缩放配置 `{ min, max, step }`、`{ sizes }`（单位 px）或 `null`；`min >= max` 或非正数抛 `RangeError` |
| `textLocales` | BCP 47 语言标签只读数组或 `null`（写空数组抛 `RangeError`） |

颜色与装饰：

| 属性 | 说明 |
| --- | --- |
| `textColor` | 文字颜色（32 位 ARGB 整数，见 [`Color`](color.md)） |
| `hintTextColor` | 提示文字颜色（32 位 ARGB 整数） |
| `linkTextColor` | 链接颜色（32 位 ARGB 整数） |
| `textShadow` <small>只读</small> | 冻结对象 `{ radius, dx, dy, color }`（长度单位 px，`color` 为 32 位 ARGB 整数） |
| `linksClickable` | 是否允许点击链接 |
| `autoLinkMask` | 自动识别链接的位掩码 |

行、对齐与换行：

| 属性 | 说明 |
| --- | --- |
| `gravity` | 内容对齐标志位（由 `Gravity` 常量组合） |
| `letterSpacing` | 字符间距（em） |
| `lineHeight` | 行高，px（写负数抛 `RangeError`） |
| `lineSpacingExtra` <small>只读</small> | 额外行距，px |
| `lineSpacingMultiplier` <small>只读</small> | 行距倍数 |
| `includeFontPadding` | 是否保留字体上下额外留白 |
| `compoundDrawablePadding` | 复合 Drawable 与文字间距，px |
| `maxLines` | 最大行数 |
| `minLines` | 最小行数 |
| `minEms` / `maxEms` | 最小 / 最大宽度（按 `em` 字符数） |
| `minWidth` / `maxWidth` | 最小 / 最大宽度，px |
| `ellipsize` | 省略方式：`'end'`、`'marquee'`、`'middle'`、`'start'` |
| `marqueeRepeatLimit` | 跑马灯重复次数（`-1` 表示无限） |
| `breakStrategy` | 换行策略：`'simple'`、`'highQuality'`、`'balanced'` |
| `hyphenationFrequency` | 断字频率：`'none'`、`'normal'`、`'full'`、`'normalFast'`（Android 13 起）、`'fullFast'`（Android 13 起） |
| `justificationMode` | 两端对齐模式：`'none'`、`'interWord'`、`'interCharacter'`（Android 15 起） |
| `lineBreakStyle` | 换行严格度：`'none'`、`'loose'`、`'normal'`、`'strict'`（Android 13 起）；`'noBreak'`、`'auto'`（Android 15 起） |
| `lineBreakWordStyle` | 词组换行规则：`'none'`、`'phrase'`（Android 13 起）；`'auto'`（Android 15 起） |
| `isElegantTextHeight` | 是否为高字形保留额外高度 |
| `isFallbackLineSpacing` | 是否启用回退字体行距 |
| `lineCount` <small>只读</small> | 排版后的实际行数 |
| `baseline` <small>只读</small> | 第一行基线到视图顶边的距离，px |

输入、选区与句柄：

| 属性 | 说明 |
| --- | --- |
| `inputType` | 输入类型位标志（见 [`InputType`](input-type.md)） |
| `imeOptions` | 输入法选项位标志（见 [`EditorInfo`](editor-info.md)） |
| `selectionStart` <small>只读</small> | 当前选区起始下标 |
| `selectionEnd` <small>只读</small> | 当前选区结束下标 |
| `selectAllOnFocus` | 获得焦点时是否全选 |
| `isCursorVisible` | 是否显示光标 |
| `showSoftInputOnFocus` | 获得焦点时是否自动弹出软键盘 |
| `textCursorDrawable` | 光标 [`Drawable`](drawable.md) 或 `null` |
| `textSelectHandle` | 选择光标句柄 [`Drawable`](drawable.md) 或 `null` |
| `textSelectHandleLeft` | 左侧选择句柄 [`Drawable`](drawable.md) 或 `null` |
| `textSelectHandleRight` | 右侧选择句柄 [`Drawable`](drawable.md) 或 `null` |

## 实例方法

还继承 [`View`](view.md) 的方法。

| 方法 | 说明 |
| --- | --- |
| `setSpannableText(text)` | 设置 [`SpannableStringBuilder`](spannable-string-builder.md) 富文本 |
| `setTextColor(color)` | 设置文字颜色（32 位 ARGB 整数） |
| `setHintTextColor(color)` | 设置提示文字颜色（32 位 ARGB 整数） |
| `setLinkTextColor(color)` | 设置链接颜色（32 位 ARGB 整数） |
| `setTextSize(unit, size)` | 按 Android `TypedValue` 单位（如 `0` 为 px、`1` 为 dp、`2` 为 sp）设置字号 |
| `setLineSpacing(add, mult)` | 设置额外行距（px）和行距倍数 |
| `setLines(lines)` / `setMinLines(minLines)` | 设置固定行数 / 最小行数 |
| `setSingleLine(singleLine)` | 设置是否单行显示 |
| `setAllCaps(allCaps)` | 设置是否全部显示为大写 |
| `setEms(ems)` | 同时把最小和最大宽度设为 `ems` |
| `setShadowLayer(radius, dx, dy, color)` | 设置文字阴影（`radius`、`dx`、`dy` 单位 px，`color` 为 32 位 ARGB 整数；`radius < 0` 抛 `RangeError`） |
| `clearShadowLayer()` | 清除文字阴影 |

## 事件

还继承 [`View`](view.md) 的事件（如 `click`、`layout`、`focus`、`blur`）。

| 事件 | 事件类 | 什么时候派发 |
| --- | --- | --- |
| `input` | [`InputEvent`](input-event.md) | 文本变更后**同步**派发（不可取消） |
| `editoraction` | [`EditorActionEvent`](editor-action-event.md) | 按下输入法动作键时**同步**派发，调 `event.preventDefault()` 可拦截默认动作 |

## 示例

```js
const tv = new TextView(activity);
tv.textAlignment = 'center';
tv.typeface = Typeface.create(Typeface.SERIF, { weight: 700, italic: true });
tv.textSize = 48;
tv.textColor = Color.BLUE;
tv.autoSize = { min: 16, max: 40, step: 4 };
```

## 对应的 Android API

`android.widget.TextView`。

## 参见

- [`EditText`](edit-text.md)
- [`Typeface`](typeface.md)
- [`SpannableStringBuilder`](spannable-string-builder.md)
- [`Color`](color.md)
- [显示文字](../guides/text.md)
