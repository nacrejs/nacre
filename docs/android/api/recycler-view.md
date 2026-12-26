---
type: reference
native: androidx.recyclerview.widget.RecyclerView
status: partial
---

# `RecyclerView`

**`RecyclerView`** 表示一个能滚动的列表。它只为屏幕上看得见的那几项建视图，滚动时把滚出屏幕的视图拿来显示新露出来的项。

列表里显示的每一项由一个**格子**显示：格子是 JS 建的普通视图，比如一个 `TextView` 或者一个装着几个子视图的 `LinearLayout`。列表的内容是一份快照 [`items`](recycler-view/items.md)：一串 id，每个 id 代表一项。写进一份新的快照，系统按 id 比出哪些项是新加的、删掉的、挪了位置的，并带动画地更新屏幕。系统要一个新格子时派发 [`createview`](recycler-view/createview-event.md)，监听器建好视图交给它；要把某一项显示在一个格子里时派发 [`bindview`](recycler-view/bindview-event.md)，监听器按 id 把内容填进去。

`RecyclerView` 是[视图](view.md)，但不是 [`ViewGroup`](view-group.md)：它没有 `addView()` 和 `children`，格子由系统加进去、拿下来、复用。格子的 [`parent`](view/parent.md) 是列表。项怎么排由 [`layoutManager`](recycler-view/layoutmanager.md) 决定：排成一列或一行（[`LinearLayoutManager`](linear-layout-manager.md)）、网格（[`GridLayoutManager`](grid-layout-manager.md)）或瀑布流（[`StaggeredGridLayoutManager`](staggered-grid-layout-manager.md)）。

它的属性大多是[状态](native-classes.md#四类成员)，视图自由时就能写。滚动的位置、看得见哪几项是页面值，列表放进页面之前是 `null`。滚动的方法是动作，列表自由时抛 `InvalidStateError`。页面（Activity）是系统为 App 创建的窗口，界面显示在它上面，见[运行时怎么工作](how-it-works.md)。

**继承关系**：`EventTarget` → [`View`](view.md) → `RecyclerView`

怎么用它做列表、网格、瀑布流和翻页，见指南[做一个列表](../guides/lists.md)；拖动排序和滑动删除见[拖动排序和滑动删除](../guides/list-drag-and-swipe.md)。

## 构造函数

[`RecyclerView()`](recycler-view/constructor.md)

创建一个自由的 `RecyclerView`：没有项，也没有排列方式。

## 实例属性

还继承 [`View`](view.md) 的属性。列表常用的继承属性是四个内边距（比如 [`paddingTop`](view/paddingtop.md)）、[`layout`](view/layout.md)、`background`。

内容和排列：

| 属性 | 说明 |
| --- | --- |
| [`items`](recycler-view/items.md) | 列表的内容：一串 id，或者带 `viewType` 的 `{ id, viewType }` |
| [`layoutManager`](recycler-view/layoutmanager.md) | 项怎么排：一列、网格或瀑布流 |
| [`itemAnimator`](recycler-view/itemanimator.md) | 增删、挪动项时的动画 |
| [`itemDecorations`](recycler-view/itemdecorations.md) <small>只读</small> | 加到列表上的项装饰（间距和分割线） |
| [`hasFixedSize`](recycler-view/hasfixedsize.md) | 列表自己的大小不随内容变 |
| [`itemViewCacheSize`](recycler-view/itemviewcachesize.md) | 刚滚出屏幕的格子留几个，滚回来不用重新填 |
| [`snap`](recycler-view/snap.md) | 松手后停在哪：随意、对着中线、一次一项 |

拖动排序和滑动删除：

| 属性 | 说明 |
| --- | --- |
| [`dragDirections`](recycler-view/dragdirections.md) | 项能往哪几个方向拖 |
| [`swipeDirections`](recycler-view/swipedirections.md) | 项能往哪几个方向划走 |
| [`dragViewTypes`](recycler-view/dragviewtypes.md) | 哪几种项能拖 |
| [`swipeViewTypes`](recycler-view/swipeviewtypes.md) | 哪几种项能划走 |
| [`isLongPressDragEnabled`](recycler-view/islongpressdragenabled.md) | 长按一项就开始拖 |
| [`isItemViewSwipeEnabled`](recycler-view/isitemviewswipeenabled.md) | 手指在一项上横着划就开始划 |
| [`swipeThreshold`](recycler-view/swipethreshold.md) | 划出去多少才算划走 |
| [`moveThreshold`](recycler-view/movethreshold.md) | 拖过旁边那项多少才换位置 |
| [`touchIntercept`](view-group/touchintercept.md) | 按条件自动从格子手里拦截触摸 |

滚动的状态和位置（页面值）：

| 属性 | 说明 |
| --- | --- |
| [`scrollState`](recycler-view/scrollstate.md) <small>只读</small> | 停着、手指在拖、还在滑 |
| [`snapPosition`](recycler-view/snapposition.md) <small>只读</small> | `snap` 让列表停在了第几项 |
| [`verticalScrollOffset`](recycler-view/verticalscrolloffset.md) <small>只读</small> | 竖着滚过了多远，dp |
| [`verticalScrollRange`](recycler-view/verticalscrollrange.md) <small>只读</small> | 内容竖着一共多长，dp |
| [`verticalScrollExtent`](recycler-view/verticalscrollextent.md) <small>只读</small> | 竖着看得见多长，dp |
| [`horizontalScrollOffset`](recycler-view/horizontalscrolloffset.md) <small>只读</small> | 横着滚过了多远，dp |
| [`horizontalScrollRange`](recycler-view/horizontalscrollrange.md) <small>只读</small> | 内容横着一共多长，dp |
| [`horizontalScrollExtent`](recycler-view/horizontalscrollextent.md) <small>只读</small> | 横着看得见多长，dp |

看得见的是第几项到第几项，在排列方式上读，比如 [`LinearLayoutManager`](linear-layout-manager.md) 的 `firstVisibleItemPosition`。

## 实例方法

还继承 [`View`](view.md) 的方法。

滚动：

| 方法 | 说明 |
| --- | --- |
| [`scrollToPosition()`](recycler-view/scrolltoposition.md) | 跳到某一项 |
| [`smoothScrollToPosition()`](recycler-view/smoothscrolltoposition.md) | 带动画地滚到某一项 |
| [`scrollBy()`](recycler-view/scrollby.md) | 当场滚一段距离 |
| [`smoothScrollBy()`](recycler-view/smoothscrollby.md) | 带动画地滚一段距离 |
| [`stopScroll()`](recycler-view/stopscroll.md) | 停下正在进行的滚动 |

格子：

| 方法 | 说明 |
| --- | --- |
| [`viewAt()`](recycler-view/viewat.md) | 第几项现在显示在哪个格子里 |
| [`positionOf()`](recycler-view/positionof.md) | 一个格子现在显示的是第几项 |
| [`rebindItems()`](recycler-view/rebinditems.md) | 这几项的内容变了，在原来的格子上重新填 |

装饰：

| 方法 | 说明 |
| --- | --- |
| [`addItemDecoration()`](recycler-view/additemdecoration.md) | 给列表加一个项装饰 |
| [`removeItemDecoration()`](recycler-view/removeitemdecoration.md) | 从列表拿掉一个项装饰 |
| [`invalidateItemDecorations()`](recycler-view/invalidateitemdecorations.md) | 重新计算并重绘项装饰 |

拖动排序和滑动删除：

| 方法 | 说明 |
| --- | --- |
| [`startDrag()`](recycler-view/startdrag.md) | 从拖把手开始拖一项 |
| [`startSwipe()`](recycler-view/startswipe.md) | 从拖把手开始划一项 |

## 事件

视图自由时就能加监听器，放进页面后开始收到。

格子：

| 事件 | 什么时候派发 |
| --- | --- |
| [`createview`](recycler-view/createview-event.md) | 系统要一个新格子。当场派发 |
| [`bindview`](recycler-view/bindview-event.md) | 系统要把一项显示在一个格子里。当场派发 |

滚动：

| 事件 | 什么时候派发 |
| --- | --- |
| [`scroll`](recycler-view/scroll-event.md) | 列表滚了，事件带着这一次滚了多远 |
| [`scrollstatechange`](recycler-view/scrollstatechange-event.md) | `scrollState` 变了 |

拖动排序：

| 事件 | 什么时候派发 |
| --- | --- |
| [`itemdragstart`](recycler-view/itemdragstart-event.md) | 开始拖一项 |
| [`itemdragmove`](recycler-view/itemdragmove-event.md) | 拖着的那一项每动一帧。可以取消 |
| [`itemmove`](recycler-view/itemmove-event.md) | 拖着的项越过了旁边那项，要换位置。可以取消 |
| [`itemdragend`](recycler-view/itemdragend-event.md) | 拖完了 |

滑动删除：

| 事件 | 什么时候派发 |
| --- | --- |
| [`itemswipestart`](recycler-view/itemswipestart-event.md) | 开始划一项 |
| [`itemswipemove`](recycler-view/itemswipemove-event.md) | 划着的那一项每动一帧。可以取消 |
| [`itemdismiss`](recycler-view/itemdismiss-event.md) | 一项被划走了，要删掉。可以取消 |
| [`itemswipeend`](recycler-view/itemswipeend-event.md) | 划完了 |

继承自 [`View`](view.md) 的常用事件：

| 事件 | 什么时候派发 |
| --- | --- |
| [`layoutchange`](view/layoutchange-event.md) | 列表自己的位置或大小变了 |
| [`touchintercept`](view-group/touchintercept-event.md) | 触摸将要发给格子之前同步派发，调 `preventDefault()` 拦截 |

## 快照和 id

列表不保存每一项的数据，只保存 id。id 是字符串或整数，同一份 `items` 里不能重复，`'1'` 和 `1` 是两个不同的 id。数据由 App 自己按 id 存着，比如放在一个 `Map` 里，在 `bindview` 里按 id 取出来填进格子。

写一份新的 `items`，系统拿它和上一份按 id 比：多出来的 id 是新加的项，少了的是删掉的，顺序变了的是挪了位置的。屏幕上这几种变化带动画（见 [`itemAnimator`](recycler-view/itemanimator.md)）。id 没变的项，系统认为内容没变：挪了位置的格子不重新派发 `bindview`。一项的 id 没变、内容变了，调 [`rebindItems()`](recycler-view/rebinditems.md)。

同一个列表里可以有几种不同的格子，比如分组标题和普通的项。每一项的种类写在 `{ id, viewType }` 的 `viewType` 上，只写 id 的项种类是 `'default'`。同一种的格子才会互相复用。

## 格子：建、填、复用

一个格子从建出来到不用，经过这几步：

1. **建。** 系统需要一种格子、手上又没有闲着的同一种格子时，派发 `createview`。监听器建一个自由的视图，写进 `e.view`。格子的宽、高和外边距写在格子自己的 [`layout`](view/layout.md) 上。
2. **填。** 系统要把第几项显示在这个格子里时，派发 `bindview`，带着这一项的 `id` 和格子 `view`。监听器按 id 把内容设好。
3. **复用。** 格子滚出屏幕之后，系统把它留着，下次要显示同一种的另一项时，拿它再派发一次 `bindview`。所以 `bindview` 里要把这一项要显示的每一样都设一遍，不能只设和默认不一样的那几样。
4. **放手。** 系统留着的格子有上限，多出来的系统丢掉。丢掉的格子从列表上拿下来，变回[自由](native-classes.md#视图建出来是自由的)的视图，`parent` 和 `activity` 都是 `null`；JS 不再引用它，它就被回收。

建一个格子和填一个格子都是当场派发的：系统在排版的过程中停下来等监听器执行完，再接着排。监听器里不要做耗时的事。在 Pixel 6（Android 17）上，一个铺满屏幕、顶上留 128 dp 内边距、格子 64 dp 高的列表，第一屏建了 13 个格子；来回滚了几屏、跳了几次之后，一共建过 58 个格子，列表还拿着 23 个，填格子 145 次。

格子是哪一项不是固定的：同一个格子先后显示不同的项。要从格子找回它现在显示的项，用 [`positionOf()`](recycler-view/positionof.md)；要从第几项找到格子，用 [`viewAt()`](recycler-view/viewat.md)。

## 没有绝对的滚动位置

列表只为看得见的项建格子、量高度，没排出来的项有多高它不知道。所以列表没有可以读写的滚动位置：

- 滚动用方法：[`scrollBy()`](recycler-view/scrollby.md) 滚一段距离，[`scrollToPosition()`](recycler-view/scrolltoposition.md) 跳到某一项。
- [`scroll`](recycler-view/scroll-event.md) 事件带的是这一次滚了多远（`dx`、`dy`），不是滚到了哪里。
- 现在看得见的是第几项到第几项，读排列方式上的 `firstVisibleItemPosition` 这一组。
- 做滚动条用的 [`verticalScrollOffset`](recycler-view/verticalscrolloffset.md) 这一组，格子一样高时是准的，格子高矮不一时是按看得见的格子估的。

`View` 的 [`scrollX`](view/scrollx.md)、[`scrollY`](view/scrolly.md) 对列表不起作用，读出来是 0。

## 示例

### 一个能滚动的列表

从空白 App 开始，显示一列 100 项。

```js
application.addEventListener('activitycreate', (e) => {
  const activity = e.activity;

  /** @type {Map<string, string>} */
  const names = new Map();
  for (let i = 1; i <= 100; i++) names.set('p' + i, '商品 ' + i);

  const list = new RecyclerView();
  list.layoutManager = new LinearLayoutManager();
  list.items = [...names.keys()];

  list.addEventListener('createview', (ev) => {
    const cell = new TextView();
    cell.textSize = 16;
    cell.paddingStart = 16;
    cell.gravity = ['centerVertical'];
    cell.layout = { width: 'matchParent', height: 56 };
    ev.view = cell;
  });
  list.addEventListener('bindview', (ev) => {
    if (ev.view instanceof TextView) ev.view.text = names.get(String(ev.id)) ?? '';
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

- 状态栏下面是一列「商品 1」「商品 2」……每项 56 dp 高，宽和屏幕一样。手指上下划，列表跟着滚。
- 系统只为屏幕上放得下的那几项派发 `createview`，滚动时拿滚出去的格子派发 `bindview` 显示新的项。

### 在最前面加一项

```js
const list = new RecyclerView();
list.items = ['a', 'b', 'c'];
list.items = ['new', ...list.items];
console.log(list.items.join(','));
```

**结果**：控制台输出 `new,a,b,c`。列表在页面上时这样写，`new` 排到第 0 项、派发 `bindview`；原来的三项挪到第 1 到第 3 项，还在原来的格子里，不重新派发 `bindview`。

## 对应的 Android API

| Java | JS |
| --- | --- |
| `new RecyclerView(context)` | `new RecyclerView()` |
| `rv.setLayoutManager(new LinearLayoutManager(context))` | `rv.layoutManager = new LinearLayoutManager()` |
| `rv.setAdapter(adapter)`，Adapter 的 `getItemCount()` | `rv.items = ids` |
| `adapter.notifyItemInserted()` 等，或者 `DiffUtil` | 写一份新的 `items` |
| `Adapter.onCreateViewHolder()` | `createview` 事件 |
| `Adapter.onBindViewHolder()` | `bindview` 事件 |
| `Adapter.getItemViewType()` | `items` 里的 `viewType` |
| `adapter.notifyItemChanged(position)` | `rv.rebindItems([id])` |
| `rv.findViewHolderForAdapterPosition(position).itemView` | `rv.viewAt(position)` |
| `rv.getChildAdapterPosition(view)` | `rv.positionOf(view)` |
| `rv.addOnScrollListener()` 的 `onScrolled()`、`onScrollStateChanged()` | `scroll`、`scrollstatechange` 事件 |
| `new LinearSnapHelper().attachToRecyclerView(rv)` | `rv.snap = 'center'` |
| `new PagerSnapHelper().attachToRecyclerView(rv)` | `rv.snap = 'page'` |
| `new ItemTouchHelper(callback).attachToRecyclerView(rv)` | `rv.dragDirections`、`rv.swipeDirections` 等状态，和 `item` 开头的事件 |
| `itemTouchHelper.startDrag(viewHolder)` | `rv.startDrag(view)` |

格子就是监听器建的那个视图，不包在 `ViewHolder` 里。`RecyclerView` 在 JS 里继承 `View`，不继承 `ViewGroup`。

## 参见

- [做一个列表](../guides/lists.md)：列表、网格、瀑布流、翻页、加载更多
- [拖动排序和滑动删除](../guides/list-drag-and-swipe.md)
- [`LinearLayoutManager`](linear-layout-manager.md)、[`GridLayoutManager`](grid-layout-manager.md)、[`StaggeredGridLayoutManager`](staggered-grid-layout-manager.md)：`layoutManager` 的三种取值
- [`DefaultItemAnimator`](default-item-animator.md)：`itemAnimator` 的类型
- [`ScrollView`](scroll-view.md)：只放一份内容的滚动视图，内容不多、不需要复用时用它
