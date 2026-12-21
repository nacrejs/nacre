---
type: reference
native: android.widget.TextView
status: partial
---

# `TextView`

**`TextView`** 表示一段显示在屏幕上的文字。文字的内容、字号、颜色、字体、对齐、行数都由它的属性决定。

`TextView` 只负责显示，用户不能改里面的文字。要让用户输入，用它的子类 [`EditText`](edit-text.md)。`TextView` 也是[视图](view.md)：内边距、背景、点击事件来自 `View`。

`TextView` 的属性全部是[状态](native-classes.md#四类成员)：视图自由时就能写，写进去的值原样读回（`textLocales`、`minimumFontMetrics` 读回的是一份冻结的副本）。只有 `resolvedTextSize`、`lineCount`、`baseline` 三个是页面值，要等它放进页面、排过版才有。它建出来不带系统主题的样式，各属性的默认值是固定的，写在各自的成员页上。

**继承关系**：`EventTarget` → [`View`](view.md) → `TextView`

怎么用它做标题、正文、多行省略这类常见的文字，见指南[显示文字](../guides/text.md)。

## 构造函数

[`TextView()`](text-view/constructor.md)

创建一个自由的 `TextView`，文字是空的。

## 实例属性

还继承 [`View`](view.md) 的属性。`TextView` 常用的继承属性是 `paddingTop` 等四个内边距、[`textAlignment`](view/textalignment.md)、`layout`、`background`。

标着「Android 13 起」「Android 15 起」的属性，在更老的系统上视图没有它：`'lineBreakStyle' in label` 是 `false`。用之前先判断。

内容：

| 属性 | 说明 |
| --- | --- |
| [`text`](text-view/text.md) | 显示的文字（字符串或 [`SpannableStringBuilder`](spannable-string-builder.md)） |

字体和字号：

| 属性 | 说明 |
| --- | --- |
| [`textSize`](text-view/textsize.md) | 字号，dp |
| [`fontScaling`](text-view/fontscaling.md) | 字号是否跟着系统的字体大小设置放大缩小 |
| [`typeface`](text-view/typeface.md) | 字体 |
| [`fontVariationSettings`](text-view/fontvariationsettings.md) | 可变字体的轴，比如粗细 |
| [`fontFeatureSettings`](text-view/fontfeaturesettings.md) | 字体的特性，比如等宽数字 |
| [`autoSize`](text-view/autosize.md) | 放不下时自动缩小字号 |
| [`textScaleX`](text-view/textscalex.md) | 把字横向拉宽或压窄的倍数 |
| [`resolvedTextSize`](text-view/resolvedtextsize.md) <small>只读</small> | 实际画字用的字号 |

颜色和装饰：

| 属性 | 说明 |
| --- | --- |
| [`textColor`](text-view/textcolor.md) | 文字颜色 |
| [`highlightColor`](text-view/highlightcolor.md) | 选中的文字底下的颜色 |
| [`textShadow`](text-view/textshadow.md) | 文字的阴影 |
| [`isUnderlineText`](text-view/isunderlinetext.md) | 加下划线 |
| [`isStrikeThruText`](text-view/isstrikethrutext.md) | 加删除线 |

行和间距：

| 属性 | 说明 |
| --- | --- |
| [`letterSpacing`](text-view/letterspacing.md) | 字间距，字号的倍数 |
| [`lineHeight`](text-view/lineheight.md) | 行高 |
| [`firstBaselineToTopHeight`](text-view/firstbaselinetotopheight.md) | 第一行的基线到视图顶边的距离 |
| [`lastBaselineToBottomHeight`](text-view/lastbaselinetobottomheight.md) | 最后一行的基线到视图底边的距离 |
| [`includeFontPadding`](text-view/includefontpadding.md) | 是否在行的上下留出字体的额外空间 |
| [`maxLines`](text-view/maxlines.md) | 最多显示几行 |
| [`minLines`](text-view/minlines.md) | 至少占几行的高度 |
| [`ellipsize`](text-view/ellipsize.md) | 放不下时省略号放在哪 |
| [`marqueeRepeatLimit`](text-view/marqueerepeatlimit.md) | 跑马灯滚几遍 |
| [`lineCount`](text-view/linecount.md) <small>只读</small> | 排出了几行 |
| [`baseline`](text-view/baseline.md) <small>只读</small> | 第一行的基线到视图顶边的距离 |

换行和对齐：

| 属性 | 说明 |
| --- | --- |
| [`breakStrategy`](text-view/breakstrategy.md) | 怎样决定在哪里换行 |
| [`hyphenationFrequency`](text-view/hyphenationfrequency.md) | 自动断字的多少 |
| [`justificationMode`](text-view/justificationmode.md) | 是否两端对齐 |
| [`lineBreakStyle`](text-view/linebreakstyle.md) | 中文、日文换行守多严的规则。Android 13 起 |
| [`lineBreakWordStyle`](text-view/linebreakwordstyle.md) | 日文、韩文是否在词组之间换行。Android 13 起 |

语言：

| 属性 | 说明 |
| --- | --- |
| [`textLocales`](text-view/textlocales.md) | 文字的语言：决定字形、断字和换行的规则 |

行高和字形的范围：

| 属性 | 说明 |
| --- | --- |
| [`isElegantTextHeight`](text-view/iseleganttextheight.md) | 是否给伸得很高的文字留够空间 |
| [`isFallbackLineSpacing`](text-view/isfallbacklinespacing.md) | 用到后备字体的行是否加高 |
| [`isLocalePreferredLineHeightForMinimumUsed`](text-view/islocalepreferredlineheightforminimumused.md) | 每行是否至少留出文字的语言通常需要的行高。Android 15 起 |
| [`minimumFontMetrics`](text-view/minimumfontmetrics.md) | 每行至少要有的高度。Android 15 起 |
| [`useBoundsForWidth`](text-view/useboundsforwidth.md) | 是否按字形画出来的范围量宽度。Android 15 起 |
| [`shiftDrawingOffsetForStartOverhang`](text-view/shiftdrawingoffsetforstartoverhang.md) | 第一个字往开头伸出去时，是否把文字往里挪。Android 15 起 |

位置和选择：

| 属性 | 说明 |
| --- | --- |
| [`gravity`](text-view/gravity.md) | 文字在视图里靠哪边 |
| [`isTextSelectable`](text-view/istextselectable.md) | 用户能不能长按选中、复制 |
| [`selectAllOnFocus`](text-view/selectallonfocus.md) | 拿到焦点时是否选中全部文字 |

光标和选择柄：

| 属性 | 说明 |
| --- | --- |
| [`textCursorDrawable`](text-view/textcursordrawable.md) | 输入框里的光标 |
| [`textSelectHandle`](text-view/textselecthandle.md) | 光标下面的选择柄 |
| [`textSelectHandleLeft`](text-view/textselecthandleleft.md) | 选中范围开头那一端的选择柄 |
| [`textSelectHandleRight`](text-view/textselecthandleright.md) | 选中范围末尾那一端的选择柄 |

## 实例方法

`TextView` 没有自己的方法。继承 [`View`](view.md) 的方法，比如 `measure()`、`animate()`。

## 事件

`TextView` 没有自己的事件。常用的是继承自 [`View`](view.md) 的这几个：

| 事件 | 什么时候派发 |
| --- | --- |
| [`click`](view/click-event.md) | 用户点了这段文字 |
| [`layoutchange`](view/layoutchange-event.md) | 位置或大小变了，比如文字变长之后 |

## 字号和系统的字体大小

用户可以在系统设置里调字体大小。`fontScaling` 是 `true`（默认）时，`textSize`、`lineHeight`、`firstBaselineToTopHeight`、`lastBaselineToBottomHeight`、`autoSize` 跟着这个设置放大缩小；是 `false` 时它们是固定的 dp。

从 Android 14 起，放大不是按比例的：在 Pixel 6（Android 17）上，系统把字体调到 2 倍时，14 dp 的字画成 26 dp，100 dp 的字还是 100 dp，大字基本不放大。实际画字用的字号读 [`resolvedTextSize`](text-view/resolvedtextsize.md)。

用户改了设置之后，运行时把页面上所有 `TextView` 的这几项重新交给系统，代码不需要处理。

## 示例

### 页面上的标题和正文

从空白 App 开始，在页面顶上显示一个大标题和一段灰色的正文。

```js
application.addEventListener('activitycreate', (e) => {
  const activity = e.activity;
  const root = new LinearLayout();
  root.orientation = 'vertical';
  root.paddingStart = 24;
  root.paddingEnd = 24;

  const title = new TextView();
  title.text = '今日行情';
  title.textSize = 28;
  title.typeface = Typeface.create(null, { weight: 700 });

  const body = new TextView();
  body.text = '收盘价按交易所公布的数据更新，每 15 分钟刷新一次。';
  body.textSize = 16;
  body.textColor = '#666666';
  body.lineHeight = 24;

  root.addView(title);
  root.addView(body);
  activity.contentView = root;

  activity.addEventListener('windowinsetschange', () => {
    const insets = activity.windowInsets;
    if (insets === null) return;
    root.paddingTop = insets.systemBars.top + 16;
  });
});
```

**效果**

- 状态栏下面是粗体的「今日行情」，下面是一段 16 dp 的灰色正文。
- 正文超过一行时自动换行，行与行之间是 24 dp。

这段代码没有作为一个整体在真机上运行过。其中用到的每个 API 都在验收用例里运行过。

### 只显示一行，放不下时加省略号

```js
const name = new TextView();
name.text = '一个很长很长、一行肯定放不下的商品名称，后面还有规格说明';
name.maxLines = 1;
name.ellipsize = 'end';
```

**效果**：放进页面后只显示一行，放不下的部分在末尾换成 `…`。**未在真机验证。**

更多写法见指南[显示文字](../guides/text.md)。

## 对应的 Android API

| Java | JS |
| --- | --- |
| `new TextView(context)` | `new TextView()` |
| `tv.setText("Hi")` | `tv.text = 'Hi'` |
| `tv.setTextSize(TypedValue.COMPLEX_UNIT_SP, 16)` | `tv.textSize = 16` |
| `tv.setTextColor(Color.parseColor("#666666"))` | `tv.textColor = '#666666'` |
| `tv.setTypeface(Typeface.DEFAULT, Typeface.BOLD)` | `tv.typeface = Typeface.create(null, { weight: 700 })` |
| `tv.setGravity(Gravity.CENTER)` | `tv.gravity = ['centerHorizontal', 'centerVertical']` |
| `tv.setMaxLines(1)` | `tv.maxLines = 1` |
| `tv.setEllipsize(TextUtils.TruncateAt.END)` | `tv.ellipsize = 'end'` |
| `tv.setShadowLayer(4, 0, 2, Color.BLACK)` | `tv.textShadow = { radius: 4, dx: 0, dy: 2, color: '#000000' }` |
| `tv.setAutoSizeTextTypeUniformWithConfiguration(12, 40, 1, COMPLEX_UNIT_DIP)` | `tv.autoSize = { min: 12, max: 40, step: 1 }` |
| `tv.setBreakStrategy(Layout.BREAK_STRATEGY_BALANCED)` | `tv.breakStrategy = 'balanced'` |
| `tv.setTextLocales(LocaleList.forLanguageTags("ja-JP"))` | `tv.textLocales = ['ja-JP']` |
| `tv.setMarqueeRepeatLimit(-1)` | `tv.marqueeRepeatLimit = Infinity` |
| `tv.getLineCount()` | `tv.lineCount` |

## 参见

- [显示文字](../guides/text.md)：标题、正文、行数、省略号、字体、对齐
- [`Typeface`](typeface.md)：`typeface` 属性的类型
- [`EditText`](edit-text.md)：能输入的文字
- [单位](units.md)：字号为什么是 dp，怎么跟着系统字体大小变
- [颜色](colors.md)：颜色的写法
