---
type: reference
native: android.widget.LinearLayout
status: partial
---

# `LinearLayout`

**`LinearLayout`** 是把子视图排成一行或一列的容器：按 [`children`](view-group/children.md) 的顺序，一个挨着一个。排成一行还是一列由 [`orientation`](linear-layout/orientation.md) 定，默认是一行。

列表项、表单、工具栏、页面从上到下的几段，这类「一个接一个」的排法用它。要叠在一起用 [`FrameLayout`](frame-layout.md)，要按对齐关系摆用 [`ConstraintLayout`](constraint-layout.md)。

**继承关系**：`EventTarget` → [`View`](view.md) → [`ViewGroup`](view-group.md) → `LinearLayout`

怎么用它排一行、一列、按比例分，见指南[用布局容器排版](../guides/layouts.md)。

## 构造函数

[`LinearLayout()`](linear-layout/constructor.md)

建一个自由的、空的 `LinearLayout`，排成一行。

## 实例属性

还继承 [`ViewGroup`](view-group.md) 和 [`View`](view.md) 的属性：[`children`](view-group/children.md)、[`clipChildren`](view-group/clipchildren.md)、[`clipToPadding`](view-group/cliptopadding.md)，和 `View` 的 [`layout`](view/layout.md)、四个内边距、[`background`](view/background.md) 等。

| 属性 | 说明 |
| --- | --- |
| [`orientation`](linear-layout/orientation.md) | 排成一行（`'horizontal'`）还是一列（`'vertical'`） |
| [`gravity`](linear-layout/gravity.md) | 子视图作为一个整体靠哪边 |
| [`weightSum`](linear-layout/weightsum.md) | 权重的总份数，`null` 是子视图的 `weight` 加起来 |
| [`isBaselineAligned`](linear-layout/isbaselinealigned.md) | 横排时几段文字按基线对齐 |
| [`isMeasureWithLargestChildEnabled`](linear-layout/ismeasurewithlargestchildenabled.md) | 带权重的子视图都按最大的那个算大小 |

## 实例方法

没有自己的方法。继承 [`ViewGroup`](view-group.md) 的 [`addView()`](view-group/addview.md)、[`removeView()`](view-group/removeview.md)、[`removeAllViews()`](view-group/removeallviews.md)，和 [`View`](view.md) 的方法。

## 事件

没有自己的事件。继承 [`View`](view.md#事件) 的事件。

## 子视图怎么摆

`LinearLayout` 读子视图 [`layout`](view/layout.md) 里的这几项：

| 字段 | 作用 |
| --- | --- |
| `width`、`height` | 子视图多大。没写时：横排是 `'wrapContent'` × `'wrapContent'`，竖排是 `'matchParent'` × `'wrapContent'` |
| `margin` | 和前后的子视图、和容器的边隔多远 |
| `weight` | 排列方向上分剩余空间的份数 |
| `gravity` | 子视图在另一个方向上靠哪边。竖排时只有水平方向的名字起作用，横排时只有竖直方向的 |

`constraints` 不读。

排的步骤：先按各子视图自己的大小一个接一个排；排列方向上还有剩余空间时，按 `weight` 的比例分给 `weight` 大于 0 的子视图。要几个子视图按比例平分，把它们在排列方向上的大小写成 `0`，`weight` 写比例。实测：240 dp 宽的横排里，两个 `width: 0`、`weight` 分别是 1 和 2 的子视图，加一个 `width: 48` 的，排出来是 64、128、48 dp。

排列方向上的空间不够时，排在后面的子视图被挤小或者挤到容器外面。

## 示例

### 设置页的一行

```js
const row = new LinearLayout();
row.gravity = ['start', 'centerVertical'];
row.layout = { width: 'matchParent', height: 56 };
row.paddingStart = 16;
row.paddingEnd = 16;

const icon = new View();
icon.layout = { width: 24, height: 24, margin: { end: 16 } };
icon.background = new ColorDrawable('#90a4ae');

const title = new TextView();
title.text = '通知';
title.layout = { width: 0, height: 'wrapContent', weight: 1 };

const value = new TextView();
value.text = '已开启';
value.textColor = '#757575';

row.addView(icon);
row.addView(title);
row.addView(value);
```

**效果**：`row` 放进页面后是一行 56 dp 高的条目：左边一个 24 × 24 dp 的灰色方块，接着「通知」占满中间剩下的宽度，「已开启」贴着右边。三样都在这一行里竖直居中。

### 从上到下的一页

```js
application.addEventListener('activitycreate', (e) => {
  const activity = e.activity;
  const page = new LinearLayout();
  page.orientation = 'vertical';
  page.paddingStart = 16;
  page.paddingEnd = 16;

  const heading = new TextView();
  heading.text = '登录';
  heading.textSize = 24;

  const body = new View();
  body.layout = { width: 'matchParent', height: 0, weight: 1 };

  const footer = new TextView();
  footer.text = '继续即表示同意服务条款';

  page.addView(heading);
  page.addView(body);
  page.addView(footer);
  activity.contentView = page;

  activity.addEventListener('windowinsetschange', () => {
    const insets = activity.windowInsets;
    if (insets === null) return;
    page.paddingTop = insets.systemBars.top;
    page.paddingBottom = insets.systemBars.bottom;
  });
});
```

**效果**：「登录」在状态栏下面，「继续即表示同意服务条款」贴着导航栏上面，`body` 占满中间剩下的高度。

## 对应的 Android API

| Java | JS |
| --- | --- |
| `new LinearLayout(context)` | `new LinearLayout()` |
| `ll.setOrientation(LinearLayout.VERTICAL)` | `ll.orientation = 'vertical'` |
| `ll.setGravity(Gravity.END \| Gravity.CENTER_VERTICAL)` | `ll.gravity = ['end', 'centerVertical']` |
| `ll.setWeightSum(4f)` | `ll.weightSum = 4` |
| `new LinearLayout.LayoutParams(0, WRAP_CONTENT, 1f)` | `child.layout = { width: 0, height: 'wrapContent', weight: 1 }` |
| `params.gravity = Gravity.CENTER_VERTICAL` | `child.layout.gravity = ['centerVertical']` |

- 子视图怎么摆不再是 `LinearLayout.LayoutParams` 这个类，写在子视图的 [`layout`](view/layout.md) 上。

## 参见

- [用布局容器排版](../guides/layouts.md)
- [`View`：`layout`](view/layout.md)：子视图的大小、外边距、权重、对齐
- [`FrameLayout`](frame-layout.md)、[`ConstraintLayout`](constraint-layout.md)：另外两种容器
