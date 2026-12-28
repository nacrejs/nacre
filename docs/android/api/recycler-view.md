---
type: reference
native: androidx.recyclerview.widget.RecyclerView
---

# `RecyclerView`

**`RecyclerView`** 是 AndroidX 列表与网格复用滚动容器。它通过 [`layoutManager`](linear-layout-manager.md)（[`LinearLayoutManager`](linear-layout-manager.md)、[`GridLayoutManager`](grid-layout-manager.md) 或 [`StaggeredGridLayoutManager`](staggered-grid-layout-manager.md)）决定排布方式，通过 [`RecyclerAdapter`](recycler-adapter.md) 按需创建与绑定列表项视图。

还支持 [`RecyclerItemAnimator`](recycler-item-animator.md) 增删改移动画、[`RecyclerItemDecoration`](recycler-item-decoration.md) / [`DividerItemDecoration`](divider-item-decoration.md) 间距与分割线、[`SnapHelper`](snap-helper.md) 对齐吸附以及 [`ItemTouchHelper`](item-touch-helper.md) 拖拽排序和滑动删除。

**继承关系**：[`EventTarget`](event-target.md) → [`View`](view.md) → [`ViewGroup`](view-group.md) → `RecyclerView`

列表用法见指南[做一个列表](../guides/lists.md)；拖拽与滑动交互见[拖动排序和滑动删除](../guides/list-drag-and-swipe.md)。

## 构造函数

```js
new RecyclerView(activity)
```

- `activity`：[`Activity`](activity.md)。必传，传其他值或省略抛 `TypeError`。

## 静态属性

| 属性 | 值 | 说明 |
| --- | --- | --- |
| `NO_POSITION` <small>只读</small> | `-1` | 表示视图当前没有对应有效的适配器位置 |

## 实例属性

还继承 [`ViewGroup`](view-group.md) 与 [`View`](view.md) 的全部属性，例如 `touchIntercept`、`overScrollMode`、`isNestedScrollingEnabled`。

| 属性 | 说明 |
| --- | --- |
| `adapter` | 关联的 [`RecyclerAdapter`](recycler-adapter.md)，或 `null` |
| `layoutManager` | 关联的 [`RecyclerLayoutManager`](recycler-layout-manager.md) 子类实例，或 `null` |
| `hasFixedSize` | 适配器内容变化时是否不改变 `RecyclerView` 自身尺寸 |
| `scrollState` <small>只读</small> | 当前滚动状态：`'idle'`、`'dragging'` 或 `'settling'` |
| `itemAnimator` | 关联的 [`RecyclerItemAnimator`](recycler-item-animator.md)（如 [`DefaultItemAnimator`](default-item-animator.md)），或 `null` |
| `isAnimating` <small>只读</small> | 当前是否正在执行列表项动画 |
| `itemDecorationCount` <small>只读</small> | 当前已添加的 [`RecyclerItemDecoration`](recycler-item-decoration.md) 数量 |

## 实例方法

还继承 [`ViewGroup`](view-group.md) 与 [`View`](view.md) 的全部方法。

缓存与滚动控制：

| 方法 | 说明 |
| --- | --- |
| `setItemViewCacheSize(size)` | 设置离屏表项视图缓存池大小 |
| `scrollToPosition(position)` | 立即跳到第 `position` 项（将在下次排版时滚动到可见区域） |
| `smoothScrollToPosition(position)` | 带平滑动画滚动到第 `position` 项 |
| `smoothScrollBy(dx, dy)` | 带平滑动画相对当前位置滚动 `(dx, dy)`（`px`） |
| `stopScroll()` | 立即停止正在进行的惯性或平滑滚动 |
| `computeHorizontalScrollOffset()` | 返回当前水平滚动偏移（`px`） |
| `computeVerticalScrollOffset()` | 返回当前竖直滚动偏移（`px`） |
| `computeHorizontalScrollRange()` | 返回水平内容总滚动范围（`px`） |
| `computeVerticalScrollRange()` | 返回竖直内容总滚动范围（`px`） |
| `computeHorizontalScrollExtent()` | 返回水平可视区域大小（`px`） |
| `computeVerticalScrollExtent()` | 返回竖直可视区域大小（`px`） |

装饰与位置查询：

| 方法 | 说明 |
| --- | --- |
| `addItemDecoration(decoration, index?)` | 添加 [`RecyclerItemDecoration`](recycler-item-decoration.md)，可选插入索引 `index`（负数抛 `RangeError`） |
| `removeItemDecoration(decoration)` | 移除指定的 [`RecyclerItemDecoration`](recycler-item-decoration.md) |
| `removeItemDecorationAt(index)` | 按索引移除装饰 |
| `getItemDecorationAt(index)` | 返回指定索引处的 [`RecyclerItemDecoration`](recycler-item-decoration.md)，越界抛 `RangeError` |
| `invalidateItemDecorations()` | 请求重新计算所有项装饰偏移并重绘 |
| `getChildAdapterPosition(view)` | 返回子视图对应的适配器位置；无对应项时返回 `RecyclerView.NO_POSITION`（`-1`） |
| `findViewByAdapterPosition(position)` | 返回当前挂载并绑定在 `position` 处的子视图 [`View`](view.md)，不可见时返回 `null` |

## 事件

继承 [`ViewGroup`](view-group.md#事件) 与 [`View`](view.md#事件) 的全部事件，并支持以下滚动事件：

| 事件 | 事件类 | 什么时候派发 |
| --- | --- | --- |
| `scroll` | [`ScrollEvent`](scroll-event.md) | 列表滚动时**同步**派发，携带 `scrollX`、`scrollY`、`oldScrollX`、`oldScrollY`（`px`） |
| `scrollstatechange` | [`ScrollStateEvent`](scroll-state-event.md) | `scrollState` 在 `'idle'`、`'dragging'`、`'settling'` 之间变化时**同步**派发 |

## 示例

```js
application.addEventListener('activitycreate', (e) => {
  const activity = e.activity;
  const rv = new RecyclerView(activity);
  rv.hasFixedSize = true;
  rv.layoutManager = new LinearLayoutManager(activity, 'vertical', false);
  rv.adapter = new RecyclerAdapter({
    itemCount: 50,
    onCreateView() {
      const row = new TextView(activity);
      row.setPadding(32, 24, 32, 24);
      return row;
    },
    onBindView(view, position) {
      if (view instanceof TextView) view.text = 'Row #' + position;
    },
  });

  activity.setContentView(rv);
});
```

## 对应的 Android API

`androidx.recyclerview.widget.RecyclerView`。

## 参见

- [`RecyclerAdapter`](recycler-adapter.md)
- [`RecyclerLayoutManager`](recycler-layout-manager.md)
- [`LinearLayoutManager`](linear-layout-manager.md)
- [`GridLayoutManager`](grid-layout-manager.md)
- [`StaggeredGridLayoutManager`](staggered-grid-layout-manager.md)
- [`ScrollStateEvent`](scroll-state-event.md)
- [做一个列表](../guides/lists.md)
