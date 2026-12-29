# 拖动排序和滑动删除

这一篇讲怎么用 [`ItemTouchHelper`](../api/item-touch-helper.md) 给 [`RecyclerView`](../api/recycler-view.md) 加上长按拖动换序、拖拽手柄拖动、按条目控制权限，以及横向滑动删除。

列表基础搭建见[做一个列表](lists.md)。

## 推荐的做法

- **使用 [`ItemTouchHelper`](../api/item-touch-helper.md) 配合 [`RecyclerAdapter`](../api/recycler-adapter.md)。** 在 `onMove` 里交换数据源数组元素并调用 `adapter.notifyItemMoved(fromPosition, toPosition)` 后返回 `true`；在 `onSwiped` 里删除数据、同步 `adapter.itemCount` 并调用 `adapter.notifyItemRemoved(position)`。
- **竖向列表用 `ItemTouchHelper.UP | ItemTouchHelper.DOWN` 作为 `dragDirs`**，用 `ItemTouchHelper.START | ItemTouchHelper.END`（或 `LEFT | RIGHT`）作为 `swipeDirs`。
- **需要排除特定条目（如置顶标题）时**，把 `dragDirs` 或 `swipeDirs` 写成回调函数 `(rv, view) => number`，通过 `rv.getChildAdapterPosition(view)` 判断。
- **拖拽手柄用 `isLongPressDragEnabled: false` + `touchstart` 里调 `helper.startDrag(row)`。**

## 第一个例子

从空白 App 开始，做一个待办清单：长按拖动上下换序，左右划走删除。

```js
application.addEventListener('activitycreate', (e) => {
  const activity = e.activity;
  const toPx = (v) => Math.round(v * activity.density);

  const todos = ['买菜', '还书', '订机票', '交水电费', '取快递', '约牙医'];

  const rv = new RecyclerView(activity);
  rv.layoutManager = new LinearLayoutManager(activity, 'vertical', false);

  const adapter = new RecyclerAdapter({
    itemCount: todos.length,
    onCreateView() {
      const cell = new TextView(activity);
      cell.setTextSize(0, toPx(16));
      cell.setPadding(toPx(16), toPx(16), toPx(16), toPx(16));
      cell.layoutParams = new LayoutParams(LayoutParams.MATCH_PARENT, LayoutParams.WRAP_CONTENT);
      return cell;
    },
    onBindView(view, position) {
      if (view instanceof TextView) {
        view.text = todos[position] ?? '';
      }
    },
  });
  rv.adapter = adapter;

  const helper = new ItemTouchHelper({
    dragDirs: ItemTouchHelper.UP | ItemTouchHelper.DOWN,
    swipeDirs: ItemTouchHelper.START | ItemTouchHelper.END,
    onMove(_rv, _src, _target, fromPos, toPos) {
      const [moved] = todos.splice(fromPos, 1);
      todos.splice(toPos, 0, moved);
      adapter.notifyItemMoved(fromPos, toPos);
      return true;
    },
    onSwiped(_view, _direction, position) {
      todos.splice(position, 1);
      adapter.itemCount = todos.length;
      adapter.notifyItemRemoved(position);
    },
  });
  helper.attachToRecyclerView(rv);

  activity.setContentView(rv);
});
```

**效果**

- 长按任意一项可上下拖动并实时与经过的条目交换位置；松手后停在新的顺序。
- 向左或向右滑出一定距离并松手时触发 `onSwiped`，对应条目被移除。

## 用拖把手拖

关闭默认长按拖拽（`isLongPressDragEnabled: false`），在行内拖把手视图的 `touchstart` 事件里调用 `helper.startDrag(row)`（注意传入整行根视图 `row`，而不是手柄自身）：

```js
/** @type {WeakMap<View, TextView>} */
const titleMap = new WeakMap();

let helper;

const adapter = new RecyclerAdapter({
  itemCount: todos.length,
  onCreateView() {
    const row = new LinearLayout(activity);
    row.orientation = 'horizontal';
    row.layoutParams = new LayoutParams(LayoutParams.MATCH_PARENT, 140);

    const title = new TextView(activity);
    title.setPadding(32, 0, 16, 0);
    const titleLp = new LinearLayoutParams(0, LayoutParams.MATCH_PARENT, 1);
    titleLp.gravity = Gravity.CENTER_VERTICAL;

    const handle = new TextView(activity);
    handle.text = '≡';
    handle.gravity = Gravity.CENTER;
    handle.addEventListener('touchstart', () => {
      helper.startDrag(row);
    });

    row.addView(title, titleLp);
    row.addView(handle, new LinearLayoutParams(120, LayoutParams.MATCH_PARENT));
    titleMap.set(row, title);
    return row;
  },
  onBindView(view, position) {
    const title = titleMap.get(view);
    if (title) title.text = todos[position] ?? '';
  },
});

helper = new ItemTouchHelper({
  dragDirs: ItemTouchHelper.UP | ItemTouchHelper.DOWN,
  isLongPressDragEnabled: false,
  isItemViewSwipeEnabled: false,
  onMove(_rv, _src, _target, fromPos, toPos) {
    const [moved] = todos.splice(fromPos, 1);
    todos.splice(toPos, 0, moved);
    adapter.notifyItemMoved(fromPos, toPos);
    return true;
  },
});
helper.attachToRecyclerView(rv);
```

- 同理可使用 `isItemViewSwipeEnabled: false` 并在按钮上调用 `helper.startSwipe(row)` 手动触发滑动。

## 只让一部分项能拖

把 `dragDirs` 或 `swipeDirs` 写成函数，按项位置动态返回允许的方向位掩码（返回 `0` 表示禁止）：

```js
const helper = new ItemTouchHelper({
  dragDirs(recyclerView, view) {
    const pos = recyclerView.getChildAdapterPosition(view);
    return pos === 0 ? 0 : ItemTouchHelper.UP | ItemTouchHelper.DOWN;
  },
  swipeDirs: 0,
  onMove(_rv, _src, _target, fromPos, toPos) {
    if (toPos === 0) return false;
    const [moved] = todos.splice(fromPos, 1);
    todos.splice(toPos, 0, moved);
    adapter.notifyItemMoved(fromPos, toPos);
    return true;
  },
});
```

- 第 `0` 项作为固定置顶项不可被拖动，也不允许其他项拖到第 `0` 位。

## 交互状态高亮与收尾

利用 `onSelectedChanged(view, actionState)` 和 `clearView(recyclerView, view)` 在拖拽/滑动过程中高亮显示，并在交互完全结束后恢复外观：

```js
const helper = new ItemTouchHelper({
  dragDirs: ItemTouchHelper.UP | ItemTouchHelper.DOWN,
  onSelectedChanged(view, actionState) {
    if (view && actionState === ItemTouchHelper.ACTION_STATE_DRAG) {
      view.alpha = 0.8;
    }
  },
  clearView(_rv, view) {
    view.alpha = 1;
  },
  onMove(_rv, _src, _target, fromPos, toPos) {
    const [moved] = todos.splice(fromPos, 1);
    todos.splice(toPos, 0, moved);
    adapter.notifyItemMoved(fromPos, toPos);
    return true;
  },
});
```

- 不再使用列表时调用 `helper.attachToRecyclerView(null)` 与 `helper.dispose()`。

## 参见

- [`ItemTouchHelper`](../api/item-touch-helper.md)
- [`RecyclerView`](../api/recycler-view.md)
- [`RecyclerAdapter`](../api/recycler-adapter.md)
- [做一个列表](lists.md)
