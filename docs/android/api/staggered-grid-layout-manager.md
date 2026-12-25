---
type: reference
native: androidx.recyclerview.widget.StaggeredGridLayoutManager
status: partial
---

# `StaggeredGridLayoutManager`

**`StaggeredGridLayoutManager`** 表示列表的一种排列方式：把 [`RecyclerView`](recycler-view.md) 的项分成 [`spanCount`](staggered-grid-layout-manager/spancount.md) 列，每一项放进当时最短的那一列。格子高矮不一时，各列各自往下排，不按行对齐，排出来的样子叫瀑布流。横着排时是分成几行、各行各自往右排。

一种项要横跨所有列（比如分组标题），把它的 `viewType` 写进 [`fullSpanViewTypes`](staggered-grid-layout-manager/fullspanviewtypes.md)。

它不是视图，设置是普通的 JS 状态，随时能读能写，读回的就是写进去的值；用着它的列表在页面上时，改了马上重新排。每一列看得见的是第几项，是只读的页面值，它没被放在页面上的列表用着时是 `null`。一个瀑布流同一时刻只能给一个列表用，见 [`layoutManager`](recycler-view/layoutmanager.md)。它不派发事件。

**继承关系**：没有父类。它不是 [`LinearLayoutManager`](linear-layout-manager.md) 的子类。

怎么做瀑布流，见指南[做一个列表](../guides/lists.md)。

## 构造函数

[`StaggeredGridLayoutManager()`](staggered-grid-layout-manager/constructor.md)

创建一个瀑布流，`spanCount` 必须给。

## 实例属性

设置：

| 属性 | 说明 |
| --- | --- |
| [`spanCount`](staggered-grid-layout-manager/spancount.md) | 分几列 |
| [`orientation`](staggered-grid-layout-manager/orientation.md) | 竖着排还是横着排 |
| [`reverseLayout`](staggered-grid-layout-manager/reverselayout.md) | 从末尾往前排 |
| [`gapStrategy`](staggered-grid-layout-manager/gapstrategy.md) | 格子大小变了、列之间出现空当时怎么办 |
| [`fullSpanViewTypes`](staggered-grid-layout-manager/fullspanviewtypes.md) | 哪几种项横跨所有列 |

每一列看得见的是第几项（页面值）：

| 属性 | 说明 |
| --- | --- |
| [`firstVisibleItemPositions`](staggered-grid-layout-manager/firstvisibleitempositions.md) <small>只读</small> | 每列露出一部分的第一项 |
| [`lastVisibleItemPositions`](staggered-grid-layout-manager/lastvisibleitempositions.md) <small>只读</small> | 每列露出一部分的最后一项 |
| [`firstCompletelyVisibleItemPositions`](staggered-grid-layout-manager/firstcompletelyvisibleitempositions.md) <small>只读</small> | 每列整个露出来的第一项 |
| [`lastCompletelyVisibleItemPositions`](staggered-grid-layout-manager/lastcompletelyvisibleitempositions.md) <small>只读</small> | 每列整个露出来的最后一项 |

## 实例方法

| 方法 | 说明 |
| --- | --- |
| [`invalidateSpanAssignments()`](staggered-grid-layout-manager/invalidatespanassignments.md) | 重新分配每一项在哪一列 |

## 示例

### 两列的瀑布流

从空白 App 开始，显示两列高矮不一的卡片，最上面一个标题横跨两列。

```js
application.addEventListener('activitycreate', (e) => {
  const activity = e.activity;

  /** @type {Map<string, number>} */
  const heights = new Map();
  for (let i = 1; i <= 40; i++) heights.set('c' + i, 120 + (i % 4) * 40);

  const list = new RecyclerView();
  list.layoutManager = new StaggeredGridLayoutManager({ spanCount: 2, fullSpanViewTypes: ['header'] });
  list.items = [{ id: 'title', viewType: 'header' }, ...heights.keys()];
  list.addEventListener('createview', (ev) => {
    const cell = new TextView();
    cell.gravity = ['centerHorizontal', 'centerVertical'];
    cell.layout = { width: 'matchParent', height: 48 };
    ev.view = cell;
  });
  list.addEventListener('bindview', (ev) => {
    if (!(ev.view instanceof TextView)) return;
    ev.view.text = String(ev.id);
    const height = heights.get(String(ev.id));
    if (height !== undefined) ev.view.layout.height = height;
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

- 最上面的 `title` 横跨两列，48 dp 高。
- 下面分成两列，每列是列表宽度的一半。卡片有 120、160、200、240 dp 四种高，每一张放进当时较短的那一列，两列各自往下排。

## 对应的 Android API

| Java | JS |
| --- | --- |
| `new StaggeredGridLayoutManager(2, StaggeredGridLayoutManager.VERTICAL)` | `new StaggeredGridLayoutManager({ spanCount: 2 })` |
| `lm.setSpanCount(3)` | `lm.spanCount = 3` |
| `lm.setGapStrategy(GAP_HANDLING_NONE)` | `lm.gapStrategy = 'none'` |
| 格子的 `StaggeredGridLayoutManager.LayoutParams.setFullSpan(true)` | `lm.fullSpanViewTypes = ['header']`，按 `viewType` 给 |
| `lm.findFirstVisibleItemPositions(null)` | `lm.firstVisibleItemPositions` |
| 数组里的 `RecyclerView.NO_POSITION`（-1） | `null` |
| `lm.invalidateSpanAssignments()` | `lm.invalidateSpanAssignments()` |

不用在格子的 `LayoutParams` 上设横跨：写在排列方式的 `fullSpanViewTypes` 上，按项的种类给。

## 参见

- [`RecyclerView`](recycler-view.md)：用排列方式的列表
- [`GridLayoutManager`](grid-layout-manager.md)：按行对齐的网格
- [做一个列表](../guides/lists.md)
