# 用布局容器排版

这一篇讲怎么用三种容器排布子视图：[`LinearLayout`](../api/linear-layout.md) 排成一行或一列，[`FrameLayout`](../api/frame-layout.md) 叠放与贴角对齐，[`ConstraintLayout`](../api/constraint-layout.md) 按相对约束排布。子视图的宽高、外边距、权重和对齐规则写在对应的 `LayoutParams` 子类实例上。

所有宽高与外边距的单位均为原生物理像素（`px`）。建视图与挂载的基本流程见[在屏幕上摆放视图](views.md)。

## 推荐的做法

- **按排法选容器。** 顺序排列用 `LinearLayout`；叠层或贴角/居中用 `FrameLayout`；多元素相互对齐用 `ConstraintLayout`。
- **优先使用 `LayoutParams.WRAP_CONTENT` 与 `LayoutParams.MATCH_PARENT`。** 图标或固定占位才直接传 `px` 数值。
- **使用对应的参数子类。** 给 `LinearLayout` 传 [`LinearLayoutParams`](../api/linear-layout-params.md)，给 `FrameLayout` 传 [`FrameLayoutParams`](../api/frame-layout-params.md)，给 `ConstraintLayout` 传 [`ConstraintLayoutParams`](../api/constraint-layout-params.md)。
- **在 `LinearLayout` 中按比例分配剩余空间时**，主轴尺寸传 `0` 并设置 `weight`。
- **`ConstraintLayout` 引用同级视图前先调用 `View.generateViewId()`**，设置完约束后可调用 `lp.validate()` 校验。

## 第一个例子

从空白 App 开始：顶部标题栏水平排列（标题占满中间、右侧一个操作按钮），下面三个平分宽度的标签项，右下角悬浮一个蓝色方块。

```js
application.addEventListener('activitycreate', (e) => {
  const activity = e.activity;
  const toPx = (v) => Math.round(v * activity.density);

  const root = new FrameLayout(activity);

  const column = new LinearLayout(activity);
  column.orientation = 'vertical';

  const bar = new LinearLayout(activity);
  bar.orientation = 'horizontal';
  bar.setPadding(toPx(16), 0, toPx(16), 0);

  const heading = new TextView(activity);
  heading.text = '收件箱';
  heading.setTextSize(0, toPx(20));
  const headingLp = new LinearLayoutParams(0, LayoutParams.WRAP_CONTENT, 1);
  headingLp.gravity = Gravity.CENTER_VERTICAL;

  const edit = new TextView(activity);
  edit.text = '编辑';
  const editLp = new LinearLayoutParams(LayoutParams.WRAP_CONTENT, LayoutParams.WRAP_CONTENT);
  editLp.gravity = Gravity.CENTER_VERTICAL;

  bar.addView(heading, headingLp);
  bar.addView(edit, editLp);

  const tabs = new LinearLayout(activity);
  tabs.orientation = 'horizontal';
  for (const label of ['全部', '未读', '星标']) {
    const tab = new TextView(activity);
    tab.text = label;
    tab.gravity = Gravity.CENTER;
    tabs.addView(tab, new LinearLayoutParams(0, LayoutParams.MATCH_PARENT, 1));
  }

  column.addView(bar, new LinearLayoutParams(LayoutParams.MATCH_PARENT, toPx(56)));
  column.addView(tabs, new LinearLayoutParams(LayoutParams.MATCH_PARENT, toPx(48)));

  const fab = new View(activity);
  fab.background = new ColorDrawable(0xff1e88e5 | 0);
  const fabLp = new FrameLayoutParams(toPx(56), toPx(56), Gravity.END | Gravity.BOTTOM);
  fabLp.setMargins(toPx(16), toPx(16), toPx(16), toPx(16));

  root.addView(column, new FrameLayoutParams(LayoutParams.MATCH_PARENT, LayoutParams.MATCH_PARENT));
  root.addView(fab, fabLp);

  root.addEventListener('insetschange', (ev) => {
    const bars = ev.insets.getInsets(WindowInsetsType.systemBars());
    root.setPadding(0, bars.top, 0, bars.bottom);
  });

  activity.setContentView(root);
});
```

**效果**

- 顶部是占满宽度的标题栏，「收件箱」居左并占满剩余空间，「编辑」居右。
- 下方三个标签等分整行宽度并在各自格子中居中。
- 右下角悬浮一个蓝色方块，距离右下边缘留出外边距。

## 定宽高

[`LayoutParams`](../api/layout-params.md) 决定宽高：

```js
const iconLp = new LinearLayoutParams(64, 64);
const labelLp = new LinearLayoutParams(LayoutParams.WRAP_CONTENT, LayoutParams.WRAP_CONTENT);
const rowLp = new LinearLayoutParams(LayoutParams.MATCH_PARENT, 140);
```

| 写法 | 意思 |
| --- | --- |
| 正整数 | 固定这么多原生像素（`px`） |
| `LayoutParams.WRAP_CONTENT`（`-2`） | 按子视图自身内容测量大小 |
| `LayoutParams.MATCH_PARENT`（`-1`） | 撑满父容器可用空间 |
| `0`（配合 `weight` 或 `ConstraintLayout`） | 由比例权重或对向约束决定大小 |

要限制最小尺寸，在视图上设置 `minimumWidth` 与 `minimumHeight`（`px`）。

## 和旁边的视图隔开

使用 [`MarginLayoutParams`](../api/margin-layout-params.md)（及其子类）设置外边距（`px`）：

```js
const lp = new LinearLayoutParams(LayoutParams.WRAP_CONTENT, LayoutParams.WRAP_CONTENT);
lp.setMargins(16, 12, 16, 12);
lp.rightMargin = 24;
```

- 外边距是视图边界之外的间距；内边距（`setPadding()`）是视图内部边框到内容的间距。

## 排成一行或一列

[`LinearLayout`](../api/linear-layout.md) 默认为 `'horizontal'`（一行），设为 `'vertical'` 排成一列：

```js
const column = new LinearLayout(activity);
column.orientation = 'vertical';

const row = new LinearLayout(activity);
row.orientation = 'horizontal';
```

- 写入非法字符串会输出警告并保持原值不变。

## 按比例分一行

在 [`LinearLayoutParams`](../api/linear-layout-params.md) 中传入第三个参数 `weight`，或设置 `lp.weight`：

```js
const strip = new LinearLayout(activity);
strip.orientation = 'horizontal';

const a = new View(activity);
const b = new View(activity);
const c = new View(activity);

strip.addView(a, new LinearLayoutParams(0, 120, 1));
strip.addView(b, new LinearLayoutParams(0, 120, 2));
strip.addView(c, new LinearLayoutParams(120, 120, 0));
```

- `c` 先占去固定宽度 `120 px`，剩余宽度按 `1 : 2` 分给 `a` 和 `b`。

## 让子视图靠右或居中

子视图在交叉轴上的对齐通过 [`LinearLayoutParams.gravity`](../api/linear-layout-params.md) 设置 [`Gravity`](../api/gravity.md) 位掩码：

```js
const iconLp = new LinearLayoutParams(64, 64);
iconLp.gravity = Gravity.CENTER_HORIZONTAL;
column.addView(icon, iconLp);

const btnLp = new LinearLayoutParams(LayoutParams.WRAP_CONTENT, LayoutParams.WRAP_CONTENT);
btnLp.gravity = Gravity.BOTTOM;
row.addView(btn, btnLp);
```

## 把视图叠在一起、摆到角上

[`FrameLayout`](../api/frame-layout.md) 把子视图层叠绘制，每个子视图用 [`FrameLayoutParams`](../api/frame-layout-params.md) 指定位置：

```js
const stage = new FrameLayout(activity);
const backdrop = new View(activity);
backdrop.background = new ColorDrawable(0xffcfd8dc | 0);
stage.addView(backdrop, new FrameLayoutParams(LayoutParams.MATCH_PARENT, LayoutParams.MATCH_PARENT));

const tag = new TextView(activity);
tag.text = '新品';
const tagLp = new FrameLayoutParams(
  LayoutParams.WRAP_CONTENT,
  LayoutParams.WRAP_CONTENT,
  Gravity.END | Gravity.TOP,
);
tagLp.setMargins(16, 16, 16, 16);
stage.addView(tag, tagLp);

const center = new TextView(activity);
center.text = '加载中';
stage.addView(center, new FrameLayoutParams(
  LayoutParams.WRAP_CONTENT,
  LayoutParams.WRAP_CONTENT,
  Gravity.CENTER,
));
```

- 测量尺寸时若需要把 `visibility === 'gone'` 的子视图也算进去，设 `stage.measureAllChildren = true`。

## 按对齐关系摆

[`ConstraintLayout`](../api/constraint-layout.md) 通过视图 ID 与 [`ConstraintLayoutParams`](../api/constraint-layout-params.md) 建立约束：

```js
const cl = new ConstraintLayout(activity);
const idA = View.generateViewId();
const idB = View.generateViewId();

const avatar = new View(activity);
avatar.id = idA;
avatar.background = new ColorDrawable(0xff90caf9 | 0);
const lpA = new ConstraintLayoutParams(120, 120);
lpA.setMargins(32, 32, 32, 32);
lpA.topToTop = ConstraintLayoutParams.PARENT_ID;
lpA.startToStart = ConstraintLayoutParams.PARENT_ID;
cl.addView(avatar, lpA);

const name = new TextView(activity);
name.id = idB;
name.text = '张三';
const lpB = new ConstraintLayoutParams(0, LayoutParams.WRAP_CONTENT);
lpB.setMargins(24, 0, 32, 0);
lpB.startToEnd = idA;
lpB.endToEnd = ConstraintLayoutParams.PARENT_ID;
lpB.topToTop = idA;
lpB.horizontalBias = 0;
lpB.validate();
cl.addView(name, lpB);

const time = new TextView(activity);
time.text = '昨天';
const lpC = new ConstraintLayoutParams(LayoutParams.WRAP_CONTENT, LayoutParams.WRAP_CONTENT);
lpC.topToBottom = idB;
lpC.startToStart = idB;
cl.addView(time, lpC);
```

- 需要把父容器当作约束目标时使用 `ConstraintLayoutParams.PARENT_ID`。
- 两个方向都约束且尺寸为 `0`（`ConstraintLayoutParams.MATCH_CONSTRAINT`）时，子视图填满两约束之间的空间，并可通过 `dimensionRatio = '16:9'` 按比例定尺寸。

## 两个视图挨在一起、整体居中

将两个子视图首尾相连并把头尾分别约束到父容器，并在链首设置 `horizontalChainStyle = ConstraintLayoutParams.CHAIN_PACKED`：

```js
const noBtn = new TextView(activity);
noBtn.id = View.generateViewId();
noBtn.text = '取消';

const yesBtn = new TextView(activity);
yesBtn.id = View.generateViewId();
yesBtn.text = '确定';

const noLp = new ConstraintLayoutParams(LayoutParams.WRAP_CONTENT, LayoutParams.WRAP_CONTENT);
noLp.startToStart = ConstraintLayoutParams.PARENT_ID;
noLp.endToStart = yesBtn.id;
noLp.bottomToBottom = ConstraintLayoutParams.PARENT_ID;
noLp.horizontalChainStyle = ConstraintLayoutParams.CHAIN_PACKED;

const yesLp = new ConstraintLayoutParams(LayoutParams.WRAP_CONTENT, LayoutParams.WRAP_CONTENT);
yesLp.startToEnd = noBtn.id;
yesLp.endToEnd = ConstraintLayoutParams.PARENT_ID;
yesLp.bottomToBottom = ConstraintLayoutParams.PARENT_ID;

cl.addView(noBtn, noLp);
cl.addView(yesBtn, yesLp);
```

## 改了布局参数之后

```js
const lp = /** @type {LinearLayoutParams} */ (icon.layoutParams);
lp.width = 96;
icon.layoutParams = lp;
```

- 修改已有 `layoutParams` 字段后重新赋值 `icon.layoutParams = lp`（或调用 `icon.requestLayout()`）即可触发容器重新排版。

## 参见

- [`LinearLayout`](../api/linear-layout.md) 与 [`LinearLayoutParams`](../api/linear-layout-params.md)
- [`FrameLayout`](../api/frame-layout.md) 与 [`FrameLayoutParams`](../api/frame-layout-params.md)
- [`ConstraintLayout`](../api/constraint-layout.md) 与 [`ConstraintLayoutParams`](../api/constraint-layout-params.md)
- [`Gravity`](../api/gravity.md)
