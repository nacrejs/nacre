# 拖动排序和滑动删除

这一篇讲怎么让 [`RecyclerView`](../api/recycler-view.md) 里的项能拖动换顺序、能横着划走删掉：长按拖动，从拖把手拖，只让一部分项能拖，把新的顺序存下来，划走删除，划的时候露出底下的颜色，删之前先确认。

列表本身怎么做见[做一个列表](lists.md)。

## 推荐的做法

- **拖动和划走由列表自己改 `items`。** 拖过一项，列表把它挪过去；划走一项，列表把它删掉。监听器只做 App 自己的事：在 [`itemdismiss`](../api/recycler-view/itemdismiss-event.md) 里删数据，在 [`itemdragend`](../api/recycler-view/itemdragend-event.md) 里存新的顺序。
- **竖着的列表，拖动的方向写 `['up', 'down']`，划走的方向写 `['left']`、`['right']` 或两个都写。**
- **分组标题这类不该动的项，用种类排除。** 给它们一个自己的 `viewType`，不放进 [`dragViewTypes`](../api/recycler-view/dragviewtypes.md)、[`swipeViewTypes`](../api/recycler-view/swipeviewtypes.md)。
- **想让用户一按就拖，用拖把手。** 关掉长按拖动，在拖把手的 `touchstart` 里调 [`startDrag()`](../api/recycler-view/startdrag.md)。

## 第一个例子

从空白 App 开始，做一个待办清单：长按一项可以拖动换顺序，往左或往右划可以删掉。

```js
application.addEventListener('activitycreate', (e) => {
  const activity = e.activity;

  /** @type {Map<string, string>} */
  const todos = new Map([
    ['t1', '买菜'], ['t2', '还书'], ['t3', '订机票'],
    ['t4', '交水电费'], ['t5', '取快递'], ['t6', '约牙医'],
  ]);

  const list = new RecyclerView();
  list.layoutManager = new LinearLayoutManager();
  list.items = [...todos.keys()];
  list.dragDirections = ['up', 'down'];
  list.swipeDirections = ['left', 'right'];

  list.addEventListener('createview', (ev) => {
    const cell = new TextView();
    cell.textSize = 16;
    cell.paddingStart = 16;
    cell.gravity = ['centerVertical'];
    cell.layout = { width: 'matchParent', height: 56 };
    ev.view = cell;
  });
  list.addEventListener('bindview', (ev) => {
    if (ev.view instanceof TextView) ev.view.text = todos.get(String(ev.id)) ?? '';
  });
  list.addEventListener('itemdismiss', (ev) => {
    todos.delete(String(ev.id));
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

- 长按一项，它跟着手指上下走；越过旁边那一项时，两项换位置。松手后，它留在新的位置上。
- 往左或往右划一项，划出去一半以上再松手，或者快速一甩，它被删掉，下面的项跟上来。没划够就松手，它弹回原位。

在 Pixel 6（Android 17）上，用手指长按拖动和划走都会按上述方式响应。

单独试下面某一节时，先写这几行，再把那一节的代码接在后面：

```js
/** @type {Map<string, string>} */
const todos = new Map([['t1', '买菜'], ['t2', '还书'], ['t3', '订机票'], ['t4', '交水电费']]);
const list = new RecyclerView();
list.layoutManager = new LinearLayoutManager();
list.items = [...todos.keys()];
```

## 长按拖动

写 [`dragDirections`](../api/recycler-view/dragdirections.md)，项就能长按拖动：

```js
list.dragDirections = ['up', 'down'];
```

**效果**：列表放进页面后，长按一项开始拖，它只能上下走。

- 方向有 `'up'`、`'down'`、`'left'`、`'right'`、`'start'`、`'end'`。网格里四个方向都写，项能拖到任何一格。`'start'`、`'end'` 跟着文字方向：从左往右的文字里，`'start'` 是左。
- 空数组（默认）就是不能拖。
- 拖着的项越过旁边那一项一半（[`moveThreshold`](../api/recycler-view/movethreshold.md)，默认 `0.5`）时，派发 [`itemmove`](../api/recycler-view/itemmove-event.md)，带着 `from` 和 `to`；监听器不取消，列表把这一项在 `items` 里从 `from` 挪到 `to`。手指一直拖，每越过一项就来一次。
- 拖到列表的边上，列表自己往那边滚。

一次拖动的事件依次是：[`itemdragstart`](../api/recycler-view/itemdragstart-event.md)；每一帧一个 [`itemdragmove`](../api/recycler-view/itemdragmove-event.md)，每越过一项一个 `itemmove`；松手、落到位置上之后一个 `itemdragend`。

## 用拖把手拖

每一行右边放一个拖把手，手指按住它就开始拖，不用长按：

```js
list.dragDirections = ['up', 'down'];
list.isLongPressDragEnabled = false;

/** @type {WeakMap<View, TextView>} */
const titles = new WeakMap();

list.addEventListener('createview', (e) => {
  const row = new LinearLayout();
  row.orientation = 'horizontal';
  row.layout = { width: 'matchParent', height: 56 };
  const title = new TextView();
  title.layout = { width: 0, height: 'matchParent', weight: 1 };
  const handle = new TextView();
  handle.text = '≡';
  handle.layout = { width: 48, height: 'matchParent' };
  handle.addEventListener('touchstart', () => list.startDrag(row));
  row.addView(title);
  row.addView(handle);
  titles.set(row, title);
  e.view = row;
});
list.addEventListener('bindview', (e) => {
  const title = e.view === null ? undefined : titles.get(e.view);
  if (title !== undefined) title.text = todos.get(String(e.id)) ?? '';
});
```

**效果**：列表放进页面后，每一行右边有一个 `≡`。手指按住 `≡` 一移动，这一行就跟着拖起来。长按行的其他地方不拖。

- [`isLongPressDragEnabled`](../api/recycler-view/islongpressdragenabled.md) 写 `false` 关掉长按拖动；不关的话，长按行的任何地方也能拖。
- `startDrag()` 收的是格子本身，不是拖把手。在 `touchstart` 里调，这时手指正按在列表上。
- 这一项不能拖（方向是空的，或者它的种类不在 `dragViewTypes` 里）时，`startDrag()` 抛 `InvalidStateError`：`Failed to execute 'startDrag' on 'RecyclerView': dragging is not enabled for this item`。

划走也一样：关掉 [`isItemViewSwipeEnabled`](../api/recycler-view/isitemviewswipeenabled.md)，在把手上调 [`startSwipe()`](../api/recycler-view/startswipe.md)。

## 只让一部分项能拖

第一项固定在最上面，别的项能拖：

```js
list.items = [{ id: 'pinned', viewType: 'pinned' }, ...list.items];
list.dragDirections = ['up', 'down'];
list.dragViewTypes = ['default'];

list.addEventListener('itemmove', (e) => {
  if (e.to === 0) e.preventDefault();
});
```

**效果**：列表放进页面后，长按 `pinned` 不拖；别的项能拖，但拖不到 `pinned` 前面去。

- [`dragViewTypes`](../api/recycler-view/dragviewtypes.md) 列出能拖的种类，`null`（默认）是所有种类都能拖。只写 id 的项种类是 `'default'`。
- 在 `itemmove` 里调 `preventDefault()`，这一次不换位置。
- 也可以在 `itemmove` 里自己写 `items`，列表以写进去的为准，不再自己挪。要一直由自己决定，每一次 `itemmove` 都要写：拖一次会来好几次 `itemmove`，没写的那几次列表照常挪。

## 保存新的顺序

拖完一次，在 `itemdragend` 里读 `items`，就是新的顺序：

```js
list.dragDirections = ['up', 'down'];
list.addEventListener('itemdragend', () => {
  application.storage.set('todo-order', list.items.map((item) => String(item)));
});
```

**效果**：列表放进页面后，每拖完一次，新的顺序存进[本地存储](../api/application/storage.md)，比如把 `t2` 拖到最前面之后存的是 `['t2', 't1', 't3', 't4']`。

下次打开时按存下的顺序排：

```js
const saved = application.storage.get('todo-order');
/** @type {string[]} */
const order = [];
if (Array.isArray(saved)) {
  for (const id of saved) {
    if (typeof id === 'string' && todos.has(id)) order.push(id);
  }
}
for (const id of todos.keys()) {
  if (!order.includes(id)) order.push(id);
}
list.items = order;
```

**效果**：`items` 按存下的顺序排；存下以后新加的待办接在最后，删掉了的不再出现。

- 不要在 `itemmove` 里存：拖一次会来好几次 `itemmove`，`itemdragend` 只来一次，而且是最后一个。
- 派发 `itemmove` 时 `items` 还是挪之前的，监听器执行完之后列表才挪。

## 划走删除

写 [`swipeDirections`](../api/recycler-view/swipedirections.md)，项就能划走。划走时列表把它从 `items` 里删掉，App 自己的数据在 `itemdismiss` 里删：

```js
list.swipeDirections = ['left'];
list.addEventListener('itemdismiss', (e) => {
  todos.delete(String(e.id));
});
```

**效果**：列表放进页面后，往左划一项，划出去一半以上松手，或者快速一甩，它被删掉，下面的项跟上来；没划够就松手，它弹回原位。

- 划出去多少才算划走，看 [`swipeThreshold`](../api/recycler-view/swipethreshold.md)：`0` 到 `1`，是格子宽度的比例，默认 `0.5`。
- [`itemdismiss`](../api/recycler-view/itemdismiss-event.md) 的 `direction` 是往哪个方向划走的。两个方向都开着时，可以按方向做不同的事。
- 派发 `itemdismiss` 时 `items` 里还有这一项，监听器执行完之后列表才删。

一次划动的事件依次是：[`itemswipestart`](../api/recycler-view/itemswipestart-event.md)；每一帧一个 [`itemswipemove`](../api/recycler-view/itemswipemove-event.md)；划走了的，一个 `itemdismiss`；最后一个 [`itemswipeend`](../api/recycler-view/itemswipeend-event.md)。没划够、弹回来的，没有 `itemdismiss`。

## 划的时候露出底下的颜色

格子做成两层：底下一层是红色，上面一层是内容。在 `itemswipemove` 里调 `preventDefault()`，格子本身不动，只把上面一层按 `dx` 挪开：

```js
/** @type {WeakMap<View, TextView>} */
const fronts = new WeakMap();
list.swipeDirections = ['left'];

list.addEventListener('createview', (e) => {
  const cell = new FrameLayout();
  cell.layout = { width: 'matchParent', height: 56 };
  cell.background = new ColorDrawable('#e53935');
  const front = new TextView();
  front.layout = { width: 'matchParent', height: 'matchParent' };
  front.background = new ColorDrawable('#ffffff');
  cell.addView(front);
  fronts.set(cell, front);
  e.view = cell;
});
list.addEventListener('bindview', (e) => {
  const front = e.view === null ? undefined : fronts.get(e.view);
  if (front !== undefined) front.text = todos.get(String(e.id)) ?? '';
});
list.addEventListener('itemswipemove', (e) => {
  const front = e.view === null ? undefined : fronts.get(e.view);
  if (front === undefined) return;
  e.preventDefault();
  front.translationX = e.dx;
});
list.addEventListener('itemswipeend', (e) => {
  const front = e.view === null ? undefined : fronts.get(e.view);
  if (front !== undefined) front.translationX = 0;
});
list.addEventListener('itemdismiss', (e) => {
  todos.delete(String(e.id));
});
```

**效果**：列表放进页面后，往左划一项，白色的上层跟着手指往左走，右边露出红色；划出去够远，这一项被删掉。在 Pixel 6（Android 17）上用手指试过。

- `itemswipemove` 的 `dx` 是格子这一帧离原位多远，单位 dp，往左是负的。松手后弹回来、滑出去的动画里也每一帧派发，所以上层跟着弹回来。
- 调了 `preventDefault()` 也照样划走：划出去够远，照样派发 `itemdismiss`、照样删掉。
- 上层是自己挪的，列表不会把它还原。在 `itemswipeend` 里把它挪回 `0`，这个格子之后拿去显示别的项时才不会是歪的。

## 删之前先确认

在 `itemdismiss` 里调 `preventDefault()`，这一项留着、弹回原位。等用户确认了，再自己从 `items` 里删：

```js
const confirmButton = new TextView();
confirmButton.text = '确认删除';

/** @type {string | null} */
let pending = null;

list.swipeDirections = ['left'];
list.addEventListener('itemdismiss', (e) => {
  e.preventDefault();
  pending = String(e.id);
  confirmButton.text = '确认删除「' + (todos.get(pending) ?? '') + '」';
});
confirmButton.addEventListener('click', () => {
  if (pending === null) return;
  const id = pending;
  pending = null;
  todos.delete(id);
  list.items = list.items.filter((item) => item !== id);
});
```

**效果**：`list` 和 `confirmButton` 都放进页面后，划走一项，它弹回原位，按钮上显示要删的是哪一项；点按钮，这一项被删掉，下面的项跟上来。

- 弹回原位的动画时长跟着 [`itemAnimator`](../api/recycler-view/itemanimator.md) 的删除时长；`itemAnimator` 是 `null` 时是 250 毫秒。弹回来之后才派发 `itemswipeend`。
- 也可以在 `itemdismiss` 里直接写 `items`：列表以写进去的为准，不再自己删。写进去的 `items` 里还有这一项，它就弹回原位。

确认用的浮层怎么做，见[用视图拼弹窗和菜单](overlays.md)。

## 参见

- [`RecyclerView`](../api/recycler-view.md)：全部属性、方法和事件
- [`RecyclerViewItemEvent`](../api/recycler-view-item-event.md)、[`RecyclerViewItemOffsetEvent`](../api/recycler-view-item-offset-event.md)、[`RecyclerViewItemMoveEvent`](../api/recycler-view-item-move-event.md)、[`RecyclerViewItemDismissEvent`](../api/recycler-view-item-dismiss-event.md)：拖动和划动的事件对象
- [做一个列表](lists.md)
- [响应触摸和手势](touch.md)：`touchstart` 这些触摸事件
