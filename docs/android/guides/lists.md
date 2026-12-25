# 做一个列表

这一篇讲怎么用 [`RecyclerView`](../api/recycler-view.md) 做一个能滚动的列表：显示一列项，加、删、改其中的项，放几种不同的格子，点一项时做事，滚到某一项，快到底时加载更多，排成网格和瀑布流，横着一页一页地翻，以及把列表放进能滚动的页面。

列表只为屏幕上看得见的那几项建视图，滚动时把滚出去的视图拿来显示新露出来的项，所以几千项也只建十几个视图。显示一项的视图叫**格子**。拖动排序和滑动删除见[拖动排序和滑动删除](list-drag-and-swipe.md)。

## 推荐的做法

- **数据按 id 存在 App 自己那里，列表只放 id。** 每一项的数据放在一个 `Map` 里，`items` 只写 id。加、删、挪项时写一份新的 `items`，系统按 id 比出变化，带动画地更新。
- **格子的结构在 `createview` 里一次建好，`bindview` 里只填内容。** 子视图、点击的监听器都在 `createview` 里装。格子会被拿去显示别的项，所以 `bindview` 里要把这一项要显示的每一样都设一遍。
- **一项的 id 不变、内容变了，用 `rebindItems()`。** 不要为了刷新换一个 id：换 id 是删掉一项、再加一项，会做增删的动画。
- **列表要有自己的高度。** 铺满页面，或者在 [`layout`](../api/view/layout.md) 上写一个固定的高度。
- **格子能一样高就一样高。** 格子一样高时，滚动条用的 [`verticalScrollOffset`](../api/recycler-view/verticalscrolloffset.md) 这一组是准的；高矮不一时是估的。

## 第一个例子

从空白 App 开始，显示一列 50 件商品，每一行上面是名字、下面是价格。

```js
application.addEventListener('activitycreate', (e) => {
  const activity = e.activity;

  /** @type {Map<string, { name: string, price: string }>} */
  const products = new Map();
  for (let i = 1; i <= 50; i++) {
    products.set('p' + i, { name: '商品 ' + i, price: '¥ ' + i * 10 });
  }

  /** @type {WeakMap<View, { name: TextView, price: TextView }>} */
  const parts = new WeakMap();

  const list = new RecyclerView();
  list.layoutManager = new LinearLayoutManager();
  list.items = [...products.keys()];

  list.addEventListener('createview', (ev) => {
    const row = new LinearLayout();
    row.orientation = 'vertical';
    row.paddingStart = 16;
    row.paddingTop = 10;
    row.layout = { width: 'matchParent', height: 64 };
    const name = new TextView();
    name.textSize = 16;
    const price = new TextView();
    price.textSize = 13;
    price.textColor = '#888888';
    row.addView(name);
    row.addView(price);
    parts.set(row, { name, price });
    ev.view = row;
  });

  list.addEventListener('bindview', (ev) => {
    const product = products.get(String(ev.id));
    const cell = ev.view === null ? undefined : parts.get(ev.view);
    if (product === undefined || cell === undefined) return;
    cell.name.text = product.name;
    cell.price.text = product.price;
  });

  activity.contentView = list;

  activity.addEventListener('windowinsetschange', () => {
    const insets = activity.windowInsets;
    if (insets === null) return;
    list.paddingTop = insets.systemBars.top;
    list.paddingBottom = insets.systemBars.bottom;
  });
});
```

**效果**

- 状态栏下面是一列商品，每行 64 dp 高、和屏幕一样宽，上面一行是「商品 1」这样的名字，下面一行是灰色的价格。
- 手指上下划，列表跟着滚。系统只为屏幕上放得下的那几行派发 `createview`；滚动时把滚出去的行拿来派发 `bindview`，显示新露出来的商品。

几样东西的作用：

- [`layoutManager`](../api/recycler-view/layoutmanager.md) 决定项怎么排。[`LinearLayoutManager`](../api/linear-layout-manager.md) 排成一列。不设它，列表什么都不排。
- [`items`](../api/recycler-view/items.md) 是列表的内容，一串 id。
- [`createview`](../api/recycler-view/createview-event.md)：系统要一个新格子。监听器建一个视图，写进 `ev.view`。格子的宽和高写在格子自己的 `layout` 上。
- [`bindview`](../api/recycler-view/bindview-event.md)：系统要把一项显示在一个格子里。`ev.id` 是这一项的 id，`ev.view` 是格子。

单独试下面某一节时，先写这几行，再把那一节的代码接在后面：

```js
/** @type {Map<string, string>} */
const names = new Map();
for (let i = 1; i <= 100; i++) names.set('p' + i, '第 ' + i + ' 项');
const list = new RecyclerView();
list.layoutManager = new LinearLayoutManager();
list.items = [...names.keys()];
```

## 加一项、删一项

写一份新的 `items`：

```js
names.set('p101', '新的一项');
list.items = [...list.items, 'p101'];
list.items = list.items.filter((id) => id !== 'p2');
console.log(list.items.slice(0, 3).join(','), String(list.items[list.items.length - 1]));
```

**结果**：控制台输出 `p1,p3,p4 p101`。列表在页面上时，`p2` 从屏幕上去掉，下面的项往上挪一格；`p101` 排在最后。

- 写完马上读 `items`，读到的就是新的。
- 系统拿新的 `items` 和上一份按 id 比：多了的是新加的，少了的是删掉的，顺序变了的是挪了位置的。新加的项显示出来时派发 `bindview`；挪了位置的项还在原来的格子里，不重新填。
- 同一份 `items` 里 id 不能重复，重复时抛 `TypeError`：`items: item id "p1" appears more than once`。
- 增删、挪动的动画见[改增删的动画](#改增删的动画)。

## 改一项的内容

一项的数据变了、id 没变，调 [`rebindItems()`](../api/recycler-view/rebinditems.md)：

```js
names.set('p1', '第 1 项（已读）');
list.rebindItems(['p1']);
```

**效果**：列表在页面上、`p1` 正显示着时，系统在显示它的那个格子上再派发一次 `bindview`，格子换成新的文字。别的格子不动。

- 只为现在排出来的项重新填。`p1` 没排出来时，它滚进屏幕时本来就会派发 `bindview`，填的就是新的数据。
- 只改了 `names`、不调 `rebindItems()`，屏幕上显示的不会变。
- 传了不在 `items` 里的 id，抛 `NotFoundError`：`Failed to execute 'rebindItems' on 'RecyclerView': there is no item with id "nope"`。

格子上要是显示了「第几项」，挪动之后它就过时了：挪了位置的格子不重新派发 `bindview`。挪动之后对这些项调一次 `rebindItems()`。

## 几种不同的格子

分组标题和普通的项长得不一样时，给它们不同的种类：`items` 里写 `{ id, viewType }`，只写 id 的项种类是 `'default'`。

```js
const contacts = new RecyclerView();
contacts.layoutManager = new LinearLayoutManager();
contacts.items = [
  { id: 'A', viewType: 'header' }, 'ann', 'amy',
  { id: 'B', viewType: 'header' }, 'bob', 'ben',
];

contacts.addEventListener('createview', (e) => {
  const cell = new TextView();
  if (e.viewType === 'header') {
    cell.textSize = 13;
    cell.textColor = '#888888';
    cell.layout = { width: 'matchParent', height: 32 };
  } else {
    cell.textSize = 16;
    cell.layout = { width: 'matchParent', height: 56 };
  }
  e.view = cell;
});
contacts.addEventListener('bindview', (e) => {
  if (e.view instanceof TextView) e.view.text = String(e.id);
});
```

**效果**：放进页面后，`A`、`B` 两行是 32 dp 高的灰色小字，人名的行是 56 dp 高。

- 系统按种类分别建格子、分别复用：标题的格子只拿去显示标题。`createview` 和 `bindview` 都带着 `viewType`。
- 每一种都要在 `createview` 里建。监听器没给 `e.view` 时打一条警告，这一项空着：`[Nacre] createview: no view was given for view type "empty"; the item is left empty`。
- 同一个 id 改了种类（`{ id: 'ann', viewType: 'header' }`），系统用那一种的格子重新填它。

## 点一项时做事

点击的监听器在 `createview` 里装在格子上。格子会被拿去显示别的项，所以点的时候用 [`positionOf()`](../api/recycler-view/positionof.md) 现查它显示的是哪一项：

```js
list.addEventListener('createview', (e) => {
  const cell = new TextView();
  cell.layout = { width: 'matchParent', height: 56 };
  cell.addEventListener('click', () => {
    const position = list.positionOf(cell);
    if (position === null) return;
    console.log('点了', String(list.items[position]));
  });
  e.view = cell;
});
```

**效果**：放进页面后，点一行，控制台输出 `点了` 和这一行的 id。

不要在 `createview` 里把 id 记在格子上：那时格子还没显示任何项，之后显示的项也会变。

## 滚到某一项

滚动用方法，它们是动作：列表放进页面之后才能调，列表自由时抛 `InvalidStateError`。

```js
const top = new TextView();
top.text = '回到顶部';
top.addEventListener('click', () => {
  list.smoothScrollToPosition(0);
});
```

**效果**：`top` 和 `list` 都放进页面后，点「回到顶部」，列表带着动画滚回第一项。

| 要做的 | 写法 |
| --- | --- |
| 直接跳到某一项 | [`scrollToPosition(50)`](../api/recycler-view/scrolltoposition.md) |
| 跳到某一项，让它离开头 16 dp | `scrollToPosition(50, { offset: 16 })` |
| 带动画滚到某一项 | [`smoothScrollToPosition(50)`](../api/recycler-view/smoothscrolltoposition.md) |
| 滚一段距离 | [`scrollBy(0, 200)`](../api/recycler-view/scrollby.md)、[`smoothScrollBy(0, 200)`](../api/recycler-view/smoothscrollby.md)，单位 dp |
| 停下正在进行的滚动 | [`stopScroll()`](../api/recycler-view/stopscroll.md) |

- `scrollToPosition()` 只滚到让那一项整个露出来为止：它在下面，就停在末尾；在上面，就停在开头；已经整个看得见，就不动。
- `scrollToPosition()` 不是当场滚，列表下一次排版时才跳过去。`scrollBy()` 是当场滚的。
- 位置超出 `items` 的范围，抛 `RangeError`：`Failed to execute 'scrollToPosition' on 'RecyclerView': position 3 is out of range [0, 2]`。
- 列表没有可以读写的滚动位置，原因见 [`RecyclerView`](../api/recycler-view.md#没有绝对的滚动位置)。现在看得见的是第几项到第几项，读排列方式上的 [`firstVisibleItemPosition`](../api/linear-layout-manager/firstvisibleitemposition.md) 和 [`lastVisibleItemPosition`](../api/linear-layout-manager/lastvisibleitemposition.md)。

## 快到底时加载更多

监听 [`scroll`](../api/recycler-view/scroll-event.md)，往下滚、而且最后一个看得见的项离末尾不到 5 项时，取下一页，接在 `items` 后面：

```js
let loading = false;
let page = 1;

list.addEventListener('scroll', async (e) => {
  const layoutManager = list.layoutManager;
  if (loading || e.dy <= 0 || !(layoutManager instanceof LinearLayoutManager)) return;
  const last = layoutManager.lastVisibleItemPosition;
  if (last === null || last < list.items.length - 5) return;

  loading = true;
  try {
    const response = await fetch('https://example.com/api/items?page=' + (page + 1));
    /** @type {{ id: string, name: string }[]} */
    const more = await response.json();
    for (const item of more) names.set(item.id, item.name);
    list.items = [...list.items, ...more.map((item) => item.id)];
    page += 1;
  } finally {
    loading = false;
  }
});
```

**效果**：列表放进页面后，往下滚到只剩最后几项时，取下一页的数据，新的项接在最后，可以接着往下滚。

- `scroll` 事件带的是这一次滚了多远：`dy` 是正的就是在往下滚（看后面的项），单位 dp。手指划、甩，代码里调 `scrollBy()`，都会派发它。
- `scroll` 是延后一轮派发的，一次滚动会来很多个。`loading` 让同一时间只取一页。
- 网格是 `GridLayoutManager`，它也是 `LinearLayoutManager`，这段照样能用。瀑布流读 [`lastVisibleItemPositions`](../api/staggered-grid-layout-manager/lastvisibleitempositions.md)，每一列一个。

## 知道滚动停了

[`scrollstatechange`](../api/recycler-view/scrollstatechange-event.md) 在 [`scrollState`](../api/recycler-view/scrollstate.md) 变了时派发：

```js
list.addEventListener('scrollstatechange', () => {
  if (list.scrollState === 'idle') console.log('停了');
});
```

**效果**：列表放进页面后，每次滚动停下来，控制台输出 `停了`。

`scrollState` 有三个值：`'idle'` 停着，`'dragging'` 手指正拖着列表滚，`'settling'` 手指松开后还在滑、或者代码里带动画地滚。带动画滚的时候依次是 `'settling'`、`'idle'`；手指划的时候先是 `'dragging'`。

## 排成网格

把排列方式换成 [`GridLayoutManager`](../api/grid-layout-manager.md)，`spanCount` 是一行几格：

```js
const grid = new RecyclerView();
grid.layoutManager = new GridLayoutManager({ spanCount: 3, spanSizes: { header: 3 } });

/** @type {{ id: string, viewType: string }[]} */
const photos = [];
for (let s = 1; s <= 3; s++) {
  photos.push({ id: '第 ' + s + ' 组', viewType: 'header' });
  for (let i = 1; i <= 7; i++) photos.push({ id: s + '-' + i, viewType: 'default' });
}
grid.items = photos;

grid.addEventListener('createview', (e) => {
  const cell = new TextView();
  cell.layout = { width: 'matchParent', height: e.viewType === 'header' ? 40 : 120 };
  e.view = cell;
});
grid.addEventListener('bindview', (e) => {
  if (e.view instanceof TextView) e.view.text = String(e.id);
});
```

**效果**：放进页面后，每组的标题占满一行，下面每行三格、每格三分之一宽、120 dp 高；第 7 格单独在一行，下一组的标题从新的一行开头。

- 格子的宽写 `'matchParent'`，就是它占的那几格的宽。一行的高是这一行里最高的格子的高。
- [`spanSizes`](../api/grid-layout-manager/spansizes.md) 按种类写一项占几格，没写的种类占 1 格。比 `spanCount` 大的按占满一行排。
- 列表挂着时改 `spanCount` 或 `spanSizes`，列表马上按新的排。
- 横着排的网格（`orientation: 'horizontal'`）里，`spanCount` 是一列几格。

## 瀑布流

格子高矮不一、一列一列往下排的，用 [`StaggeredGridLayoutManager`](../api/staggered-grid-layout-manager.md)：每一项放进当前最短的那一列。

```js
const feed = new RecyclerView();
feed.layoutManager = new StaggeredGridLayoutManager({ spanCount: 2, fullSpanViewTypes: ['banner'] });

/** @type {{ id: string, viewType: string }[]} */
const posts = [{ id: 'banner', viewType: 'banner' }];
for (let i = 1; i <= 40; i++) posts.push({ id: 'post' + i, viewType: i % 3 === 0 ? 'tall' : 'short' });
feed.items = posts;

feed.addEventListener('createview', (e) => {
  const cell = new TextView();
  const height = e.viewType === 'banner' ? 120 : e.viewType === 'tall' ? 240 : 160;
  cell.layout = { width: 'matchParent', height };
  e.view = cell;
});
feed.addEventListener('bindview', (e) => {
  if (e.view instanceof TextView) e.view.text = String(e.id);
});
```

**效果**：放进页面后，最上面的 `banner` 横跨两列；下面分成左右两列，240 dp 和 160 dp 高的格子交错着往下排。

- [`fullSpanViewTypes`](../api/staggered-grid-layout-manager/fullspanviewtypes.md) 里列出的种类横跨所有列。
- 格子的高度在填的时候会变（比如按图片的比例），之后调 [`invalidateSpanAssignments()`](../api/staggered-grid-layout-manager/invalidatespanassignments.md) 让它重新分列。
- 瀑布流的排列方式不是 `LinearLayoutManager`，看得见哪几项每一列一个，读 [`firstVisibleItemPositions`](../api/staggered-grid-layout-manager/firstvisibleitempositions.md) 这一组。

## 横着翻页

横着排的列表，每一格和列表一样宽，[`snap`](../api/recycler-view/snap.md) 写 `'page'`，就是一次翻一页：

```js
const pager = new RecyclerView();
pager.layout = { width: 'matchParent', height: 200 };
pager.layoutManager = new LinearLayoutManager({ orientation: 'horizontal' });
pager.snap = 'page';
pager.items = ['第 1 页', '第 2 页', '第 3 页'];

pager.addEventListener('createview', (e) => {
  const cell = new TextView();
  cell.layout = { width: 'matchParent', height: 'matchParent' };
  e.view = cell;
});
pager.addEventListener('bindview', (e) => {
  if (e.view instanceof TextView) e.view.text = String(e.id);
});
pager.addEventListener('scrollstatechange', () => {
  if (pager.scrollState === 'idle') console.log('现在是第', pager.snapPosition, '页');
});
```

**效果**：放进页面后，手指往左一甩，翻到下一页、停正。滚过不到半页就停下的，弹回这一页；滚过半页以上的，停到下一页。每次停下，控制台输出现在是第几页（从 0 数）。

- 翻到第几页了，在 `scrollState` 变成 `'idle'` 时读 [`snapPosition`](../api/recycler-view/snapposition.md)。
- `snap` 写 `'center'`，停下时离中线最近的那一项对着列表的中线。
- 跳到某一页用 `smoothScrollToPosition()`。

## 改增删的动画

增删、挪动项时的动画由 [`itemAnimator`](../api/recycler-view/itemanimator.md) 做，默认是一个 [`DefaultItemAnimator`](../api/default-item-animator.md)：新加的项淡入，其余的项挪到新的位置。改它的时长，单位毫秒：

```js
const animator = new DefaultItemAnimator();
animator.addDuration = 300;
animator.moveDuration = 400;
list.itemAnimator = animator;
```

**效果**：之后新加的项用 300 毫秒淡入，挪位置的项用 400 毫秒挪过去。

- 默认时长：加 120 毫秒、删 120 毫秒、挪 250 毫秒、内容变化 250 毫秒。
- 不要动画，写 `list.itemAnimator = null`。
- 同一个 id 换了种类时，[`supportsChangeAnimations`](../api/default-item-animator/supportschangeanimations.md) 是 `true`（默认）时旧格子和新格子交叉淡入淡出；是 `false` 时旧格子直接消失，新格子按新加的项淡入。

## 放在能滚动的页面里

页面上面有一大块别的内容、下面接着列表时，最好把那块内容也做成列表的一项（一种自己的 `viewType`），整个页面只有列表一个能滚动的东西。

列表也可以放进 [`ScrollView`](../api/scroll-view.md)，这时给它一个固定的高度：

```js
const header = new TextView();
header.text = '店铺介绍';
header.layout = { width: 'matchParent', height: 300 };

list.layout = { width: 'matchParent', height: 400 };

const column = new LinearLayout();
column.orientation = 'vertical';
column.addView(header);
column.addView(list);

const page = new ScrollView();
page.contentView = column;
```

**效果**：`page` 放进页面后，上面是 300 dp 高的介绍，下面是 400 dp 高的列表。手指按在列表上滚的是列表，按在介绍上滚的是整个页面。

在 Pixel 6（Android 17）上试过：这样放、每格 48 dp 的 100 项，列表建了 9 个格子。列表的高度写成 `'wrapContent'` 时，它不会撑到全部 100 项那么高，只占 `ScrollView` 看得见的区域里除去介绍的那一块（这台手机上是 624 dp），在里面自己滚。

## 在列表里放横着的列表

一行里放一个横着滚的列表（比如一排推荐的商品），格子就是一个 `RecyclerView`：

```js
const feed = new RecyclerView();
feed.layoutManager = new LinearLayoutManager();
feed.items = [{ id: 'picks', viewType: 'carousel' }, 'a', 'b', 'c'];

feed.addEventListener('createview', (e) => {
  if (e.viewType === 'carousel') {
    const row = new RecyclerView();
    row.layout = { width: 'matchParent', height: 120 };
    row.layoutManager = new LinearLayoutManager({ orientation: 'horizontal' });
    row.addEventListener('createview', (ev) => {
      const card = new TextView();
      card.layout = { width: 100, height: 'matchParent' };
      ev.view = card;
    });
    row.addEventListener('bindview', (ev) => {
      if (ev.view instanceof TextView) ev.view.text = String(ev.id);
    });
    e.view = row;
    return;
  }
  const cell = new TextView();
  cell.layout = { width: 'matchParent', height: 56 };
  e.view = cell;
});

feed.addEventListener('bindview', (e) => {
  if (e.view instanceof RecyclerView) {
    e.view.items = ['推荐 1', '推荐 2', '推荐 3', '推荐 4', '推荐 5', '推荐 6'];
  } else if (e.view instanceof TextView) {
    e.view.text = String(e.id);
  }
});
```

**效果**：放进页面后，最上面一行是一排 100 dp 宽的卡片。在这一行上左右滑，动的是这一排；上下滑，动的是整个列表。在 Pixel 6（Android 17）上用手指试过，两个不互相抢。

每个横着的列表要有自己的排列方式：一个排列方式同一时刻只能给一个列表用。

## 参见

- [`RecyclerView`](../api/recycler-view.md)：全部属性、方法和事件
- [`LinearLayoutManager`](../api/linear-layout-manager.md)、[`GridLayoutManager`](../api/grid-layout-manager.md)、[`StaggeredGridLayoutManager`](../api/staggered-grid-layout-manager.md)：三种排列方式
- [`DefaultItemAnimator`](../api/default-item-animator.md)：增删的动画
- [拖动排序和滑动删除](list-drag-and-swipe.md)
- [做一个能滚动的页面](scrolling.md)：内容不多、不需要复用时用 `ScrollView`
