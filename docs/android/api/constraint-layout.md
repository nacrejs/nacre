---
type: reference
native: androidx.constraintlayout.widget.ConstraintLayout
status: partial
---

# `ConstraintLayout`

**`ConstraintLayout`** 是按约束摆子视图的容器：每个子视图说「我的哪条边和谁的哪条边对齐」，对齐的对象是容器本身或者同一个容器里的别的子视图。约束写在子视图的 [`layout.constraints`](view/layout.md#constraints) 上。

一个卡片里头像、名字、时间、按钮彼此对齐，这类各个视图互相参照的排法用它，一层就能摆完，不用嵌好几层 `LinearLayout`。

它来自 AndroidX 的 `androidx.constraintlayout` 库，生成的工程已经带着，不用另外装。

**继承关系**：`EventTarget` → [`View`](view.md) → [`ViewGroup`](view-group.md) → `ConstraintLayout`

怎么用约束摆一张卡片、一排按钮，见指南[用布局容器排版](../guides/layouts.md)。

## 构造函数

[`ConstraintLayout()`](constraint-layout/constructor.md)

建一个自由的、空的 `ConstraintLayout`。

## 实例属性

还继承 [`ViewGroup`](view-group.md) 和 [`View`](view.md) 的属性：[`children`](view-group/children.md)、[`clipChildren`](view-group/clipchildren.md)、[`clipToPadding`](view-group/cliptopadding.md)，和 `View` 的 [`layout`](view/layout.md)、四个内边距、[`background`](view/background.md) 等。

下面四个只在 `ConstraintLayout` 自己的宽或高是 `'wrapContent'` 时起作用：

| 属性 | 说明 |
| --- | --- |
| [`minWidth`](constraint-layout/minwidth.md) | 最小宽度 |
| [`minHeight`](constraint-layout/minheight.md) | 最小高度 |
| [`maxWidth`](constraint-layout/maxwidth.md) | 最大宽度，`null` 是不限 |
| [`maxHeight`](constraint-layout/maxheight.md) | 最大高度，`null` 是不限 |

## 实例方法

没有自己的方法。继承 [`ViewGroup`](view-group.md) 的 [`addView()`](view-group/addview.md)、[`removeView()`](view-group/removeview.md)、[`removeAllViews()`](view-group/removeallviews.md)，和 [`View`](view.md) 的方法。

## 事件

没有自己的事件。继承 [`View`](view.md#事件) 的事件。

## 子视图怎么摆

`ConstraintLayout` 读子视图 [`layout`](view/layout.md) 里的 `width`、`height`、`margin` 和 `constraints`，不读 `weight`、`gravity`。

- 子视图没写宽高时是 `'wrapContent'` × `'wrapContent'`。
- 宽或高写 `'matchConstraint'` 时，由约束定：填满两个对齐对象之间的空间。这个值只在 `ConstraintLayout` 里有意义，在别的容器里当成没写。
- 子视图没写约束时摆在左上角。

## 约束

`constraints` 是一个对象，下面的成员都可以不写。全部成员、默认值和写错时的报错见 [`View`：`layout`](view/layout.md#constraints)。

### 对齐一条边

`start`、`end`、`top`、`bottom`、`baseline` 五个成员各管一条边，值是这条边对齐的对象：

| 写法 | 意思 |
| --- | --- |
| `'parent'` | 和容器的同一条边对齐 |
| 一个视图 | 和这个视图的同一条边对齐 |
| `{ to, edge }` | 和 `to`（一个视图或 `'parent'`）的 `edge` 这条边对齐 |
| `null` | 不对齐（默认） |

`start: { to: avatar, edge: 'end' }` 读作「我的起始边贴着 `avatar` 的结束边」，就是排在 `avatar` 后面。`edge` 只能是同一个方向的边：`start`、`end` 写 `'start'` 或 `'end'`，`top`、`bottom` 写 `'top'` 或 `'bottom'`，`baseline` 写 `'baseline'`、`'top'` 或 `'bottom'`。

`layout.margin` 算在里面：`start: 'parent'` 加上 `margin: { start: 16 }`，离容器的起始边 16 dp。

对齐的对象必须是同一个 `ConstraintLayout` 里的子视图。不在里面时，这一条不起作用，也不报错；对象后来加了进来，下一次排版就起作用。

### 两头都对齐：居中和偏向

同一个方向的两条边都对齐了（`start` 和 `end`，或者 `top` 和 `bottom`）：

- 宽或高是具体的 dp 或 `'wrapContent'` 时，视图在两个对象之间居中。`horizontalBias`、`verticalBias`（0–1，默认 0.5）改偏向哪边：0 贴着起始（上面）的对象，1 贴着结束（下面）的对象。
- 宽或高是 `'matchConstraint'` 时，填满两个对象之间。`widthPercent`、`heightPercent` 改成占容器宽、高的比例；`minWidth`、`maxWidth`、`minHeight`、`maxHeight` 限制它的大小。
- 宽或高是 `'wrapContent'`、内容比两个对象之间还大时，视图照内容的大小、居中，伸出两个对象之外。写 `constrainedWidth: true`（或 `constrainedHeight`）把它夹在两个对象之间。

### 链

几个视图在一个方向上首尾互相对齐（甲的 `end` 对乙的 `start`，乙的 `start` 对甲的 `end`），两头再对齐容器，就组成一条链，整条链一起分这个方向上的空间。样式写在链的第一个视图上（`horizontalChainStyle`、`verticalChainStyle`）：

| 样式 | 效果 |
| --- | --- |
| `'spread'`（默认） | 视图均匀散开 |
| `'spreadInside'` | 均匀散开，两头的视图贴着两端 |
| `'packed'` | 视图挨在一起，整体居中 |

链里宽是 `'matchConstraint'` 的视图按 `horizontalWeight` 分空间（竖向链是高和 `verticalWeight`）。

### 按比例定大小

`dimensionRatio` 写成 `'宽:高'`（`'16:9'`、`'2:1'`），或者一个比值（`'0.5'`）。宽和高有一个是 `'matchConstraint'` 时，它由另一个按比例算出来。两个都是 `'matchConstraint'` 时在前面加 `'W,'` 或 `'H,'` 说明算哪一个：`'H,16:9'` 是按宽算高。

### 围着一个视图摆

`circle: { to, radius, angle }` 把视图的中心放在 `to` 的中心的某个方向上：`radius` 是距离（dp），`angle` 是角度（度，0 朝正上方，顺时针增大）。

### 别的

| 成员 | 效果 |
| --- | --- |
| `goneMargin` | 某条边对齐的视图 [`visibility`](view/visibility.md) 是 `'gone'` 时，这条边改用的外边距 |
| `baselineMargin` | 基线对齐时的外边距 |
| `wrapBehaviorInParent` | 容器是 `'wrapContent'`、算自己多大时，算不算这个视图 |

## 示例

### 几种约束排出来的位置

容器是 320 × 160 dp。

```js
const cl = new ConstraintLayout();
cl.layout = { width: 320, height: 160 };

const topLeft = new View();
topLeft.layout = { width: 80, height: 48, margin: { start: 8, top: 8 }, constraints: { start: 'parent', top: 'parent' } };

const center = new View();
center.layout = { width: 80, height: 48, constraints: { start: 'parent', end: 'parent', top: 'parent', bottom: 'parent' } };

const fill = new View();
fill.layout = {
  width: 'matchConstraint',
  height: 16,
  constraints: { start: { to: topLeft, edge: 'end' }, end: 'parent', top: { to: topLeft, edge: 'bottom' } },
};

const biased = new View();
biased.layout = { width: 96, height: 48, constraints: { start: 'parent', end: 'parent', bottom: 'parent', horizontalBias: 0.25 } };

cl.addView(topLeft);
cl.addView(center);
cl.addView(fill);
cl.addView(biased);
```

**效果**：`cl` 放进页面、排完版之后，各视图的 [`frame`](view/frame.md)（x、y、宽、高，dp）是：

| 视图 | frame | 为什么 |
| --- | --- | --- |
| `topLeft` | 8, 8, 80, 48 | 贴着容器的左上，加上外边距 |
| `center` | 120, 56, 80, 48 | 四条边都对齐容器，居中 |
| `fill` | 88, 56, 232, 16 | 从 `topLeft` 的右下角开始，宽填到容器右边 |
| `biased` | 56, 112, 96, 48 | 左右都对齐容器，偏向 0.25；贴着底边 |

### 两个按钮挨在一起、整体居中

```js
const bar = new ConstraintLayout();
bar.layout = { width: 'matchParent', height: 64 };
const cancel = new TextView();
const ok = new TextView();
cancel.text = '取消';
ok.text = '确定';
cancel.layout = {
  margin: { end: 8 },
  constraints: {
    start: 'parent',
    end: { to: ok, edge: 'start' },
    top: 'parent',
    bottom: 'parent',
    horizontalChainStyle: 'packed',
  },
};
ok.layout = {
  constraints: { start: { to: cancel, edge: 'end' }, end: 'parent', top: 'parent', bottom: 'parent' },
};
bar.addView(cancel);
bar.addView(ok);
```

**效果**：`bar` 放进页面后，「取消」「确定」挨在一起，中间隔 8 dp，两个字作为一个整体在这一行里水平、竖直都居中。两个视图互相引用，所以先把两个都建出来，再写约束。

### 按比例算出高

```js
const card = new ConstraintLayout();
card.layout = { width: 320, height: 160 };
const thumb = new View();
thumb.layout = {
  width: 64,
  height: 'matchConstraint',
  constraints: { start: 'parent', top: 'parent', bottom: 'parent', dimensionRatio: '2:1' },
};
card.addView(thumb);
```

**效果**：`thumb` 宽 64 dp，高按 2:1 算出来是 32 dp；上下两边都对齐容器，所以在 160 dp 高的容器里竖直居中。排完版 `thumb.frame` 是 0, 64, 64, 32。

## 对应的 Android API

| Java（`ConstraintLayout.LayoutParams`） | JS（`layout.constraints`） |
| --- | --- |
| `startToStart = PARENT_ID` | `start: 'parent'` |
| `startToEnd = avatar.getId()` | `start: { to: avatar, edge: 'end' }` |
| `topToTop = avatar.getId()` | `top: avatar` |
| `baselineToBaseline = title.getId()` | `baseline: title` |
| `horizontalBias = 0.25f` | `horizontalBias: 0.25` |
| `horizontalChainStyle = CHAIN_PACKED` | `horizontalChainStyle: 'packed'` |
| `width = MATCH_CONSTRAINT`（0） | `width: 'matchConstraint'`（写在 `layout` 上） |
| `matchConstraintPercentWidth = 0.5f` | `widthPercent: 0.5` |
| `matchConstraintMaxWidth = …` | `maxWidth: …`（dp） |
| `circleConstraint`、`circleRadius`、`circleAngle` | `circle: { to, radius, angle }` |
| `goneTopMargin` 等 | `goneMargin: { top, … }` |

- 约束直接写视图，不写 id；没有值用 `null`，不用 `UNSET`。

## 参见

- [`View`：`layout`](view/layout.md#constraints)：`constraints` 的全部成员和写错时的报错
- [用布局容器排版](../guides/layouts.md)
- [`LinearLayout`](linear-layout.md)、[`FrameLayout`](frame-layout.md)：另外两种容器
