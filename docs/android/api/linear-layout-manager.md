---
type: reference
native: androidx.recyclerview.widget.LinearLayoutManager
status: partial
---

# `LinearLayoutManager`

**`LinearLayoutManager`** 表示列表的一种排列方式：把 [`RecyclerView`](recycler-view.md) 的项一个接一个排成一列或一行。把它写进列表的 [`layoutManager`](recycler-view/layoutmanager.md)，列表就按它排。

它不是视图，没有自由和挂上之分。它的属性分两种：

- **设置**：`orientation`、`reverseLayout` 这些，是普通的 JS 状态，随时能读能写，读回的就是写进去的值。用着它的列表在页面上时，改了马上按新的设置重新排。
- **看得见的是第几项**：`firstVisibleItemPosition` 这一组只读的页面值。它没被列表用着、或者用着它的列表不在页面上时是 `null`。

一个排列方式同一时刻只能给一个列表用，见 [`layoutManager`](recycler-view/layoutmanager.md)。它不派发事件。

**继承关系**：没有父类。[`GridLayoutManager`](grid-layout-manager.md) 继承它。

怎么用它做竖着、横着的列表，见指南[做一个列表](../guides/lists.md)。

## 构造函数

[`LinearLayoutManager()`](linear-layout-manager/constructor.md)

创建一个排列方式，可以在 options 里给各项设置。不给时是竖着排的一列。

## 实例属性

设置：

| 属性 | 说明 |
| --- | --- |
| [`orientation`](linear-layout-manager/orientation.md) | 排成一列还是一行 |
| [`reverseLayout`](linear-layout-manager/reverselayout.md) | 从末尾往前排 |
| [`stackFromEnd`](linear-layout-manager/stackfromend.md) | 内容不满一屏时贴着末尾放 |
| [`initialPrefetchItemCount`](linear-layout-manager/initialprefetchitemcount.md) | 套在另一个列表里时提前准备几项 |
| [`recycleChildrenOnDetach`](linear-layout-manager/recyclechildrenondetach.md) | 列表从页面上拿下来时回收格子 |
| [`smoothScrollbarEnabled`](linear-layout-manager/smoothscrollbarenabled.md) | 按看得见的格子的大小估算滚动条 |

看得见的是第几项（页面值）：

| 属性 | 说明 |
| --- | --- |
| [`firstVisibleItemPosition`](linear-layout-manager/firstvisibleitemposition.md) <small>只读</small> | 露出一部分的第一项 |
| [`lastVisibleItemPosition`](linear-layout-manager/lastvisibleitemposition.md) <small>只读</small> | 露出一部分的最后一项 |
| [`firstCompletelyVisibleItemPosition`](linear-layout-manager/firstcompletelyvisibleitemposition.md) <small>只读</small> | 整个露出来的第一项 |
| [`lastCompletelyVisibleItemPosition`](linear-layout-manager/lastcompletelyvisibleitemposition.md) <small>只读</small> | 整个露出来的最后一项 |

## 示例

### 横着的一行

从空白 App 开始，在页面顶上放一行横着滚的标签。

```js
application.addEventListener('activitycreate', (e) => {
  const activity = e.activity;
  const tags = ['推荐', '数码', '家电', '服饰', '美妆', '食品', '图书', '运动', '母婴', '家居'];

  const list = new RecyclerView();
  list.layoutManager = new LinearLayoutManager({ orientation: 'horizontal' });
  list.items = tags;
  list.layout = { width: 'matchParent', height: 48 };
  list.addEventListener('createview', (ev) => {
    const cell = new TextView();
    cell.textSize = 15;
    cell.paddingStart = 16;
    cell.paddingEnd = 16;
    cell.gravity = ['centerVertical'];
    cell.layout = { width: 'wrapContent', height: 'matchParent' };
    ev.view = cell;
  });
  list.addEventListener('bindview', (ev) => {
    if (ev.view instanceof TextView) ev.view.text = String(ev.id);
  });

  const root = new LinearLayout();
  root.orientation = 'vertical';
  root.addView(list);
  activity.contentView = root;

  activity.addEventListener('windowinsetschange', () => {
    const insets = activity.windowInsets;
    if (insets === null) return;
    root.paddingTop = insets.systemBars.top;
  });
});
```

**效果**：状态栏下面是一行 48 dp 高的标签，每个标签和文字一样宽。手指左右划，这一行跟着横着滚。

### 读看得见的是第几项

```js
const lm = new LinearLayoutManager();
console.log(lm.firstVisibleItemPosition);

const list = new RecyclerView();
list.layoutManager = lm;
list.addEventListener('scroll', () => {
  console.log(lm.firstVisibleItemPosition, lm.lastVisibleItemPosition);
});
```

**效果**：控制台先输出 `null`：`lm` 还没被放在页面上的列表用着。`list` 放进页面、有了项之后，每次滚动输出露出来的第一项和最后一项的下标。

## 对应的 Android API

| Java | JS |
| --- | --- |
| `new LinearLayoutManager(context)` | `new LinearLayoutManager()` |
| `new LinearLayoutManager(context, RecyclerView.HORIZONTAL, true)` | `new LinearLayoutManager({ orientation: 'horizontal', reverseLayout: true })` |
| `lm.setOrientation(RecyclerView.VERTICAL)` / `getOrientation()` | `lm.orientation = 'vertical'` / `lm.orientation` |
| `lm.setReverseLayout(true)` | `lm.reverseLayout = true` |
| `lm.setStackFromEnd(true)` | `lm.stackFromEnd = true` |
| `lm.findFirstVisibleItemPosition()` | `lm.firstVisibleItemPosition` |
| 返回值 `RecyclerView.NO_POSITION`（-1） | `null` |
| `lm.scrollToPositionWithOffset(position, offset)` | 列表的 `scrollToPosition(position, { offset })` |

不传 `Context`。Java 的 setter 和 getter 合成一个属性，`find…()` 方法变成只读属性。

## 参见

- [`RecyclerView`](recycler-view.md)：用排列方式的列表
- [`layoutManager`](recycler-view/layoutmanager.md)：把排列方式交给列表
- [`GridLayoutManager`](grid-layout-manager.md)：排成网格
- [`StaggeredGridLayoutManager`](staggered-grid-layout-manager.md)：排成瀑布流
- [做一个列表](../guides/lists.md)
