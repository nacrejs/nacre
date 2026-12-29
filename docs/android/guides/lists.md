# 做一个列表

这一篇讲怎么用 [`RecyclerView`](../api/recycler-view.md) 和 [`RecyclerAdapter`](../api/recycler-adapter.md) 做一个可滚动的复用列表：配置布局管理器、按 `viewType` 创建与绑定视图、局部增删改通知、处理项点击、加载更多、网格和瀑布流、间距与分割线、默认项动画，以及翻页吸附。

所有尺寸与偏移量单位均为**原生物理像素（`px`）**。拖拽排序与滑动删除见[拖动排序和滑动删除](list-drag-and-swipe.md)。

## 推荐的做法

- **数据保存在 App 自己的数组或 `Map` 中，`RecyclerAdapter` 负责按索引创建与绑定视图。** 在 `onCreateView` 中搭建好行内子视图结构和监听器，在 `onBindView` 中每次把当前 `position` 的全部展示状态重新赋值。
- **使用局部刷新方法**（`notifyItemInserted`、`notifyItemRemoved`、`notifyItemChanged`、`notifyItemMoved`），并先更新 `adapter.itemCount` 再调用插入/删除通知。
- **点击事件在 `onCreateView` 中绑定一次，点击时用 `rv.getChildAdapterPosition(row)` 读取当前位置**，不要在 `onCreateView` 时缓存位置索引（因为视图会被复用）。
- **不再使用的适配器、装饰器或辅助器及时调用 `dispose()`**，释放原生回调引用。

## 第一个例子

从空白 App 开始，显示 50 件商品：每行包含商品名和价格，并避开系统栏高度。

```js
application.addEventListener('activitycreate', (e) => {
  const activity = e.activity;
  const toPx = (v) => Math.round(v * activity.density);

  const products = Array.from({ length: 50 }, (_, i) => ({
    name: '商品 ' + (i + 1),
    price: '¥ ' + (i + 1) * 10,
  }));

  /** @type {WeakMap<View, { name: TextView, price: TextView }>} */
  const holders = new WeakMap();

  const rv = new RecyclerView(activity);
  rv.hasFixedSize = true;
  rv.clipToPadding = false;
  rv.layoutManager = new LinearLayoutManager(activity, 'vertical', false);

  const adapter = new RecyclerAdapter({
    itemCount: products.length,
    onCreateView() {
      const row = new LinearLayout(activity);
      row.orientation = 'vertical';
      row.setPadding(toPx(16), toPx(12), toPx(16), toPx(12));
      row.layoutParams = new LayoutParams(LayoutParams.MATCH_PARENT, LayoutParams.WRAP_CONTENT);

      const name = new TextView(activity);
      name.setTextSize(0, toPx(16));
      const price = new TextView(activity);
      price.setTextSize(0, toPx(13));
      price.setTextColor(0xff888888 | 0);

      row.addView(name);
      row.addView(price);
      holders.set(row, { name, price });
      return row;
    },
    onBindView(view, position) {
      const cell = holders.get(view);
      const item = products[position];
      if (!cell || !item) return;
      cell.name.text = item.name;
      cell.price.text = item.price;
    },
  });

  rv.adapter = adapter;

  rv.addEventListener('insetschange', (ev) => {
    const bars = ev.insets.getInsets(WindowInsetsType.systemBars());
    rv.setPadding(0, bars.top, 0, bars.bottom);
  });

  activity.setContentView(rv);
});
```

**效果**

- 系统只为屏幕内及附近少量表项调用 `onCreateView`，滚动时通过 `onBindView` 复用已有视图。

## 增删改一项

修改数据源数组后，同步更新 `adapter.itemCount` 并通知 `RecyclerAdapter`：

```js
// 插入末尾
products.push({ name: '新品', price: '¥ 99' });
adapter.itemCount = products.length;
adapter.notifyItemInserted(products.length - 1);

// 更新第 0 项
products[0].price = '¥ 8';
adapter.notifyItemChanged(0);

// 删除第 1 项
products.splice(1, 1);
adapter.itemCount = products.length;
adapter.notifyItemRemoved(1);
```

- 整体重置数据时调用 `adapter.notifyDataSetChanged()`。
- 配合 [`DefaultItemAnimator`](../api/default-item-animator.md) 可调节增删改移动画时长，或将其设为 `null` 关闭动画。

## 几种不同的格子

通过 `onGetItemViewType(position)` 返回整数类型编号，`onCreateView(viewType)` 根据类型创建不同结构的行视图：

```js
const adapter = new RecyclerAdapter({
  itemCount: 30,
  onGetItemViewType(position) {
    return position % 5 === 0 ? 0 : 1;
  },
  onCreateView(viewType) {
    const tv = new TextView(activity);
    tv.setPadding(32, viewType === 0 ? 24 : 36, 32, viewType === 0 ? 24 : 36);
    tv.setTextSize(0, viewType === 0 ? 32 : 40);
    return tv;
  },
  onBindView(view, position) {
    if (view instanceof TextView) {
      view.text = position % 5 === 0 ? '分组 ' + position : '条目 #' + position;
    }
  },
});
```

- 如果需要在视图被回收时清理图片或状态，可提供 `onViewRecycled(view)` 回调。

## 点一项时做事

在 `onCreateView` 中为行视图注册 `click` 监听，触发时通过 `rv.getChildAdapterPosition(row)` 获取当前最新位置（未绑定时返回 `RecyclerView.NO_POSITION`，即 `-1`）：

```js
onCreateView() {
  const row = new TextView(activity);
  row.isClickable = true;
  row.setPadding(32, 32, 32, 32);
  row.addEventListener('click', () => {
    const pos = rv.getChildAdapterPosition(row);
    if (pos === RecyclerView.NO_POSITION) return;
    console.log('Clicked item:', pos, products[pos]);
  });
  return row;
}
```

## 滚到某一项与加载更多

使用 `RecyclerView` 的滚动方法或布局管理器的可见位置查询：

```js
rv.scrollToPosition(0);
rv.smoothScrollToPosition(20);
rv.smoothScrollBy(0, 400);
```

监听 `scroll`（[`ScrollEvent`](../api/scroll-event.md)）和 `scrollstatechange`（[`ScrollStateEvent`](../api/scroll-state-event.md)）：

```js
rv.addEventListener('scroll', () => {
  const lm = rv.layoutManager;
  if (lm instanceof LinearLayoutManager) {
    const last = lm.findLastVisibleItemPosition();
    if (last >= adapter.itemCount - 5) {
      console.log('Approaching end:', last);
    }
  }
});

rv.addEventListener('scrollstatechange', (e) => {
  if (e.state === 'idle') {
    console.log('Scroll offset:', rv.computeVerticalScrollOffset());
  }
});
```

## 排成网格

使用 [`GridLayoutManager`](../api/grid-layout-manager.md)，并可通过 `setSpanSizeLookup()` 让标题行跨越多列：

```js
const glm = new GridLayoutManager(activity, 2, 'vertical', false);
glm.setSpanSizeLookup((position) => (position === 0 ? 2 : 1));
rv.layoutManager = glm;
```

## 瀑布流

使用 [`StaggeredGridLayoutManager`](../api/staggered-grid-layout-manager.md)，如需某个条目横跨全部列，在 `onBindView` 中为其设置 [`StaggeredGridLayoutManagerParams`](../api/staggered-grid-layout-manager-params.md) 并把 `fullSpan` 设为 `true`：

```js
const sglm = new StaggeredGridLayoutManager(2, 'vertical');
sglm.gapStrategy = 'none';
rv.layoutManager = sglm;

const lp = new StaggeredGridLayoutManagerParams(LayoutParams.MATCH_PARENT, 160);
lp.fullSpan = true;
bannerView.layoutParams = lp;
```

## 间距、分割线与动画

使用 [`RecyclerItemDecoration`](../api/recycler-item-decoration.md) 添加项偏移（`px`），使用 [`DividerItemDecoration`](../api/divider-item-decoration.md) 绘制分割线，使用 [`DefaultItemAnimator`](../api/default-item-animator.md) 控制动画：

```js
const spacing = new RecyclerItemDecoration({
  getItemOffsets(view, position, itemCount) {
    return { left: 16, top: position === 0 ? 24 : 8, right: 16, bottom: 8 };
  },
});
const divider = new DividerItemDecoration(activity, 'vertical');
divider.drawable = new ColorDrawable(0xffe0e0e0 | 0);

rv.addItemDecoration(spacing);
rv.addItemDecoration(divider);

const animator = new DefaultItemAnimator();
animator.addDuration = 150;
animator.supportsChangeAnimations = false;
rv.itemAnimator = animator;
```

## 居中吸附与整页翻页

使用 [`LinearSnapHelper`](../api/linear-snap-helper.md)（居中吸附）或 [`PagerSnapHelper`](../api/pager-snap-helper.md)（每次翻一页）：

```js
const pagerSnap = new PagerSnapHelper();
pagerSnap.attachToRecyclerView(rv);
```

## 参见

- [`RecyclerView`](../api/recycler-view.md)
- [`RecyclerAdapter`](../api/recycler-adapter.md)
- [`LinearLayoutManager`](../api/linear-layout-manager.md)、[`GridLayoutManager`](../api/grid-layout-manager.md)、[`StaggeredGridLayoutManager`](../api/staggered-grid-layout-manager.md)
- [`RecyclerItemDecoration`](../api/recycler-item-decoration.md)、[`DividerItemDecoration`](../api/divider-item-decoration.md)
- [`SnapHelper`](../api/snap-helper.md)、[`DefaultItemAnimator`](../api/default-item-animator.md)
- [拖动排序和滑动删除](list-drag-and-swipe.md)
