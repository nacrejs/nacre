# Laying out with layout containers

This guide covers how to place children with three containers: [`LinearLayout`](../api/linear-layout.md) lays them out in a row or a column, [`FrameLayout`](../api/frame-layout.md) stacks them on top of each other, and [`ConstraintLayout`](../api/constraint-layout.md) places them by alignment relationships. How large a child is, how far apart, and which side it sticks to are all written on the child's [`layout`](../api/view/layout.md) and read by the container.

Lengths are in [dp](../api/units.md). For the basic steps of creating views and putting them into an activity, see [Placing views on the screen](views.md).

## Recommended practice

- **Choose the container by the arrangement.** For one after another, use `LinearLayout`; for stacking layers, or placing something in a corner or at the center, use `FrameLayout`; for several views that line up by referring to each other (the name to the right of the avatar, the time below the name), use `ConstraintLayout`, which takes just one level.
- **Use `'wrapContent'` and `'matchParent'` for width and height, and hard-code numbers sparingly.** They adapt to however long the text is and however wide the screen is. Only things with a fixed size, such as icons and avatars, get numbers.
- **Write definite width and height for a plain `View`.** It has no content, and `'wrapContent'` takes up all the space the parent gives.
- **To divide in proportion, use `weight` and write the size along the layout direction as `0`.**
- **When changing a single item, write one field at a time** (`view.layout.width = 64`). Writing the whole `view.layout = { … }` resets fields you didn't write to their defaults.

## A first example

Starting from a blank app: a title bar row at the top of the activity, with the title filling the middle and a button on the right; below it three buttons splitting a row evenly; and, floating at the bottom right, a square that stands in for a floating button.

```js
application.addEventListener('activitycreate', (e) => {
  const activity = e.activity;
  const root = new FrameLayout();

  const column = new LinearLayout();
  column.orientation = 'vertical';

  const bar = new LinearLayout();
  bar.gravity = ['start', 'centerVertical'];
  bar.layout = { width: 'matchParent', height: 56 };
  bar.paddingStart = 16;
  bar.paddingEnd = 16;
  const heading = new TextView();
  heading.text = 'Inbox';
  heading.textSize = 20;
  heading.layout = { width: 0, height: 'wrapContent', weight: 1 };
  const edit = new TextView();
  edit.text = 'Edit';
  bar.addView(heading);
  bar.addView(edit);

  const tabs = new LinearLayout();
  tabs.layout = { width: 'matchParent', height: 48 };
  for (const label of ['All', 'Unread', 'Starred']) {
    const tab = new TextView();
    tab.text = label;
    tab.gravity = ['centerHorizontal', 'centerVertical'];
    tab.layout = { width: 0, height: 'matchParent', weight: 1 };
    tabs.addView(tab);
  }

  column.addView(bar);
  column.addView(tabs);

  const fab = new View();
  fab.layout = { width: 56, height: 56, gravity: ['end', 'bottom'], margin: 16 };
  fab.background = new ColorDrawable('#1e88e5');

  root.addView(column);
  root.addView(fab);
  activity.contentView = root;

  activity.addEventListener('windowinsetschange', () => {
    const insets = activity.windowInsets;
    if (insets === null) return;
    root.paddingTop = insets.systemBars.top;
    root.paddingBottom = insets.systemBars.bottom;
  });
});
```

**Effect**

- Below the status bar is a title bar 56 dp high: "Inbox" on the left filling the middle, "Edit" against the right edge, both vertically centered.
- The row below is 48 dp high, with "All", "Unread", and "Starred" splitting it in thirds, each centered in its own cell.
- At the bottom right, 16 dp from the navigation bar and from the right edge, is a blue square of 56 × 56 dp, stacked on top of the content.

The three levels of containers each do one thing: `root` is a `FrameLayout`, which lets the square stack on top of the content; `column` is a vertical `LinearLayout`, which puts the title bar and that row one above the other; `bar` and `tabs` are horizontal `LinearLayout`s.

To try one of the sections below on its own, first write these lines and then append that section's code after them:

```js
const column = new LinearLayout();
column.orientation = 'vertical';
const row = new LinearLayout();
const icon = new View();
const label = new TextView();
label.text = 'Label';
```

## Setting width and height

Width and height each have several ways to be written:

```js
icon.layout = { width: 24, height: 24 };
label.layout = { width: 'wrapContent', height: 'wrapContent' };
row.layout = { width: 'matchParent', height: 56 };
```

**Effect**: After they are put into an activity, `icon` is 24 × 24 dp; `label` is as large as its text (plus padding); `row` is as wide as the parent's content area and 56 dp high.

| Written as | Meaning |
| --- | --- |
| A number | Exactly this many dp |
| `'wrapContent'` | As large as the content |
| `'matchParent'` | As large as the parent's content area |
| `'matchConstraint'` | Fills the space the constraints leave; only used in a `ConstraintLayout` |
| `null` or not written | Use the parent's default |

The default when not written depends on the parent: in a vertical `LinearLayout`, as wide as it is and as high as the content; in a horizontal `LinearLayout` and in a `ConstraintLayout`, as large as the content; in a `FrameLayout`, filling it.

A plain `View` has no content, and `'wrapContent'` takes up all the space the parent can give (measured on a Pixel 6), so write definite numbers for it.

To make it at least some size, write [`minimumWidth`](../api/view/minimumwidth.md) and [`minimumHeight`](../api/view/minimumheight.md).

## Separating from neighbors

```js
icon.layout.margin = { end: 12 };
label.layout.margin = 8;
```

**Effect**: `icon` has 12 dp left on its right (in left-to-right languages); `label` has 8 dp on all four sides.

Margin (`margin`) is the blank space outside a view, and padding (`paddingTop` and the like) is the blank space inside a view, between its edge and its content. The background is drawn across the whole view, so the padding ring has the background and the margin ring doesn't.

## Laying out in a row or a column

```js
row.addView(icon);
row.addView(label);
column.addView(row);
```

**Effect**: In `row`, `icon` and `label` are laid out from left to right in a row; the children in `column` are laid out from top to bottom in a column.

[`orientation`](../api/linear-layout/orientation.md) is `'horizontal'` (a row) by default, and writing `'vertical'` makes it a column. Children are laid out in the order of [`children`](../api/view-group/children.md).

## Splitting a row in proportion

```js
const a = new View();
const b = new View();
const c = new View();
a.layout = { width: 0, height: 48, weight: 1 };
b.layout = { width: 0, height: 48, weight: 2 };
c.layout = { width: 48, height: 48 };
const strip = new LinearLayout();
strip.layout = { width: 240, height: 48 };
strip.addView(a);
strip.addView(b);
strip.addView(c);
```

**Effect**: After they are put into an activity, `a` is 64 dp wide, `b` is 128 dp wide, and `c` is 48 dp wide (measured).

`LinearLayout` first lays out the children that have their own size, and divides the remaining space in proportion to [`weight`](../api/view/layout.md#weight). Writing `0` as the size along the layout direction makes the division purely proportional.

The total number of shares defaults to the `weight` values added up; to leave some empty, write [`weightSum`](../api/linear-layout/weightsum.md): with `weightSum = 4`, a child with `weight` 1 takes a quarter, and the rest is left empty.

## Pushing children to the right or centering them

There are two `gravity`s in a `LinearLayout`, covering different directions:

```js
row.layout = { width: 'matchParent', height: 56 };
row.gravity = ['end', 'centerVertical'];
row.addView(label);
column.addView(icon);
icon.layout = { width: 24, height: 24, gravity: ['centerHorizontal'] };
```

**Effect**: The children in `row` are pushed together to the right and vertically centered; `icon` in `column` is horizontally centered.

- The container's [`gravity`](../api/linear-layout/gravity.md) decides which side the children stick to as a whole. Along the layout direction (left and right in a row, up and down in a column) only it can decide: the children are laid out one against another and can only move as a whole. Measured: writing `['end']` in a row puts the children at the far right.
- A child's [`layout.gravity`](../api/view/layout.md#gravity) decides which side it sticks to itself in the other direction: writing `['end']` in a column sticks to the right (measured), and writing `['bottom']` in a row sticks to the bottom (measured).

Horizontally write `'start'` and `'end'`, which follow the writing direction: in left-to-right languages `'end'` is the right. To center in both directions, write `['centerHorizontal', 'centerVertical']`.

## Stacking views and placing them in corners

```js
const stage = new FrameLayout();
stage.layout = { width: 'matchParent', height: 200 };
const photo = new View();
photo.background = new ColorDrawable('#cfd8dc');
const tag = new TextView();
tag.text = 'New';
tag.layout = { width: 'wrapContent', height: 'wrapContent', gravity: ['end', 'top'], margin: 8 };
const center = new TextView();
center.text = 'Loading';
center.layout = { width: 'wrapContent', height: 'wrapContent', gravity: ['centerHorizontal', 'centerVertical'] };
stage.addView(photo);
stage.addView(tag);
stage.addView(center);
```

**Effect**: After they are put into an activity, `photo` has no width or height written and fills the area of `stage`, 200 dp high; "New" is stacked at its top-right corner, 8 dp from the edges; "Loading" is at the exact center.

- In a `FrameLayout` each child is placed independently, sticking to a side according to its own `layout.gravity`, which works in both directions. Without `gravity` it is at the top-left.
- A child added later is drawn on top.
- A child that doesn't write width and height fills the `FrameLayout`.

## Placing by alignment

```js
const card = new ConstraintLayout();
card.layout = { width: 'matchParent', height: 'wrapContent' };
const avatar = new View();
avatar.background = new ColorDrawable('#90caf9');
avatar.layout = { width: 48, height: 48, margin: 16, constraints: { start: 'parent', top: 'parent' } };
const name = new TextView();
name.text = 'Alex';
name.layout = {
  width: 'matchConstraint',
  margin: { start: 12, end: 16 },
  constraints: { start: { to: avatar, edge: 'end' }, end: 'parent', top: avatar },
};
const time = new TextView();
time.text = 'Yesterday';
time.layout = {
  margin: { top: 4 },
  constraints: { start: { to: name, edge: 'start' }, top: { to: name, edge: 'bottom' } },
};
card.addView(avatar);
card.addView(name);
card.addView(time);
```

**Effect**: After they are put into an activity, at the top-left is a 48 dp avatar, 16 dp from the edges; "Alex" starts 12 dp to the right of the avatar and stretches to 16 dp from the card's right edge, with its top edge aligned to the avatar; "Yesterday" is 4 dp below "Alex", with its left edge aligned to "Alex".

In [`layout.constraints`](../api/view/layout.md#constraints) each child writes "which of my edges aligns to which edge of whom":

- `start: 'parent'`: the start edge aligns to the container's start edge.
- `top: avatar`: the top edge aligns to `avatar`'s top edge.
- `start: { to: avatar, edge: 'end' }`: the start edge sticks to `avatar`'s end edge, which places it after `avatar`.
- `'matchConstraint'`: fills the space between the two alignment targets.

When both edges in one direction are aligned, the view is centered; use `horizontalBias` and `verticalBias` (0–1) to change which side it leans toward. For all the ways to write it, see [`ConstraintLayout`](../api/constraint-layout.md#constraints).

## Two views together, centered as a whole

Two views that align head to tail with each other, with the two ends aligned to the container, form a **chain**. Writing `horizontalChainStyle: 'packed'` on the first view makes them sit together, centered as a whole:

```js
const actions = new ConstraintLayout();
actions.layout = { width: 'matchParent', height: 64 };
const no = new View();
const yes = new View();
no.layout = {
  width: 48,
  height: 16,
  constraints: { start: 'parent', end: { to: yes, edge: 'start' }, bottom: 'parent', horizontalChainStyle: 'packed' },
};
yes.layout = {
  width: 48,
  height: 16,
  constraints: { start: { to: no, edge: 'end' }, end: 'parent', bottom: 'parent' },
};
actions.addView(no);
actions.addView(yes);
```

**Effect**: After they are put into an activity, the two views 48 dp wide sit together, horizontally centered as a whole, against the bottom edge (measured).

The two views refer to each other, so create both first and then write the constraints.

## Setting the height by ratio

```js
const thumb = new View();
thumb.layout = {
  width: 64,
  height: 'matchConstraint',
  constraints: { start: 'parent', top: 'parent', bottom: 'parent', dimensionRatio: '2:1' },
};
```

**Effect**: After `thumb` is put into a `ConstraintLayout`, it is 64 dp wide, and its height computed by 2:1 is 32 dp (measured).

When one of the width and height is written `'matchConstraint'` and `dimensionRatio` is written `'width:height'`, it is computed from the other by the ratio.

## After you change layout

While a view is in an activity, writing any item of `layout` takes effect right away: the system lays out again, and views whose position or size changed dispatch [`layoutchange`](../api/view/layoutchange-event.md).

```js
icon.layout = { width: 24, height: 24 };
icon.addEventListener('layoutchange', () => {
  const f = icon.frame;
  if (f === null) return;
  console.log(f.width);
});
icon.layout.width = 32;
```

**Effect**: After `icon` is put into an activity and laid out, the console prints `32`. After that, each time the width is changed, the new width is printed after layout.

- To change only one item: `view.layout.width = 32`, or `Object.assign(view.layout, { width: 32, weight: 1 })`; other fields don't change.
- Margin and constraints read back as whole frozen objects; to change one item, spread and write it back: `view.layout.margin = { ...view.layout.margin, top: 4 }`.
- When something is written wrong (a misspelled name, a wrong type), the whole assignment has no effect; see [`layout`](../api/view/layout.md#invalid-values).

## After changing the parent

When a view moves under a different kind of container, `layout` goes with it:

- The fields that were written carry over, and the new container reads the ones it knows: `weight` has no effect in a `FrameLayout` and takes effect after the view moves into a `LinearLayout` (measured).
- Width and height that were never written are replaced by the new container's defaults.

So the same view can be put into different containers in turn without rewriting `layout`.

## When the user changes the display size

When the user changes "Display size" in the system settings, the number of pixels per dp changes. The dp written in `layout` don't change, and the runtime hands them to the system again with the new density; the laid-out `frame` is still the same number of dp (measured). Your code doesn't need to handle it.

## See also

- [`View`: `layout`](../api/view/layout.md): all fields, defaults, and the errors for invalid values
- [`LinearLayout`](../api/linear-layout.md), [`FrameLayout`](../api/frame-layout.md), [`ConstraintLayout`](../api/constraint-layout.md)
- [`View`: `frame`](../api/view/frame.md), [`layoutchange`](../api/view/layoutchange-event.md): read the laid-out position and size
- [Placing views on the screen](views.md)
- [Avoiding the system bars and the cutout](window-insets.md)
