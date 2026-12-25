---
type: reference
native: androidx.recyclerview.widget.GridLayoutManager
status: partial
---

# `GridLayoutManager`

**`GridLayoutManager`** 表示列表的一种排列方式：把 [`RecyclerView`](recycler-view.md) 的项排成网格，每行放 [`spanCount`](grid-layout-manager/spancount.md) 格，一行和这一行里最高的格子一样高。横着排时每列放 `spanCount` 格。

每一项默认占一格。一种项要占几格（比如分组标题占满一行），按它的 `viewType` 写在 [`spanSizes`](grid-layout-manager/spansizes.md) 上。

它是 [`LinearLayoutManager`](linear-layout-manager.md) 的子类：方向、反向排、看得见的是第几项这些都继承过来，用法一样。它不是视图，设置随时能读能写；用着它的列表在页面上时，改了马上重新排。一个网格同一时刻只能给一个列表用。它不派发事件。

**继承关系**：[`LinearLayoutManager`](linear-layout-manager.md) → `GridLayoutManager`

怎么做网格、让标题占满一行，见指南[做一个列表](../guides/lists.md)。

## 构造函数

[`GridLayoutManager()`](grid-layout-manager/constructor.md)

创建一个网格，`spanCount` 必须给。

## 实例属性

自己的：

| 属性 | 说明 |
| --- | --- |
| [`spanCount`](grid-layout-manager/spancount.md) | 每行几格 |
| [`spanSizes`](grid-layout-manager/spansizes.md) | 每种项占几格 |

继承自 [`LinearLayoutManager`](linear-layout-manager.md) 的设置：

| 属性 | 说明 |
| --- | --- |
| [`orientation`](linear-layout-manager/orientation.md) | 竖着排还是横着排 |
| [`reverseLayout`](linear-layout-manager/reverselayout.md) | 从末尾往前排 |
| [`stackFromEnd`](linear-layout-manager/stackfromend.md) | 内容不满一屏时贴着末尾放。`GridLayoutManager` 上不能设为 `true`（构造传 `true` 抛 `TypeError`，写 `true` 打警告、值保持 `false`） |
| [`initialPrefetchItemCount`](linear-layout-manager/initialprefetchitemcount.md) | 套在另一个列表里时提前准备几项 |
| [`recycleChildrenOnDetach`](linear-layout-manager/recyclechildrenondetach.md) | 列表从页面上拿下来时回收格子 |
| [`smoothScrollbarEnabled`](linear-layout-manager/smoothscrollbarenabled.md) | 按看得见的格子的大小估算滚动条 |

继承自 [`LinearLayoutManager`](linear-layout-manager.md) 的页面值：

| 属性 | 说明 |
| --- | --- |
| [`firstVisibleItemPosition`](linear-layout-manager/firstvisibleitemposition.md) <small>只读</small> | 露出一部分的第一项 |
| [`lastVisibleItemPosition`](linear-layout-manager/lastvisibleitemposition.md) <small>只读</small> | 露出一部分的最后一项 |
| [`firstCompletelyVisibleItemPosition`](linear-layout-manager/firstcompletelyvisibleitemposition.md) <small>只读</small> | 整个露出来的第一项 |
| [`lastCompletelyVisibleItemPosition`](linear-layout-manager/lastcompletelyvisibleitemposition.md) <small>只读</small> | 整个露出来的最后一项 |

## 示例

### 带分组标题的三列网格

从空白 App 开始，显示几组商品，每组一个标题占满一行，下面三格一行。

```js
application.addEventListener('activitycreate', (e) => {
  const activity = e.activity;

  /** @type {{ id: string, viewType: string }[]} */
  const items = [];
  for (let s = 1; s <= 5; s++) {
    items.push({ id: 'h' + s, viewType: 'header' });
    for (let i = 1; i <= 6; i++) items.push({ id: 'g' + s + '-' + i, viewType: 'default' });
  }

  const list = new RecyclerView();
  list.layoutManager = new GridLayoutManager({ spanCount: 3, spanSizes: { header: 3 } });
  list.items = items;
  list.addEventListener('createview', (ev) => {
    const cell = new TextView();
    cell.gravity = ['centerHorizontal', 'centerVertical'];
    cell.layout = { width: 'matchParent', height: ev.viewType === 'header' ? 40 : 96 };
    if (ev.viewType === 'header') cell.textColor = '#888888';
    ev.view = cell;
  });
  list.addEventListener('bindview', (ev) => {
    if (ev.view instanceof TextView) ev.view.text = String(ev.id);
  });

  activity.contentView = list;

  activity.addEventListener('windowinsetschange', () => {
    const insets = activity.windowInsets;
    if (insets === null) return;
    list.paddingTop = insets.systemBars.top;
  });
});
```

**效果**

- 每组的标题占满一行，40 dp 高，灰色的字居中。
- 标题下面三格一行，每格是列表宽度的三分之一、96 dp 高。一组 6 项排成两行，下一组的标题从新的一行开头。

### 挂着时改每行几格

```js
const grid = new GridLayoutManager({ spanCount: 3 });
const list = new RecyclerView();
list.layoutManager = grid;
grid.spanCount = 2;
console.log(grid.spanCount, grid instanceof LinearLayoutManager);
```

**结果**：控制台输出 `2 true`。`list` 在页面上时，改了之后马上变成两格一行，每格是列表宽度的一半。

## 对应的 Android API

| Java | JS |
| --- | --- |
| `new GridLayoutManager(context, 3)` | `new GridLayoutManager({ spanCount: 3 })` |
| `new GridLayoutManager(context, 3, RecyclerView.HORIZONTAL, false)` | `new GridLayoutManager({ spanCount: 3, orientation: 'horizontal' })` |
| `glm.setSpanCount(2)` / `getSpanCount()` | `glm.spanCount = 2` / `glm.spanCount` |
| `glm.setSpanSizeLookup(lookup)`，`getSpanSize(position)` 按位置答 | `glm.spanSizes = { header: 3 }`，按 `viewType` 给 |

不传 `Context`。没有 `SpanSizeLookup`：要和别的项占的格数不一样的项，给它一个自己的 `viewType`。

## 参见

- [`RecyclerView`](recycler-view.md)：用排列方式的列表
- [`LinearLayoutManager`](linear-layout-manager.md)：父类，排成一列或一行
- [`StaggeredGridLayoutManager`](staggered-grid-layout-manager.md)：格子高矮不一时排成瀑布流
- [做一个列表](../guides/lists.md)
