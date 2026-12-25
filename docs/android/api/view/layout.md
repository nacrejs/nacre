---
type: reference
native: "android.view.View#setLayoutParams"
---

# `View`：`layout` 属性

**`layout`** 属性表示视图在父视图里怎么摆：多宽多高、外边距多少、在 `LinearLayout` 里分几份剩余空间、靠哪边对齐、在 `ConstraintLayout` 里和谁对齐。它写在子视图上，由父视图读。

## 值

读和写的形式不一样：

- **读**：得到一个对象（类型定义里叫 `ViewLayout`），有 `width`、`height`、`margin`、`weight`、`gravity`、`constraints` 六个字段，每个字段都能单独读写。每个视图有自己的一个，读多少次都是同一个对象，读写的都是这个视图现在的值。
- **写**：给一个包含这六个字段的普通对象，整个替换。没写的字段回到默认值。写 `null` 是全部回到默认值。写另一个视图的 `layout`，是照它现在的值拷一份，两个视图之后各改各的。

其余：

- 可读：是。
- 可写：是。视图自由时也能写。
- 只改几个字段，一个个写，或者用 `Object.assign(view.layout, { … })`，没提到的字段不变。
- 视图在页面上时，写整个 `layout` 或者其中一个字段都当场生效：系统重新排版，位置或大小变了的视图派发 [`layoutchange`](layoutchange-event.md)。
- 长度都是 [dp](../units.md)。交给系统时按页面的密度换成像素；密度变了时运行时重新设，读回的 dp 数不变，排出来的 [`frame`](frame.md) 也还是这么多 dp。
- 页面的 [`contentView`](../activity/contentview.md) 没有父视图，它的 `layout` 不起作用：它总是铺满整个页面。

### 父视图读哪些字段

| 字段 | 默认值 | 谁读 |
| --- | --- | --- |
| `width`、`height` | `null` | 所有父视图 |
| `margin` | 四边都是 `0` | 所有父视图 |
| `weight` | `0` | [`LinearLayout`](../linear-layout.md) |
| `gravity` | `null` | [`LinearLayout`](../linear-layout.md)、[`FrameLayout`](../frame-layout.md) |
| `constraints` | 没有约束 | [`ConstraintLayout`](../constraint-layout.md) |

父视图不读的字段照样留着，不报错。视图换到一个读它的父视图下面，就生效：`weight` 在 `FrameLayout` 里不起作用，同一个视图移进 `LinearLayout` 之后按 `weight` 分空间。视图每次放进一个父视图，都按新父视图的规则重新摆。

### `width` 和 `height`

宽和高。取值：

| 取值 | 效果 |
| --- | --- |
| 数 | 正好这么多 dp。0 或更大，可以是小数 |
| `'wrapContent'` | 内容多大就多大：文字的长度、子视图排出来的大小，加上内边距 |
| `'matchParent'` | 和父视图的内容区一样大（父视图的大小减去内边距和自己的外边距） |
| `'matchConstraint'` | 填满约束留出的空间，只在 `ConstraintLayout` 里有意义；别的父视图下当成 `null` |
| `null` | 用父视图的默认值，见下表 |

| 父视图 | `null` 时的宽 × 高 |
| --- | --- |
| 竖排的 `LinearLayout` | `'matchParent'` × `'wrapContent'` |
| 横排的 `LinearLayout` | `'wrapContent'` × `'wrapContent'` |
| `FrameLayout` | `'matchParent'` × `'matchParent'` |
| `ConstraintLayout` | `'wrapContent'` × `'wrapContent'` |

- `LinearLayout` 的 [`orientation`](../linear-layout/orientation.md) 改了之后，宽高是 `null` 的子视图换成新方向的默认值。
- 普通的 [`View`](../view.md) 没有内容。它的宽高是 `'wrapContent'`（包括没写、父视图的默认是 `'wrapContent'` 的时候）时，排出来和父视图能给的最大尺寸一样大，不是 0。普通 `View` 的宽高写成确定的 dp。
- 数字的字符串按数处理：`'24'` 得到 24。

### `margin`

外边距：视图的四条边和父视图的内容区、相邻的兄弟视图之间留出的距离。

- 写一个数：四边一样。
- 写 `{ top, bottom, start, end }`：没写的边是 0。start、end 跟着书写方向，从左往右写的语言里 start 是左边，见[单位](../units.md#左右和起止)。
- 写 `null`：四边都是 0。
- 每一边是 dp，可以是小数，也可以是负数。
- 读回来总是一个冻结的 `{ top, bottom, start, end }`，四边都有。没改过时读两次是同一个对象。
- 读回来的对象不能改：`view.layout.margin.top = 4` 抛 `TypeError`。只改一边，整个写回去：`view.layout.margin = { ...view.layout.margin, top: 4 }`。

### `weight`

在 [`LinearLayout`](../linear-layout.md) 里分剩余空间的份数。0 或更大的数，默认 0。

`LinearLayout` 先按各子视图自己的大小排，剩下的空间按 `weight` 的比例分给 `weight` 大于 0 的子视图。要让几个子视图按比例平分一整行，把它们在排列方向上的大小写成 `0`，`weight` 写成比例：

在一个 240 dp 宽的横排 `LinearLayout` 里，两个子视图写 `width: 0`，`weight` 分别是 1 和 2，第三个写 `width: 48`，排出来是 64 dp、128 dp、48 dp。份数的总和也可以由父视图规定，见 [`weightSum`](../linear-layout/weightsum.md)。

### `gravity`

视图在 [`LinearLayout`](../linear-layout.md) 或 [`FrameLayout`](../frame-layout.md) 里靠哪边。字符串数组，每个方向最多一个名字，另外可以加两个裁切的开关；或者 `null`。

| 方向 | 名字 | 效果 |
| --- | --- | --- |
| 水平 | `'start'` | 靠起始的一边。从左往右写的语言里是左边 |
| 水平 | `'end'` | 靠结束的一边。从左往右写的语言里是右边 |
| 水平 | `'centerHorizontal'` | 水平居中 |
| 水平 | `'fillHorizontal'` | 水平方向撑满 |
| 竖直 | `'top'` | 靠上 |
| 竖直 | `'bottom'` | 靠下 |
| 竖直 | `'centerVertical'` | 竖直居中 |
| 竖直 | `'fillVertical'` | 竖直方向撑满 |
| 裁切 | `'clipHorizontal'` | 超出父视图左右两边的部分裁掉 |
| 裁切 | `'clipVertical'` | 超出父视图上下两边的部分裁掉 |

- `null`（默认）：不指定，用父视图的规则。`FrameLayout` 里是靠上、靠起始的一边；`LinearLayout` 里跟着它自己的 [`gravity`](../linear-layout/gravity.md)。
- `[]`：不对齐任何一边，和 `null` 不同。
- 读回来是写进去的数组的冻结副本，顺序和写的一样，不会重排。写进去之后再改原来的数组，`layout.gravity` 不变。
- `FrameLayout` 里两个方向都起作用：`['end', 'bottom']` 是右下角，`['centerHorizontal', 'centerVertical']` 是正中。
- 竖排的 `LinearLayout` 里只有水平方向的名字起作用：比如 `'end'` 让视图靠右，`'bottom'` 不起作用。横排的 `LinearLayout` 里只有竖直方向的名字起作用：比如 `'bottom'` 让视图贴着底边，水平方向的名字不起作用。
- 水平方向只有 `'start'`、`'end'`，不收 `'left'`、`'right'`；也不收两个方向合起来的 `'center'`。两个方向都居中写 `['centerHorizontal', 'centerVertical']`。

### `constraints`

视图在 [`ConstraintLayout`](../constraint-layout.md) 里怎么摆：它的哪条边和谁对齐。写一个对象，每个成员都可以不写，没写的是默认值；写 `null` 是没有约束。

**对齐的边**：`start`、`end`、`top`、`bottom`、`baseline` 五个成员，每个是这条边的目标：

| 写法 | 意思 |
| --- | --- |
| `'parent'` | 和父视图（这个 `ConstraintLayout`）的同一条边对齐 |
| 一个视图 | 和这个视图的同一条边对齐 |
| `{ to, edge }` | 和 `to`（一个视图或 `'parent'`）的 `edge` 这条边对齐。`edge` 不写是同一条边 |
| `null` | 这条边不对齐（默认） |

`edge` 能写哪些看是哪条边：

| 成员 | `edge` 能写 |
| --- | --- |
| `start`、`end` | `'start'`、`'end'` |
| `top`、`bottom` | `'top'`、`'bottom'` |
| `baseline` | `'baseline'`、`'top'`、`'bottom'` |

比如 `start: { to: avatar, edge: 'end' }` 是「我的起始边贴着 `avatar` 的结束边」，`top: avatar` 是「我的顶边和 `avatar` 的顶边对齐」。`baseline` 对齐的是文字的基线，用在两个 `TextView` 之间。对齐时算上 `layout.margin`：`start: 'parent'` 加上 `margin: { start: 16 }`，视图离父视图的起始边 16 dp。

- 一条边的两头都对齐了（`start` 和 `end` 都写了，或者 `top` 和 `bottom` 都写了），视图在两个目标之间居中；用 `horizontalBias`、`verticalBias` 改偏向哪边。宽或高是 `'matchConstraint'` 时，填满两个目标之间的空间。
- 目标视图要和这个视图在同一个 `ConstraintLayout` 里。不在（在别的父视图下、还是自由的、还没加进来）时，这一条约束不起作用，不报错；目标后来加进了这个 `ConstraintLayout`，下一次排版就起作用。读回来的还是写进去的视图。
- 目标写成父视图本身，等于写 `'parent'`。目标写成视图自己，这一条约束不起作用。
- 一个方向上一条边都没对齐的视图，在这个方向上靠父视图的起始边（水平）或顶边（竖直）。

**其余成员**：

| 成员 | 取值 | 默认值 | 效果 |
| --- | --- | --- | --- |
| `horizontalBias` | 0–1 | `0.5` | 左右两边都对齐时偏向哪边：0 贴着起始的目标，1 贴着结束的目标 |
| `verticalBias` | 0–1 | `0.5` | 上下两边都对齐时偏向哪边：0 贴着上面的目标，1 贴着下面的目标 |
| `horizontalChainStyle` | `'spread'`、`'spreadInside'`、`'packed'` | `'spread'` | 横向链里的视图怎么分空间，见下面「链」。只读链里第一个视图的 |
| `verticalChainStyle` | 同上 | `'spread'` | 竖向链，同上 |
| `horizontalWeight` | 0 或更大的数，或 `null` | `null` | 宽是 `'matchConstraint'` 时，在横向链里分空间的份数 |
| `verticalWeight` | 同上 | `null` | 高是 `'matchConstraint'` 时，在竖向链里分空间的份数 |
| `dimensionRatio` | 字符串，或 `null` | `null` | 宽和高的比例，见下面「按比例定大小」 |
| `constrainedWidth` | 布尔 | `false` | 宽是 `'wrapContent'` 时，也不超出起始和结束两个目标之间的空间 |
| `constrainedHeight` | 布尔 | `false` | 高是 `'wrapContent'` 时，也不超出上下两个目标之间的空间 |
| `minWidth`、`minHeight` | 0 或更大的数，dp | `0` | 宽、高是 `'matchConstraint'` 时最小多大 |
| `maxWidth`、`maxHeight` | 大于 0 的数，dp；或 `null` | `null` | 宽、高是 `'matchConstraint'` 时最大多大。`null` 不限 |
| `widthPercent`、`heightPercent` | 0 或更大的数，或 `null` | `null` | 宽、高是 `'matchConstraint'` 时，占父视图宽、高的比例：`0.5` 是一半。`null` 是填满两个目标之间 |
| `circle` | `{ to, radius, angle }`，或 `null` | `null` | 把视图的中心放在 `to` 的中心的某个方向、某个距离上，见下面「围着一个视图摆」 |
| `goneMargin` | `{ top, bottom, start, end, baseline }`，或 `null` | 五项都是 `null` | 某条边的目标视图 [`visibility`](visibility.md) 是 `'gone'` 时，这条边改用这里的外边距（dp）。每项可以是 `null`：不改 |
| `baselineMargin` | 数，dp | `0` | 基线对齐时的外边距 |
| `wrapBehaviorInParent` | `'included'`、`'horizontalOnly'`、`'verticalOnly'`、`'skipped'` | `'included'` | 父视图的大小是 `'wrapContent'`、在算自己多大时，算不算这个视图：两个方向都算、只算水平方向、只算竖直方向、都不算 |

**链**：几个视图首尾互相对齐（甲的 `end` 对乙的 `start`，乙的 `start` 对甲的 `end`），两头再对齐父视图，就组成一条链，整条链在父视图里分空间。链的样式写在第一个视图上：`'spread'` 把视图均匀散开，`'spreadInside'` 也均匀散开、但两头的视图贴着两端，`'packed'` 让视图挨在一起、整体居中。链里宽是 `'matchConstraint'` 的视图按 `horizontalWeight` 分空间。

**按比例定大小**：`dimensionRatio` 写成 `'宽:高'`（`'16:9'`、`'2:1'`），或者一个比值（`'0.5'` 是宽是高的一半）。宽和高有一个是 `'matchConstraint'` 时，它由另一个按比例算出来：宽写 `64`、高写 `'matchConstraint'`、比例 `'2:1'`，高是 32 dp。两个都是 `'matchConstraint'` 时，在前面加 `'W,'` 或 `'H,'` 说明算哪一个：`'H,16:9'` 是按宽算高。

**围着一个视图摆**：`circle` 的 `to` 是中心所在的视图（或 `'parent'`），必须写；`radius` 是距离，dp，不写是 0；`angle` 是角度，度，0 朝正上方，顺时针增大，不写是 0。`angle: 90` 是在正右方。

读回来：

- `constraints` 读回来是一个冻结的对象，每个成员都填好了，没写的是默认值。没改过时读两次是同一个对象。
- 边的目标写成 `{ to, edge }` 的，读回来总带着 `edge`。`circle`、`goneMargin` 读回来也是冻结的，五项都在。
- 不认识的成员（比如拼错的 `lefft`）不报错，读回来没有它。
- 只改一项，整个写回去：`view.layout.constraints = { ...view.layout.constraints, verticalBias: 0 }`。

### 写错时

不认识的名字只输出一条警告，类型不对和超出范围抛异常。两种情况下，这一次赋值都整个不生效：一次写了几项、其中一项不对，所有项都不写。

**警告，值不变**（控制台输出一条以 `[Nacre]` 开头、以 `ignored` 结尾的警告）：

- 宽高写了不认识的名字：`[Nacre] width has no value "wrap"; expected one of: wrapContent / matchParent / matchConstraint, ignored`。
- `gravity` 写了不认识的名字：`[Nacre] gravity has no value "left"; expected one of: centerHorizontal / fillHorizontal / start / end / top / bottom / centerVertical / fillVertical / clipHorizontal / clipVertical, ignored`。
- `gravity` 同一个方向写了两个名字：`[Nacre] gravity: "top" and "bottom" are both vertical; give at most one per direction, ignored`。
- 边的目标写成了 `'parent'` 以外的字符串：`[Nacre] constraints.start has no value "parnt"; expected one of: parent, a View, { to, edge }, ignored`。
- `edge` 不是这条边能对的：`[Nacre] constraints.start.edge has no value "top"; expected one of: start / end, ignored`。
- 链的样式、`wrapBehaviorInParent` 写了不认识的名字，同样列出全部可用的名字。
- `dimensionRatio` 不是比例：`[Nacre] constraints.dimensionRatio: "wide" is not a ratio such as "2:1", "H,16:9" or "0.5", ignored`。

**`TypeError`，值不变**：

- 写的 `layout` 不是对象（也不是 `null`）：比如 `layout: expected an object, got 5`。`constraints` 同理：`constraints: expected an object, got 5`。
- 数不是有限的数：`width: expected a finite number, got NaN`；`margin` 的一边：`margin.top: expected a finite number, got NaN`。宽高写对象也是这一条。
- `gravity` 不是数组（比如只写 `'top'`）：`gravity: expected an array of names, got "top"`。
- 边的目标写了数或别的对象：`constraints.start: expected "parent", a View or { to, edge }, got 5`；`{ to, edge }` 少了 `to`：`constraints.start.to: expected "parent" or a View, got undefined`。
- `circle` 不是对象，或者少了 `to`。`goneMargin` 不是对象。

**`RangeError`，值不变**：

- 宽高、`weight`、`minWidth` 这类要求 0 或更大的写了负数：`width: -1 is negative`。
- `horizontalBias`、`verticalBias` 不在 0–1：`constraints.horizontalBias: 1.5 is out of range [0, 1]`。
- `maxWidth`、`maxHeight` 不大于 0：`constraints.maxWidth: 0 is not greater than 0`。
- `circle.radius` 是负数。

不认识的键（`{ widht: 5 }`）不报错，照没写处理。数按 `Number()` 转换，布尔按 `Boolean()` 转换：`weight: '1.5'` 得到 1.5，`weight: null` 得到 0，`constrainedWidth: 1` 得到 `true`。

## 示例

### 一项一项地写

```js
const title = new TextView();
title.layout.width = 'matchParent';
title.layout.margin = { top: 8, start: 16 };
console.log(title.layout.width, title.layout.margin.top, title.layout.margin.end);
```

**结果**：控制台输出 `matchParent 8 0`。没写的 `end` 是 0。

### 整个写

```js
const badge = new TextView();
badge.layout = { width: 48, margin: 4 };
badge.layout = { height: 'wrapContent' };
console.log(badge.layout.width, badge.layout.margin.top);
```

**结果**：控制台输出 `null 0`。第二次整个写时没写 `width` 和 `margin`，它们回到默认值。

### 按比例分一行

```js
const row = new LinearLayout();
const left = new View();
left.layout = { width: 0, height: 48, weight: 1 };
const right = new View();
right.layout = { width: 0, height: 48, weight: 2 };
row.addView(left);
row.addView(right);
```

**效果**：`row` 放进页面、撑满屏幕宽度时，`left` 占三分之一宽，`right` 占三分之二宽，都是 48 dp 高。

### 在 `ConstraintLayout` 里对齐

```js
const card = new ConstraintLayout();
const avatar = new View();
avatar.layout = {
  width: 48,
  height: 48,
  margin: { start: 16, top: 16 },
  constraints: { start: 'parent', top: 'parent' },
};
const name = new TextView();
name.text = '张三';
name.layout = {
  width: 'matchConstraint',
  margin: { start: 12, end: 16 },
  constraints: { start: { to: avatar, edge: 'end' }, end: 'parent', top: avatar },
};
card.addView(avatar);
card.addView(name);
```

**效果**：`card` 放进页面后，`avatar` 在左上角，离两边各 16 dp；`name` 排在 `avatar` 右边 12 dp，一直伸到离 `card` 右边 16 dp 的地方，顶边和 `avatar` 对齐。

## 对应的 Android API

`View.setLayoutParams(ViewGroup.LayoutParams)` 和 `getLayoutParams()`，以及 `LinearLayout.LayoutParams`、`FrameLayout.LayoutParams`、`ConstraintLayout.LayoutParams`。

- Java 按父视图的类型建不同的 `LayoutParams`，换父视图时要重新建；这里一个对象写全部字段，父视图读自己用得到的，换父视图时运行时按新父视图重新设。
- `WRAP_CONTENT`、`MATCH_PARENT`、`MATCH_CONSTRAINT` 写成 `'wrapContent'`、`'matchParent'`、`'matchConstraint'`；宽高和外边距是 dp，不是像素。
- 外边距只有 start、end，没有 left、right。
- `ConstraintLayout.LayoutParams` 的 `startToStart`、`startToEnd`、`topToBottom` 这些合成 `start`、`top` 等五个成员，直接写视图，不写 id；`matchConstraintDefaultWidth` 由写没写 `widthPercent` 决定；`circleConstraint`、`circleRadius`、`circleAngle` 合成 `circle`；`goneTopMargin` 这些合成 `goneMargin`；`matchConstraintMinWidth` 这些去掉了 `matchConstraint` 前缀。没有值用 `null`，不用 `UNSET`。

## 参见

- [用布局容器排版](../../guides/layouts.md)：`LinearLayout`、`FrameLayout`、`ConstraintLayout` 的常见写法
- [`frame`](frame.md)：排出来的位置和大小
- [`LinearLayout`](../linear-layout.md)、[`FrameLayout`](../frame-layout.md)、[`ConstraintLayout`](../constraint-layout.md)：读 `layout` 的父视图
- [枚举](../enums.md)：名字的规则和写错时的处理
