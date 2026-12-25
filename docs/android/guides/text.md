# 显示文字

这一篇讲怎么用 [`TextView`](../api/text-view.md) 在屏幕上显示文字：设字号、颜色和粗细，换字体，限制行数并加省略号，对齐，调行高和字间距，跟着系统的字体大小变化，让用户能复制。

## 推荐的做法

- **字号用 `textSize`，保持 `fontScaling` 是 `true`。** 用户在系统设置里调大字体时，文字跟着变大，看不清字的用户也能用。只有数字面板、图标字这类放大了会挤坏的地方，才把 `fontScaling` 写成 `false`。
- **粗细用 `Typeface.create()` 的 `weight`。** 400 是常规，700 是粗体。
- **长文字一定要想好放不下时怎么办。** 列表里的标题这类只能占一行的，写 `maxLines = 1` 和 `ellipsize = 'end'`。
- **先在自由的视图上设好属性，再放进页面。** 视图自由时就能写全部属性，放进页面时一次生效。

## 第一个例子

从空白 App 开始，在页面顶上显示一个标题、一段正文和一行说明。

```js
application.addEventListener('activitycreate', (e) => {
  const activity = e.activity;
  const page = new LinearLayout();
  page.orientation = 'vertical';
  page.paddingStart = 24;
  page.paddingEnd = 24;

  const title = new TextView();
  title.text = '账户概览';
  title.textSize = 28;
  title.typeface = Typeface.create(null, { weight: 700 });

  const body = new TextView();
  body.text = '这里显示你的总资产、今日收益和持仓。数据每 15 分钟更新一次，节假日不更新。';
  body.textSize = 16;
  body.lineHeight = 24;
  body.layout.margin = { top: 8 };

  const note = new TextView();
  note.text = '数据来源：交易所公开信息';
  note.textSize = 12;
  note.textColor = '#888888';
  note.layout.margin = { top: 16 };

  page.addView(title);
  page.addView(body);
  page.addView(note);
  activity.contentView = page;

  activity.addEventListener('windowinsetschange', () => {
    const insets = activity.windowInsets;
    if (insets === null) return;
    page.paddingTop = insets.systemBars.top + 16;
  });
});
```

**效果**

- 状态栏下面是粗体的「账户概览」，下面隔 8 dp 是 16 dp 的正文，正文按屏幕宽度自动换行，行距 24 dp。
- 最下面是一行 12 dp 的灰色小字。

单独试下面某一节时，先写这几行，再把那一节的代码接在后面：

```js
const title = new TextView();
const body = new TextView();
```

## 设字号和颜色

```js
title.textSize = 22;
title.textColor = '#1a1a1a';
body.textColor = 'rgba(0, 0, 0, 0.6)';
```

**效果**：标题变成 22 dp、接近黑色；正文变成 60% 不透明度的黑色。颜色的写法见[颜色](../api/colors.md)。

`textSize` 的单位是 dp。系统字体大小是默认值时，字就画成这么大。

## 加粗、斜体和换字体

```js
title.typeface = Typeface.create(null, { weight: 700 });
body.typeface = Typeface.create('serif', { italic: true });
```

**效果**：标题用系统默认的字体加粗；正文换成衬线字体的斜体。

`Typeface.create()` 的第一个参数是字体族：`null` 是系统默认的字体，也可以写 `'serif'`、`'sans-serif'`、`'monospace'` 这样的名字，或者一个已有的 `Typeface`。`weight` 从 1 到 1000，不在这个范围抛 `RangeError`。见 [`Typeface`](../api/typeface.md)。

### 用项目里的字体文件

把字体文件放进项目的 `assets/` 目录，用 `Typeface.createFromAsset()` 读：

```js
// 文件在项目的 assets/fonts/brand.ttf
const brand = Typeface.createFromAsset('fonts/brand.ttf');
title.typeface = brand;
```

**效果**：标题换成这个字体。

路径相对于项目的 `assets/` 目录。文件不存在时抛一个 `Error`，`name` 是系统给的异常名。字体在构建时打包进 App，读取是同步的。

## 只显示一行，放不下时加省略号

```js
title.text = '一个很长很长、一行肯定放不下的基金名称（A 类份额）';
title.maxLines = 1;
title.ellipsize = 'end';
```

**效果**：标题只占一行，放不下的部分在末尾换成 `…`。

`maxLines` 是 `null`（默认）时不限行数。只限行数不写 `ellipsize`，放不下的部分直接截掉，没有省略号。省略号也可以放在开头（`'start'`）或中间（`'middle'`），见 [`ellipsize`](../api/text-view/ellipsize.md)。

### 知道文字排了几行

```js
body.maxLines = 3;
body.addEventListener('layoutchange', () => {
  console.log(body.lineCount);
});
```

**效果**：`body` 每次排版之后，控制台输出它排出的行数，最多是 3。`lineCount` 在视图放进页面、排过一次版之前是 `null`。


## 让文字居中或靠右

```js
title.layout = { width: 'matchParent' };
title.gravity = ['centerHorizontal'];
```

**效果**：标题撑满父视图的宽度，文字在里面水平居中。

文字只有在视图比文字宽时才谈得上靠哪边。`TextView` 默认和文字一样宽，所以先用 `layout` 让它撑满父视图。`gravity` 每个方向写一个名字，两个方向都居中写 `['centerHorizontal', 'centerVertical']`，不收 `'center'`。见 [`gravity`](../api/text-view/gravity.md)。

## 调行高和字间距

```js
body.lineHeight = 26;
body.letterSpacing = 0.05;
```

**效果**：正文每行占 26 dp 高；字与字之间多出字号的 5%。

- `lineHeight` 是 `null`（默认）时用字体自己的行高。
- `letterSpacing` 的单位是字号的倍数（em），可以是负数，让字靠得更紧。

要让文字的第一行和别的视图对齐基线，用 [`firstBaselineToTopHeight`](../api/text-view/firstbaselinetotopheight.md)：它固定第一行的基线到视图顶边的距离，不随字号变化。

## 跟着系统的字体大小

用户在系统设置里调大字体时，`fontScaling` 是 `true`（默认）的文字一起变大。不需要写代码。

有的文字放大了会挤坏界面，比如数字键盘上的数字。这些文字关掉跟随：

```js
const digit = new TextView();
digit.text = '7';
digit.textSize = 32;
digit.fontScaling = false;
```

**效果**：`digit` 不管系统字体调多大，都画成 32 dp。

实际画字用的字号读 [`resolvedTextSize`](../api/text-view/resolvedtextsize.md)。从 Android 14 起，放大不是按比例的：在 Pixel 6（Android 17）上，系统字体调到 2 倍时，14 dp 的字画成 26 dp，100 dp 的字基本不变。

## 放不下时自动缩小字号

```js
const amount = new TextView();
amount.text = '¥ 12,345,678.90';
amount.maxLines = 1;
amount.layout = { width: 'matchParent' };
amount.autoSize = { min: 12, max: 40, step: 1 };
```

**效果**：`amount` 在一行里放得下时用 40 dp，放不下时一档一档往下缩，最小缩到 12 dp。

也可以只在几个字号里挑：`autoSize = { sizes: [16, 24, 32] }`。`autoSize` 改回 `null` 后，字号回到 `textSize`。见 [`autoSize`](../api/text-view/autosize.md)。

## 让数字等宽

金额、时间这类会跳动的数字，用等宽数字时位置不会左右晃：

```js
const clock = new TextView();
clock.text = '09:41:07';
clock.fontFeatureSettings = "'tnum'";
```

**效果**：每个数字占一样的宽度。字体本身要支持这个特性。

`fontFeatureSettings` 的写法和 CSS 的 `font-feature-settings` 一样。

## 加下划线、删除线和阴影

```js
const oldPrice = new TextView();
oldPrice.text = '¥ 199';
oldPrice.isStrikeThruText = true;

const link = new TextView();
link.text = '查看协议';
link.isUnderlineText = true;

const caption = new TextView();
caption.text = '在图片上的文字';
caption.textColor = '#ffffff';
caption.textShadow = { radius: 4, dx: 0, dy: 1, color: '#00000080' };
```

**效果**：原价中间有一条删除线；「查看协议」带下划线；白字带一圈半透明的黑色阴影，压在浅色图片上也看得清。

`textShadow` 的四项都要写，单位是 dp；写 `null` 去掉阴影。

## 让用户长按复制

```js
const orderNo = new TextView();
orderNo.text = '订单号 2026120500123';
orderNo.isTextSelectable = true;
```

**效果**：用户长按 `orderNo` 时选中文字，弹出系统的复制菜单。

## 参见

- [`TextView`](../api/text-view.md)：全部属性
- [`Typeface`](../api/typeface.md)：字体
- [单位](../api/units.md)：字号为什么是 dp
- [颜色](../api/colors.md)：颜色的写法
- [做一个输入框](text-input.md)：让用户输入文字
