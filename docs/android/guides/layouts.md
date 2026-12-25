# 用布局容器排版

这一篇讲怎么用三种容器把子视图摆好：[`LinearLayout`](../api/linear-layout.md) 排成一行或一列，[`FrameLayout`](../api/frame-layout.md) 叠在一起，[`ConstraintLayout`](../api/constraint-layout.md) 按对齐关系摆。子视图多大、隔多远、靠哪边，都写在子视图的 [`layout`](../api/view/layout.md) 上，由容器来读。

长度的单位是 [dp](../api/units.md)。建视图、放进页面的基本步骤见[在屏幕上摆放视图](views.md)。

## 推荐的做法

- **按排法选容器。** 一个接一个排用 `LinearLayout`；叠层、摆到角上或正中用 `FrameLayout`；几个视图互相参照着对齐（头像右边是名字，名字下面是时间）用 `ConstraintLayout`，一层就能写完。
- **宽高用 `'wrapContent'` 和 `'matchParent'`，少写死数。** 文字多长、屏幕多宽都能适应。图标、头像这类大小固定的才写数。
- **普通的 `View` 写确定的宽高。** 它没有内容，`'wrapContent'` 会占满父视图给的全部空间。
- **按比例分用 `weight`，排列方向上的大小写 `0`。**
- **只改一项时一项一项地写**（`view.layout.width = 64`）。整个写 `view.layout = { … }` 会把没写的字段恢复成默认值。

## 第一个例子

从空白 App 开始：页面顶上一行标题栏，标题占满中间、右边一个按钮；下面三个按钮平分一行；右下角浮着一个方块，留给浮动按钮。

```js
application.addEventListener('activitycreate', (e) => {
  const activity = e.activity;
  const root = new FrameLayout();

  const column = new LinearLayout();
  column.orientation = 'vertical';

  const bar = new LinearLayout();
  bar.gravity = ['start', 'centerVertical'];
  bar.layout = { width: 'matchParent', height: 56 };
  bar.paddingStart = 16;
  bar.paddingEnd = 16;
  const heading = new TextView();
  heading.text = '收件箱';
  heading.textSize = 20;
  heading.layout = { width: 0, height: 'wrapContent', weight: 1 };
  const edit = new TextView();
  edit.text = '编辑';
  bar.addView(heading);
  bar.addView(edit);

  const tabs = new LinearLayout();
  tabs.layout = { width: 'matchParent', height: 48 };
  for (const label of ['全部', '未读', '星标']) {
    const tab = new TextView();
    tab.text = label;
    tab.gravity = ['centerHorizontal', 'centerVertical'];
    tab.layout = { width: 0, height: 'matchParent', weight: 1 };
    tabs.addView(tab);
  }

  column.addView(bar);
  column.addView(tabs);

  const fab = new View();
  fab.layout = { width: 56, height: 56, gravity: ['end', 'bottom'], margin: 16 };
  fab.background = new ColorDrawable('#1e88e5');

  root.addView(column);
  root.addView(fab);
  activity.contentView = root;

  activity.addEventListener('windowinsetschange', () => {
    const insets = activity.windowInsets;
    if (insets === null) return;
    root.paddingTop = insets.systemBars.top;
    root.paddingBottom = insets.systemBars.bottom;
  });
});
```

**效果**

- 状态栏下面是 56 dp 高的标题栏：「收件箱」靠左、占满中间，「编辑」贴着右边，两个都竖直居中。
- 下面一行 48 dp 高，「全部」「未读」「星标」三等分，各自在自己那一格里居中。
- 右下角离导航栏和右边 16 dp 处是一个 56 × 56 dp 的蓝色方块，叠在内容上面。

三层容器各管一件事：`root` 是 `FrameLayout`，让方块叠在内容上；`column` 是竖排的 `LinearLayout`，让标题栏和那一行上下排；`bar` 和 `tabs` 是横排的 `LinearLayout`。

单独试下面某一节时，先写这几行，再把那一节的代码接在后面：

```js
const column = new LinearLayout();
column.orientation = 'vertical';
const row = new LinearLayout();
const icon = new View();
const label = new TextView();
label.text = '标签';
```

## 定宽高

宽和高各有几种写法：

```js
icon.layout = { width: 24, height: 24 };
label.layout = { width: 'wrapContent', height: 'wrapContent' };
row.layout = { width: 'matchParent', height: 56 };
```

**效果**：放进页面后，`icon` 是 24 × 24 dp；`label` 和它的文字一样大（加上内边距）；`row` 和父视图的内容区一样宽、56 dp 高。

| 写法 | 意思 |
| --- | --- |
| 数 | 正好这么多 dp |
| `'wrapContent'` | 内容多大就多大 |
| `'matchParent'` | 和父视图的内容区一样大 |
| `'matchConstraint'` | 填满约束留出的空间，只在 `ConstraintLayout` 里用 |
| `null` 或不写 | 用父视图的默认值 |

不写时的默认值看父视图：竖排的 `LinearLayout` 是和它一样宽、内容多高；横排的 `LinearLayout` 和 `ConstraintLayout` 是内容多大就多大；`FrameLayout` 是铺满它。

普通的 `View` 没有内容，`'wrapContent'` 会占满父视图能给的全部空间（在 Pixel 6 上实测），所以给它写确定的数。

要它至少多大，写 [`minimumWidth`](../api/view/minimumwidth.md)、[`minimumHeight`](../api/view/minimumheight.md)。

## 和旁边的视图隔开

```js
icon.layout.margin = { end: 12 };
label.layout.margin = 8;
```

**效果**：`icon` 的右边（从左往右写的语言里）留 12 dp；`label` 四周各留 8 dp。

外边距（`margin`）是视图外面的空白，内边距（`paddingTop` 这些）是视图里面、边到内容之间的空白。背景画满整个视图，所以内边距那一圈有背景，外边距那一圈没有。

## 排成一行或一列

```js
row.addView(icon);
row.addView(label);
column.addView(row);
```

**效果**：`row` 里 `icon` 和 `label` 从左到右排成一行；`column` 里的子视图从上到下排成一列。

[`orientation`](../api/linear-layout/orientation.md) 默认是 `'horizontal'`（一行），写 `'vertical'` 是一列。子视图按 [`children`](../api/view-group/children.md) 的顺序排。

## 按比例分一行

```js
const a = new View();
const b = new View();
const c = new View();
a.layout = { width: 0, height: 48, weight: 1 };
b.layout = { width: 0, height: 48, weight: 2 };
c.layout = { width: 48, height: 48 };
const strip = new LinearLayout();
strip.layout = { width: 240, height: 48 };
strip.addView(a);
strip.addView(b);
strip.addView(c);
```

**效果**：放进页面后，`a` 64 dp 宽，`b` 128 dp 宽，`c` 48 dp 宽（实测）。

`LinearLayout` 先排各自有大小的子视图，剩下的空间按 [`weight`](../api/view/layout.md#weight) 的比例分。排列方向上的大小写 `0`，就完全按比例分。

总份数默认是各 `weight` 加起来；要留空，写 [`weightSum`](../api/linear-layout/weightsum.md)：`weightSum = 4` 时，`weight` 是 1 的子视图占四分之一，剩下的空着。

## 让子视图靠右或居中

`LinearLayout` 里有两个 `gravity`，管的方向不一样：

```js
row.layout = { width: 'matchParent', height: 56 };
row.gravity = ['end', 'centerVertical'];
row.addView(label);
column.addView(icon);
icon.layout = { width: 24, height: 24, gravity: ['centerHorizontal'] };
```

**效果**：`row` 里的子视图整体挤到右边、竖直居中；`column` 里的 `icon` 水平居中。

- 容器的 [`gravity`](../api/linear-layout/gravity.md) 管子视图整体靠哪边。排列方向上（横排的左右、竖排的上下）只有它管得了：子视图是挨着排的，只能整体挪。实测：横排里写 `['end']`，子视图排到最右边。
- 子视图的 [`layout.gravity`](../api/view/layout.md#gravity) 管它自己在另一个方向上靠哪边：竖排里写 `['end']` 靠右（实测），横排里写 `['bottom']` 贴底（实测）。

水平方向写 `'start'`、`'end'`，跟着书写方向：从左往右写的语言里 `'end'` 是右边。两个方向都居中写 `['centerHorizontal', 'centerVertical']`。

## 把视图叠在一起、摆到角上

```js
const stage = new FrameLayout();
stage.layout = { width: 'matchParent', height: 200 };
const photo = new View();
photo.background = new ColorDrawable('#cfd8dc');
const tag = new TextView();
tag.text = '新品';
tag.layout = { width: 'wrapContent', height: 'wrapContent', gravity: ['end', 'top'], margin: 8 };
const center = new TextView();
center.text = '加载中';
center.layout = { width: 'wrapContent', height: 'wrapContent', gravity: ['centerHorizontal', 'centerVertical'] };
stage.addView(photo);
stage.addView(tag);
stage.addView(center);
```

**效果**：放进页面后，`photo` 没写宽高，铺满 `stage` 这块 200 dp 高的区域；「新品」叠在它右上角，离边 8 dp；「加载中」在正中。

- `FrameLayout` 里每个子视图独立摆，按自己的 `layout.gravity` 靠边，两个方向都起作用。不写 `gravity` 在左上角。
- 后加的画在上面。
- 子视图没写宽高时铺满 `FrameLayout`。

## 按对齐关系摆

```js
const card = new ConstraintLayout();
card.layout = { width: 'matchParent', height: 'wrapContent' };
const avatar = new View();
avatar.background = new ColorDrawable('#90caf9');
avatar.layout = { width: 48, height: 48, margin: 16, constraints: { start: 'parent', top: 'parent' } };
const name = new TextView();
name.text = '张三';
name.layout = {
  width: 'matchConstraint',
  margin: { start: 12, end: 16 },
  constraints: { start: { to: avatar, edge: 'end' }, end: 'parent', top: avatar },
};
const time = new TextView();
time.text = '昨天';
time.layout = {
  margin: { top: 4 },
  constraints: { start: { to: name, edge: 'start' }, top: { to: name, edge: 'bottom' } },
};
card.addView(avatar);
card.addView(name);
card.addView(time);
```

**效果**：放进页面后，左上角是 48 dp 的头像，离边 16 dp；「张三」从头像右边 12 dp 开始，一直伸到离卡片右边 16 dp，顶边和头像对齐；「昨天」在「张三」下面 4 dp，左边和「张三」对齐。

每个子视图在 [`layout.constraints`](../api/view/layout.md#constraints) 里写「我的哪条边对齐谁的哪条边」：

- `start: 'parent'`：起始边对齐容器的起始边。
- `top: avatar`：顶边对齐 `avatar` 的顶边。
- `start: { to: avatar, edge: 'end' }`：起始边贴着 `avatar` 的结束边，就是排在它后面。
- `'matchConstraint'`：填满两个对齐对象之间的空间。

一个方向两条边都对齐时视图居中，用 `horizontalBias`、`verticalBias`（0–1）改偏向。全部写法见 [`ConstraintLayout`](../api/constraint-layout.md#约束)。

## 两个视图挨在一起、整体居中

两个视图首尾互相对齐、两头再对齐容器，组成一条**链**。第一个视图上写 `horizontalChainStyle: 'packed'`，它们挨在一起、整体居中：

```js
const actions = new ConstraintLayout();
actions.layout = { width: 'matchParent', height: 64 };
const no = new View();
const yes = new View();
no.layout = {
  width: 48,
  height: 16,
  constraints: { start: 'parent', end: { to: yes, edge: 'start' }, bottom: 'parent', horizontalChainStyle: 'packed' },
};
yes.layout = {
  width: 48,
  height: 16,
  constraints: { start: { to: no, edge: 'end' }, end: 'parent', bottom: 'parent' },
};
actions.addView(no);
actions.addView(yes);
```

**效果**：放进页面后，两个 48 dp 宽的视图挨在一起，作为整体水平居中，贴着底边（实测）。

两个视图互相引用，所以先把两个都建出来，再写约束。

## 按比例定高

```js
const thumb = new View();
thumb.layout = {
  width: 64,
  height: 'matchConstraint',
  constraints: { start: 'parent', top: 'parent', bottom: 'parent', dimensionRatio: '2:1' },
};
```

**效果**：`thumb` 放进一个 `ConstraintLayout` 后，宽 64 dp，高按 2:1 算出来是 32 dp（实测）。

宽和高有一个写 `'matchConstraint'`，`dimensionRatio` 写 `'宽:高'`，它就由另一个按比例算出来。

## 改了 layout 之后

视图在页面上时，写 `layout` 的任何一项都当场生效：系统重新排版，位置或大小变了的视图派发 [`layoutchange`](../api/view/layoutchange-event.md)。

```js
icon.layout = { width: 24, height: 24 };
icon.addEventListener('layoutchange', () => {
  const f = icon.frame;
  if (f === null) return;
  console.log(f.width);
});
icon.layout.width = 32;
```

**效果**：`icon` 放进页面、排完版之后，控制台输出 `32`。之后每改一次宽，排完版再输出新的宽。

- 只改一项：`view.layout.width = 32`，或者 `Object.assign(view.layout, { width: 32, weight: 1 })`，别的字段不变。
- 外边距和约束是整个读回来的冻结对象，改一项时展开再写回去：`view.layout.margin = { ...view.layout.margin, top: 4 }`。
- 写错时（名字拼错、类型不对）这一次赋值整个不生效，见 [`layout`](../api/view/layout.md#写错时)。

## 换父视图之后

视图挪到另一种容器下面，`layout` 跟着走：

- 写过的字段带过去，新容器读它认识的：`weight` 在 `FrameLayout` 里不起作用，挪进 `LinearLayout` 就起作用（实测）。
- 没写过的宽高换成新容器的默认值。

所以同一个视图可以先后放进不同的容器，不用重写 `layout`。

## 用户改了显示大小

用户在系统设置里改「显示大小」时，1 dp 对应的像素数变了。`layout` 里写的 dp 不变，运行时按新的密度重新交给系统；排出来的 `frame` 还是这么多 dp（实测）。代码不用处理。

## 参见

- [`View`：`layout`](../api/view/layout.md)：全部字段、默认值和写错时的报错
- [`LinearLayout`](../api/linear-layout.md)、[`FrameLayout`](../api/frame-layout.md)、[`ConstraintLayout`](../api/constraint-layout.md)
- [`View`：`frame`](../api/view/frame.md)、[`layoutchange`](../api/view/layoutchange-event.md)：读排出来的位置和大小
- [在屏幕上摆放视图](views.md)
- [避开系统栏和刘海](window-insets.md)
