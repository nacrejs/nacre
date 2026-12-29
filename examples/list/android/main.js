/// <reference types="@nacrejs/types/android" />
// Lists on Android: RecyclerView reusing views, switching list/grid layout, drag reorder & swipe delete.

const VIEW_TYPE_HEADER = 0;
const VIEW_TYPE_CARD = 1;

application.addEventListener('activitycreate', (e) => {
  const activity = e.activity;
  /** @param {number} dp */
  const px = (dp) => Math.round(dp * activity.density);
  const catalog = buildCatalog();
  const items = catalog.items;
  let productCount = catalog.productCount;

  // 1. Set up RecyclerView with linear/grid layouts
  const list = new RecyclerView(activity);
  list.clipToPadding = false;
  const column = new LinearLayoutManager(activity, 'vertical', false);
  const grid = new GridLayoutManager(activity, 3, 'vertical', false);
  grid.setSpanSizeLookup((pos) => (items[pos]?.viewType === VIEW_TYPE_HEADER ? 3 : 1));
  list.layoutManager = column;
  list.layoutParams = new LinearLayoutParams(LayoutParams.MATCH_PARENT, 0, 1);

  const { status, toggle } = layoutPage(activity, px, list);

  // 2. Create reusable views once per screenful (`onCreateView`) and populate them (`onBindView`)
  /** @type {WeakMap<View, { fill: GradientDrawable | null, number: number }>} */
  const parts = new WeakMap();
  let created = 0;
  const updateStatus = () => { status.text = `${productCount} items, ${created} views created`; };
  updateStatus();

  const adapter = new RecyclerAdapter({
    itemCount: items.length,
    onGetItemViewType(position) {
      return items[position]?.viewType ?? VIEW_TYPE_CARD;
    },
    onCreateView(viewType) {
      const view = new TextView(activity);
      let fill = null;
      if (viewType === VIEW_TYPE_HEADER) {
        view.setPadding(px(12), 0, px(12), 0);
        view.gravity = Gravity.CENTER_VERTICAL;
        view.layoutParams = new LayoutParams(LayoutParams.MATCH_PARENT, px(40));
      } else {
        fill = rounded(Color.WHITE, px(12));
        view.background = fill;
        pressable(view, Color.argb(0x33, 0, 0, 0));
        view.gravity = Gravity.CENTER;
        const lp = new MarginLayoutParams(LayoutParams.MATCH_PARENT, px(72));
        lp.setMargins(px(4), px(4), px(4), px(4));
        view.layoutParams = lp;
        view.addEventListener('click', () => {
          const pos = list.getChildAdapterPosition(view);
          if (pos !== RecyclerView.NO_POSITION && items[pos]) {
            console.log('tapped ' + items[pos].title);
          }
        });
      }
      parts.set(view, { fill, number: ++created });
      updateStatus();
      return view;
    },
    onBindView(view, position) {
      const cell = parts.get(view);
      const item = items[position];
      if (!cell || !item || !(view instanceof TextView)) return;
      if (item.viewType === VIEW_TYPE_HEADER) {
        view.text = item.title;
      } else {
        view.text = item.title + '\nview #' + cell.number;
        if (cell.fill !== null) cell.fill.setColor(item.color);
      }
    },
    onViewRecycled(view) {
      view.foreground = null;
    },
  });
  list.adapter = adapter;

  // 3. Drag reorder, swipe dismissal & list/grid toggle
  let isGrid = false;
  const helper = new ItemTouchHelper({
    dragDirs(rv, view) {
      const pos = rv.getChildAdapterPosition(view);
      if (pos === RecyclerView.NO_POSITION || items[pos]?.viewType !== VIEW_TYPE_CARD) return 0;
      return isGrid
        ? ItemTouchHelper.UP | ItemTouchHelper.DOWN | ItemTouchHelper.LEFT | ItemTouchHelper.RIGHT
        : ItemTouchHelper.UP | ItemTouchHelper.DOWN;
    },
    swipeDirs(rv, view) {
      if (isGrid) return 0;
      const pos = rv.getChildAdapterPosition(view);
      if (pos === RecyclerView.NO_POSITION || items[pos]?.viewType !== VIEW_TYPE_CARD) return 0;
      return ItemTouchHelper.LEFT | ItemTouchHelper.RIGHT;
    },
    onMove(_rv, _src, _target, fromPos, toPos) {
      const [moved] = items.splice(fromPos, 1);
      if (!moved) return false;
      items.splice(toPos, 0, moved);
      adapter.notifyItemMoved(fromPos, toPos);
      return true;
    },
    onSwiped(_view, _direction, position) {
      const removed = items[position];
      if (!removed || removed.viewType !== VIEW_TYPE_CARD) return;
      items.splice(position, 1);
      adapter.itemCount = items.length;
      adapter.notifyItemRemoved(position);
      productCount -= 1;
      console.log('deleted ' + removed.title);
      updateStatus();
    },
  });
  helper.attachToRecyclerView(list);

  toggle.addEventListener('click', () => {
    isGrid = !isGrid;
    list.layoutManager = isGrid ? grid : column;
    toggle.text = isGrid ? 'List' : 'Grid';
  });

  console.log('list example ready');
});

// ---- Sample data & page layout ----
function buildCatalog() {
  const names = ['A', 'B', 'C', 'D', 'E', 'F', 'G', 'H', 'I', 'J'];
  const colors = ['#ffcdd2', '#f8bbd0', '#e1bee7', '#d1c4e9', '#c5cae9',
                  '#bbdefb', '#b2dfdb', '#c8e6c9', '#ffe0b2', '#d7ccc8'].map((c) => Color.parseColor(c));

  /** @type {({ viewType: typeof VIEW_TYPE_HEADER, title: string } | { viewType: typeof VIEW_TYPE_CARD, title: string, color: number })[]} */
  const items = [];
  let productCount = 0;
  for (const group of names) {
    items.push({ viewType: VIEW_TYPE_HEADER, title: 'GROUP ' + group });
    for (let i = 0; i < 20; i++) {
      productCount += 1;
      items.push({ viewType: VIEW_TYPE_CARD, title: 'Item ' + productCount, color: colors[productCount % colors.length] });
    }
  }
  return { items, productCount };
}

/** @param {number} color @param {number} radius */
function rounded(color, radius) {
  const fill = new GradientDrawable();
  fill.setColor(color);
  fill.setCornerRadius(radius);
  return fill;
}

/** @param {View} view @param {number} overlayColor */
function pressable(view, overlayColor) {
  const overlay = new ColorDrawable(overlayColor);
  view.addEventListener('touchstart', () => { view.foreground = overlay; });
  view.addEventListener('touchend', () => { view.foreground = null; });
  view.addEventListener('touchcancel', () => { view.foreground = null; });
}

/** @param {Activity} activity @param {(dp: number) => number} px @param {RecyclerView} list */
function layoutPage(activity, px, list) {
  const status = new TextView(activity);
  const statusLp = new LinearLayoutParams(0, LayoutParams.WRAP_CONTENT, 1);
  statusLp.gravity = Gravity.CENTER_VERTICAL;

  const toggle = new TextView(activity);
  toggle.text = 'Grid';
  toggle.background = rounded(Color.parseColor('#e8f0fe'), px(18));
  pressable(toggle, Color.argb(0x33, 0, 0, 0));
  toggle.setPadding(px(16), px(8), px(16), px(8));
  const toggleLp = new LinearLayoutParams(LayoutParams.WRAP_CONTENT, LayoutParams.WRAP_CONTENT);
  toggleLp.gravity = Gravity.CENTER_VERTICAL;

  const bar = new LinearLayout(activity);
  bar.orientation = 'horizontal';
  bar.setPadding(px(16), 0, px(16), 0);
  bar.addView(status, statusLp);
  bar.addView(toggle, toggleLp);

  const root = new LinearLayout(activity);
  root.orientation = 'vertical';
  root.addView(bar, new LinearLayoutParams(LayoutParams.MATCH_PARENT, LayoutParams.WRAP_CONTENT));
  root.addView(list);
  activity.setContentView(root);

  root.addEventListener('insetschange', (ev) => {
    const bars = ev.insets.getInsets(WindowInsetsType.systemBars());
    const cutout = ev.insets.getInsets(WindowInsetsType.displayCutout());
    const side = Math.max(bars.left, bars.right, cutout.left, cutout.right);
    root.setPadding(side, Math.max(bars.top, cutout.top) + px(8), side, 0);
    list.setPadding(0, 0, 0, Math.max(bars.bottom, cutout.bottom));
  });
  root.requestApplyInsets();
  return { status, toggle };
}
