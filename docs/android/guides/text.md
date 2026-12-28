# 显示文字

这一篇讲怎么用 [`TextView`](../api/text-view.md) 显示文字：设字号、颜色、字重与字体、行数省略、对齐、行高和字间距、自动缩字号，以及用 [`SpannableStringBuilder`](../api/spannable-string-builder.md) 显示局部样式与可点击链接。

`TextView` 中 `textSize`、`lineHeight`、`setLineSpacing`、`setShadowLayer`、`autoSize` 等长度属性默认使用原生像素（px）；需要用 `dp` 或 `sp` 等单位时可乘以 `activity.density` 或调用 `setTextSize(unit, size)`。

## 推荐的做法

- **字号按屏幕密度换算或使用 `setTextSize(unit, size)`**，保证在不同密度屏幕上视觉大小一致。
- **粗细和斜体使用 [`Typeface.create()`](../api/typeface.md)**（如 `{ weight: 700, italic: true }`）。
- **单行标题截断加省略号**，设置 `maxLines = 1` 和 `ellipsize = 'end'`。
- **局部样式或可点击链接**使用 [`SpannableStringBuilder`](../api/spannable-string-builder.md) 和 span 类，传给 `tv.setSpannableText(ssb)` 或 `tv.text = ssb`。

## 第一个例子

从空白 App 开始，在页面顶上显示标题、正文和说明文字。

```js
application.addEventListener('activitycreate', (e) => {
  const activity = e.activity;
  const px = (dp) => Math.round(dp * activity.density);

  const page = new LinearLayout(activity);
  page.orientation = 'vertical';
  page.setPadding(px(24), px(24), px(24), px(24));

  const title = new TextView(activity);
  title.text = '账户概览';
  title.textSize = px(28);
  title.typeface = Typeface.create(null, { weight: 700 });

  const body = new TextView(activity);
  body.text = '这里显示你的总资产、今日收益和持仓。数据每 15 分钟更新一次。';
  body.textSize = px(16);
  body.lineHeight = px(24);
  const bodyLp = new LinearLayoutParams(LayoutParams.MATCH_PARENT, LayoutParams.WRAP_CONTENT);
  bodyLp.topMargin = px(8);
  body.layoutParams = bodyLp;

  const note = new TextView(activity);
  note.text = '数据来源：交易所公开信息';
  note.textSize = px(12);
  note.textColor = Color.parseColor('#888888');
  const noteLp = new LinearLayoutParams(LayoutParams.MATCH_PARENT, LayoutParams.WRAP_CONTENT);
  noteLp.topMargin = px(16);
  note.layoutParams = noteLp;

  page.addView(title);
  page.addView(body);
  page.addView(note);
  activity.setContentView(page);
});
```

## 设字号和颜色

`textSize` 接收原生像素（px）；`setTextSize(unit, size)` 可指定 Android `TypedValue` 单位（`0` 为 px，`1` 为 dp，`2` 为 sp）。颜色为 32 位 ARGB 整数（见 [`Color`](../api/color.md)）：

```js
title.textSize = 48;
title.textColor = Color.parseColor('#1a1a1a');
body.textColor = Color.argb(0x99, 0, 0, 0);
```

## 加粗、斜体和自定义字体

```js
title.typeface = Typeface.create(null, { weight: 700 });
body.typeface = Typeface.create(Typeface.SERIF, { italic: true });

// 读取 assets/fonts/tall.ttf
const custom = Typeface.createFromAsset('fonts/tall.ttf');
title.typeface = custom;
```

## 行数限制与省略号

```js
title.text = '一个很长很长、一行肯定放不下的基金名称（A 类份额）';
title.maxLines = 1;
title.ellipsize = 'end';
```

排版完成后，可通过 [`layout`](../api/view.md) 事件读取只读属性 `lineCount` 和 `baseline`（px）：

```js
body.addEventListener('layout', () => {
  console.log(body.lineCount, body.baseline);
});
```

## 对齐、行高、字间距与自动缩字

- 水平/竖直对齐：用 `textAlignment`（`'center'`、`'textStart'`、`'textEnd'` 等）或 `gravity`（如 `Gravity.CENTER_HORIZONTAL | Gravity.CENTER_VERTICAL`）。
- 行高与字间距：`lineHeight`（px）、`setLineSpacing(add, mult)`（`add` 单位 px）、`letterSpacing`（单位 em）。
- 自动缩放字号：

```js
const amount = new TextView(activity);
amount.text = '¥ 12,345,678.90';
amount.maxLines = 1;
amount.layoutParams = new LinearLayoutParams(LayoutParams.MATCH_PARENT, LayoutParams.WRAP_CONTENT);
amount.autoSize = { min: 16, max: 40, step: 4 }; // 单位 px
```

也可指定固定候选字号列表：`amount.autoSize = { sizes: [18, 24, 32] }`；设 `null` 关闭自动缩放。

## 文字阴影与可变字体特性

```js
title.setShadowLayer(4, 2, 3, Color.BLACK); // radius, dx, dy 单位 px
title.clearShadowLayer();

const clock = new TextView(activity);
clock.text = '09:41:07';
clock.fontFeatureSettings = "'tnum'";
```

## 富文本与可点击链接

用 [`SpannableStringBuilder`](../api/spannable-string-builder.md) 组合局部样式，再调用 `tv.setSpannableText(ssb)`（或 `tv.text = ssb`）：

```js
const link = new ClickableSpan({ color: Color.BLUE, isUnderlineText: false });
link.addEventListener('click', () => {
  console.log('打开协议');
});

const ssb = new SpannableStringBuilder('我已阅读并同意 ');
ssb.append('《用户协议》', [new StyleSpan('bold'), link], 'exclusiveInclusive');

const tv = new TextView(activity);
tv.setSpannableText(ssb);
```

更多 span 类型见 [`ForegroundColorSpan`](../api/foreground-color-span.md)、[`BackgroundColorSpan`](../api/background-color-span.md)、[`AbsoluteSizeSpan`](../api/absolute-size-span.md)、[`RelativeSizeSpan`](../api/relative-size-span.md)、[`UnderlineSpan`](../api/underline-span.md)、[`StrikethroughSpan`](../api/strikethrough-span.md)、[`TypefaceSpan`](../api/typeface-span.md)。

## 参见

- [`TextView`](../api/text-view.md)
- [`Typeface`](../api/typeface.md)
- [`SpannableStringBuilder`](../api/spannable-string-builder.md)
- [`Color`](../api/color.md)
- [做一个输入框](text-input.md)
