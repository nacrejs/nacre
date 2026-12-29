# Building a list

This guide shows how to build a recycling scrollable list with [`RecyclerView`](../api/recycler-view.md) and [`RecyclerAdapter`](../api/recycler-adapter.md): attaching layout managers, creating and binding views by `viewType`, incremental adapter notifications, handling item clicks, loading more on scroll, grids and staggered grids, item decorations and dividers, default item animations, and snap helpers.

All dimensions and offsets are in **native physical pixels (`px`)**. For drag-to-reorder and swipe-to-dismiss, see [Drag-to-reorder and swipe-to-dismiss](list-drag-and-swipe.md).

## Recommended practices

- **Keep data in your own array or `Map` and let `RecyclerAdapter` create and bind views.** Build row subviews and click listeners once in `onCreateView`, and update every displayed field in `onBindView`.
- **Use targeted notify calls** (`notifyItemInserted`, `notifyItemRemoved`, `notifyItemChanged`, `notifyItemMoved`) after updating `adapter.itemCount`.
- **Attach click listeners inside `onCreateView` and read `rv.getChildAdapterPosition(row)` on click** rather than capturing a stale position index.
- **Call `dispose()`** on adapters, decorations, or helpers you no longer need.

## A first example

Starting from a blank app: 50 products with name and price per row, padded for system bars.

```js
application.addEventListener('activitycreate', (e) => {
  const activity = e.activity;
  const toPx = (v) => Math.round(v * activity.density);

  const products = Array.from({ length: 50 }, (_, i) => ({
    name: 'Product ' + (i + 1),
    price: '$ ' + (i + 1) * 10,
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

**Effect**

- `onCreateView` runs only for visible and pooled rows; scrolling reuses existing row views via `onBindView`.

## Adding, updating, and removing items

Update your backing array, sync `adapter.itemCount`, and notify the adapter:

```js
// Append item
products.push({ name: 'New Item', price: '$ 99' });
adapter.itemCount = products.length;
adapter.notifyItemInserted(products.length - 1);

// Update item 0
products[0].price = '$ 8';
adapter.notifyItemChanged(0);

// Remove item 1
products.splice(1, 1);
adapter.itemCount = products.length;
adapter.notifyItemRemoved(1);
```

- Call `adapter.notifyDataSetChanged()` when replacing the entire list.
- Configure [`DefaultItemAnimator`](../api/default-item-animator.md) durations or set `rv.itemAnimator = null` to disable animations.

## Multiple item view types

Return an integer view type from `onGetItemViewType(position)` and branch in `onCreateView(viewType)`:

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
      view.text = position % 5 === 0 ? 'Section ' + position : 'Item #' + position;
    }
  },
});
```

- Provide `onViewRecycled(view)` if you need to clean up per-view resources before reuse.

## Handling item clicks

Register `click` in `onCreateView` and look up the current adapter position with `rv.getChildAdapterPosition(row)`:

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

## Scrolling to a position and loading more

Call scroll methods on `RecyclerView` or query visible positions on the layout manager:

```js
rv.scrollToPosition(0);
rv.smoothScrollToPosition(20);
rv.smoothScrollBy(0, 400);
```

Listen to `scroll` ([`ScrollEvent`](../api/scroll-event.md)) and `scrollstatechange` ([`ScrollStateEvent`](../api/scroll-state-event.md)):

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

## Grid layout

Use [`GridLayoutManager`](../api/grid-layout-manager.md) and optional `setSpanSizeLookup()` for multi-column headers:

```js
const glm = new GridLayoutManager(activity, 2, 'vertical', false);
glm.setSpanSizeLookup((position) => (position === 0 ? 2 : 1));
rv.layoutManager = glm;
```

## Staggered grid layout

Use [`StaggeredGridLayoutManager`](../api/staggered-grid-layout-manager.md). Assign [`StaggeredGridLayoutManagerParams`](../api/staggered-grid-layout-manager-params.md) with `fullSpan = true` to span all lanes:

```js
const sglm = new StaggeredGridLayoutManager(2, 'vertical');
sglm.gapStrategy = 'none';
rv.layoutManager = sglm;

const lp = new StaggeredGridLayoutManagerParams(LayoutParams.MATCH_PARENT, 160);
lp.fullSpan = true;
bannerView.layoutParams = lp;
```

## Spacing, dividers, and animations

Use [`RecyclerItemDecoration`](../api/recycler-item-decoration.md) for spacing (`px`), [`DividerItemDecoration`](../api/divider-item-decoration.md) for dividers, and [`DefaultItemAnimator`](../api/default-item-animator.md) for item animations:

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

## Center snapping and paging

Attach [`LinearSnapHelper`](../api/linear-snap-helper.md) or [`PagerSnapHelper`](../api/pager-snap-helper.md):

```js
const pagerSnap = new PagerSnapHelper();
pagerSnap.attachToRecyclerView(rv);
```

## See also

- [`RecyclerView`](../api/recycler-view.md)
- [`RecyclerAdapter`](../api/recycler-adapter.md)
- [`LinearLayoutManager`](../api/linear-layout-manager.md), [`GridLayoutManager`](../api/grid-layout-manager.md), [`StaggeredGridLayoutManager`](../api/staggered-grid-layout-manager.md)
- [`RecyclerItemDecoration`](../api/recycler-item-decoration.md), [`DividerItemDecoration`](../api/divider-item-decoration.md)
- [`SnapHelper`](../api/snap-helper.md), [`DefaultItemAnimator`](../api/default-item-animator.md)
- [Drag-to-reorder and swipe-to-dismiss](list-drag-and-swipe.md)
