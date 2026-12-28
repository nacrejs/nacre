# Arranging views with layout containers

This guide shows how to arrange child views using Android's three main layout containers: [`LinearLayout`](../api/linear-layout.md) for rows and columns, [`FrameLayout`](../api/frame-layout.md) for stacking and edge/corner alignment, and [`ConstraintLayout`](../api/constraint-layout.md) for relative edge constraints. Sizing, margins, weights, and alignment live on [`LayoutParams`](../api/layout-params.md) subclasses.

All lengths and margins are in native physical pixels (`px`). See [Placing views on screen](views.md) for view creation and mounting basics.

## Recommended practices

- **Pick the container to match the layout.** Use `LinearLayout` for sequential stacks, `FrameLayout` for overlays or corner placement, and `ConstraintLayout` for sibling-relative positioning.
- **Prefer `LayoutParams.WRAP_CONTENT` and `LayoutParams.MATCH_PARENT`.** Use fixed `px` values for icons, avatars, or explicit spacers.
- **Match each container with its params subclass.** Use [`LinearLayoutParams`](../api/linear-layout-params.md) for `LinearLayout`, [`FrameLayoutParams`](../api/frame-layout-params.md) for `FrameLayout`, and [`ConstraintLayoutParams`](../api/constraint-layout-params.md) for `ConstraintLayout`.
- **Use `0` on the primary axis with `weight`** to distribute remaining space proportionally in `LinearLayout`.
- **Assign IDs with `View.generateViewId()`** before referencing siblings in `ConstraintLayout`, and call `lp.validate()` when building constraints.

## A first example

Starting from a blank app: a horizontal top bar (stretching title + right action), three evenly split tabs below it, and a floating blue square anchored to the bottom-end corner.

```js
application.addEventListener('activitycreate', (e) => {
  const activity = e.activity;
  const toPx = (v) => Math.round(v * activity.density);

  const root = new FrameLayout(activity);

  const column = new LinearLayout(activity);
  column.orientation = 'vertical';

  const bar = new LinearLayout(activity);
  bar.orientation = 'horizontal';
  bar.setPadding(toPx(16), 0, toPx(16), 0);

  const heading = new TextView(activity);
  heading.text = 'Inbox';
  heading.setTextSize(0, toPx(20));
  const headingLp = new LinearLayoutParams(0, LayoutParams.WRAP_CONTENT, 1);
  headingLp.gravity = Gravity.CENTER_VERTICAL;

  const edit = new TextView(activity);
  edit.text = 'Edit';
  const editLp = new LinearLayoutParams(LayoutParams.WRAP_CONTENT, LayoutParams.WRAP_CONTENT);
  editLp.gravity = Gravity.CENTER_VERTICAL;

  bar.addView(heading, headingLp);
  bar.addView(edit, editLp);

  const tabs = new LinearLayout(activity);
  tabs.orientation = 'horizontal';
  for (const label of ['All', 'Unread', 'Starred']) {
    const tab = new TextView(activity);
    tab.text = label;
    tab.gravity = Gravity.CENTER;
    tabs.addView(tab, new LinearLayoutParams(0, LayoutParams.MATCH_PARENT, 1));
  }

  column.addView(bar, new LinearLayoutParams(LayoutParams.MATCH_PARENT, toPx(56)));
  column.addView(tabs, new LinearLayoutParams(LayoutParams.MATCH_PARENT, toPx(48)));

  const fab = new View(activity);
  fab.background = new ColorDrawable(0xff1e88e5 | 0);
  const fabLp = new FrameLayoutParams(toPx(56), toPx(56), Gravity.END | Gravity.BOTTOM);
  fabLp.setMargins(toPx(16), toPx(16), toPx(16), toPx(16));

  root.addView(column, new FrameLayoutParams(LayoutParams.MATCH_PARENT, LayoutParams.MATCH_PARENT));
  root.addView(fab, fabLp);

  root.addEventListener('insetschange', (ev) => {
    const bars = ev.insets.getInsets(WindowInsetsType.systemBars());
    root.setPadding(0, bars.top, 0, bars.bottom);
  });

  activity.setContentView(root);
});
```

**Effect**

- At the top is a full-width bar with the title filling the middle and the action at the end.
- Below it, three tabs split the horizontal width equally.
- A blue square floats in the bottom-end corner with outer margins.

## Sizing children

[`LayoutParams`](../api/layout-params.md) specifies width and height:

```js
const iconLp = new LinearLayoutParams(64, 64);
const labelLp = new LinearLayoutParams(LayoutParams.WRAP_CONTENT, LayoutParams.WRAP_CONTENT);
const rowLp = new LinearLayoutParams(LayoutParams.MATCH_PARENT, 140);
```

| Value | Meaning |
| --- | --- |
| Positive integer | Exact size in native pixels (`px`) |
| `LayoutParams.WRAP_CONTENT` (`-2`) | Wrap the child's measured content |
| `LayoutParams.MATCH_PARENT` (`-1`) | Fill available space in the parent |
| `0` (with `weight` or `ConstraintLayout`) | Computed from flex weight or opposing constraints |

Use `minimumWidth` and `minimumHeight` (`px`) on a view to enforce lower bounds.

## Spacing with margins

Set outer spacing (`px`) on [`MarginLayoutParams`](../api/margin-layout-params.md) or its subclasses:

```js
const lp = new LinearLayoutParams(LayoutParams.WRAP_CONTENT, LayoutParams.WRAP_CONTENT);
lp.setMargins(16, 12, 16, 12);
lp.rightMargin = 24;
```

- Margins add space outside the view bounds; `setPadding()` adds space inside the bounds.

## Rows and columns

[`LinearLayout`](../api/linear-layout.md) defaults to `'horizontal'` and switches to a column with `'vertical'`:

```js
const column = new LinearLayout(activity);
column.orientation = 'vertical';

const row = new LinearLayout(activity);
row.orientation = 'horizontal';
```

- Writing an invalid string logs a warning and leaves `orientation` unchanged.

## Dividing space by weight

Pass `weight` as the third argument to [`LinearLayoutParams`](../api/linear-layout-params.md) or assign `lp.weight`:

```js
const strip = new LinearLayout(activity);
strip.orientation = 'horizontal';

const a = new View(activity);
const b = new View(activity);
const c = new View(activity);

strip.addView(a, new LinearLayoutParams(0, 120, 1));
strip.addView(b, new LinearLayoutParams(0, 120, 2));
strip.addView(c, new LinearLayoutParams(120, 120, 0));
```

- `c` takes `120 px` first; the remaining width is split `1 : 2` between `a` and `b`.

## Aligning children with Gravity

Set cross-axis alignment on [`LinearLayoutParams.gravity`](../api/linear-layout-params.md) using [`Gravity`](../api/gravity.md) flags:

```js
const iconLp = new LinearLayoutParams(64, 64);
iconLp.gravity = Gravity.CENTER_HORIZONTAL;
column.addView(icon, iconLp);

const btnLp = new LinearLayoutParams(LayoutParams.WRAP_CONTENT, LayoutParams.WRAP_CONTENT);
btnLp.gravity = Gravity.BOTTOM;
row.addView(btn, btnLp);
```

## Stacking and corner placement

[`FrameLayout`](../api/frame-layout.md) layers children from back to front and positions each with [`FrameLayoutParams`](../api/frame-layout-params.md):

```js
const stage = new FrameLayout(activity);
const backdrop = new View(activity);
backdrop.background = new ColorDrawable(0xffcfd8dc | 0);
stage.addView(backdrop, new FrameLayoutParams(LayoutParams.MATCH_PARENT, LayoutParams.MATCH_PARENT));

const tag = new TextView(activity);
tag.text = 'New';
const tagLp = new FrameLayoutParams(
  LayoutParams.WRAP_CONTENT,
  LayoutParams.WRAP_CONTENT,
  Gravity.END | Gravity.TOP,
);
tagLp.setMargins(16, 16, 16, 16);
stage.addView(tag, tagLp);

const center = new TextView(activity);
center.text = 'Loading';
stage.addView(center, new FrameLayoutParams(
  LayoutParams.WRAP_CONTENT,
  LayoutParams.WRAP_CONTENT,
  Gravity.CENTER,
));
```

- Set `stage.measureAllChildren = true` to include `'gone'` children when measuring the container.

## Relative constraints

[`ConstraintLayout`](../api/constraint-layout.md) connects edges using view IDs and [`ConstraintLayoutParams`](../api/constraint-layout-params.md):

```js
const cl = new ConstraintLayout(activity);
const idA = View.generateViewId();
const idB = View.generateViewId();

const avatar = new View(activity);
avatar.id = idA;
avatar.background = new ColorDrawable(0xff90caf9 | 0);
const lpA = new ConstraintLayoutParams(120, 120);
lpA.setMargins(32, 32, 32, 32);
lpA.topToTop = ConstraintLayoutParams.PARENT_ID;
lpA.startToStart = ConstraintLayoutParams.PARENT_ID;
cl.addView(avatar, lpA);

const name = new TextView(activity);
name.id = idB;
name.text = 'Alex';
const lpB = new ConstraintLayoutParams(0, LayoutParams.WRAP_CONTENT);
lpB.setMargins(24, 0, 32, 0);
lpB.startToEnd = idA;
lpB.endToEnd = ConstraintLayoutParams.PARENT_ID;
lpB.topToTop = idA;
lpB.horizontalBias = 0;
lpB.validate();
cl.addView(name, lpB);

const time = new TextView(activity);
time.text = 'Yesterday';
const lpC = new ConstraintLayoutParams(LayoutParams.WRAP_CONTENT, LayoutParams.WRAP_CONTENT);
lpC.topToBottom = idB;
lpC.startToStart = idB;
cl.addView(time, lpC);
```

- Reference the parent container with `ConstraintLayoutParams.PARENT_ID`.
- Constraining both opposing edges with dimension `0` (`ConstraintLayoutParams.MATCH_CONSTRAINT`) fills the span, optionally constrained by `dimensionRatio = '16:9'`.

## Packing views together in a chain

Link two views end-to-start, constrain the chain ends to the parent, and set `horizontalChainStyle = ConstraintLayoutParams.CHAIN_PACKED` on the chain head:

```js
const noBtn = new TextView(activity);
noBtn.id = View.generateViewId();
noBtn.text = 'Cancel';

const yesBtn = new TextView(activity);
yesBtn.id = View.generateViewId();
yesBtn.text = 'OK';

const noLp = new ConstraintLayoutParams(LayoutParams.WRAP_CONTENT, LayoutParams.WRAP_CONTENT);
noLp.startToStart = ConstraintLayoutParams.PARENT_ID;
noLp.endToStart = yesBtn.id;
noLp.bottomToBottom = ConstraintLayoutParams.PARENT_ID;
noLp.horizontalChainStyle = ConstraintLayoutParams.CHAIN_PACKED;

const yesLp = new ConstraintLayoutParams(LayoutParams.WRAP_CONTENT, LayoutParams.WRAP_CONTENT);
yesLp.startToEnd = noBtn.id;
yesLp.endToEnd = ConstraintLayoutParams.PARENT_ID;
yesLp.bottomToBottom = ConstraintLayoutParams.PARENT_ID;

cl.addView(noBtn, noLp);
cl.addView(yesBtn, yesLp);
```

## Updating layout parameters

```js
const lp = /** @type {LinearLayoutParams} */ (icon.layoutParams);
lp.width = 96;
icon.layoutParams = lp;
```

- Reassigning `icon.layoutParams` (or calling `icon.requestLayout()`) schedules a fresh layout pass.

## See also

- [`LinearLayout`](../api/linear-layout.md) and [`LinearLayoutParams`](../api/linear-layout-params.md)
- [`FrameLayout`](../api/frame-layout.md) and [`FrameLayoutParams`](../api/frame-layout-params.md)
- [`ConstraintLayout`](../api/constraint-layout.md) and [`ConstraintLayoutParams`](../api/constraint-layout-params.md)
- [`Gravity`](../api/gravity.md)
