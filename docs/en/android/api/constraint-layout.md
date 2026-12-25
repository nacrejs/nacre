---
type: reference
native: androidx.constraintlayout.widget.ConstraintLayout
status: partial
---

# `ConstraintLayout`

**`ConstraintLayout`** is a container that places its children by constraints: each child says "which of my edges aligns with which edge of whom", and the target of the alignment is the container itself or another child in the same container. Constraints are written on a child's [`layout.constraints`](view/layout.md#constraints).

Use it for arrangements where views refer to each other, such as the avatar, name, time, and button in a card lining up with one another; one level is enough, with no need to nest several `LinearLayout`s.

It comes from AndroidX's `androidx.constraintlayout` library, which the generated project already includes; you don't need to install it separately.

**Inheritance**: `EventTarget` → [`View`](view.md) → [`ViewGroup`](view-group.md) → `ConstraintLayout`

To learn how to place a card or a row of buttons with constraints, see the guide [Laying out with layout containers](../guides/layouts.md).

## Constructor

[`ConstraintLayout()`](constraint-layout/constructor.md)

Creates a free, empty `ConstraintLayout`.

## Instance properties

It also inherits the properties of [`ViewGroup`](view-group.md) and [`View`](view.md): [`children`](view-group/children.md), [`clipChildren`](view-group/clipchildren.md), [`clipToPadding`](view-group/cliptopadding.md), and `View`'s [`layout`](view/layout.md), the four paddings, [`background`](view/background.md), and so on.

The following four only take effect when the `ConstraintLayout`'s own width or height is `'wrapContent'`:

| Property | Description |
| --- | --- |
| [`minWidth`](constraint-layout/minwidth.md) | Minimum width |
| [`minHeight`](constraint-layout/minheight.md) | Minimum height |
| [`maxWidth`](constraint-layout/maxwidth.md) | Maximum width; `null` means no limit |
| [`maxHeight`](constraint-layout/maxheight.md) | Maximum height; `null` means no limit |

## Instance methods

It has no methods of its own. It inherits [`addView()`](view-group/addview.md), [`removeView()`](view-group/removeview.md), and [`removeAllViews()`](view-group/removeallviews.md) from [`ViewGroup`](view-group.md), and the methods of [`View`](view.md).

## Events

It has no events of its own. It inherits the [events](view.md#events) of `View`.

## How children are placed

`ConstraintLayout` reads `width`, `height`, `margin`, and `constraints` from a child's [`layout`](view/layout.md); it doesn't read `weight` or `gravity`.

- When a child doesn't write a width and height, it is `'wrapContent'` × `'wrapContent'`.
- When the width or height is written as `'matchConstraint'`, the constraints decide: it fills the space between the two alignment targets. This value only has meaning in a `ConstraintLayout`; in other containers it is treated as not written.
- A child that writes no constraints is placed at the top-left corner.

## Constraints

`constraints` is an object, and all the members below can be left out. For all members, their defaults, and the errors thrown for invalid values, see [`View`: `layout`](view/layout.md#constraints).

### Aligning an edge

The five members `start`, `end`, `top`, `bottom`, and `baseline` each handle one edge, and the value is what that edge aligns to:

| Written as | Meaning |
| --- | --- |
| `'parent'` | Aligns with the same edge of the container |
| A view | Aligns with the same edge of that view |
| `{ to, edge }` | Aligns with the `edge` edge of `to` (a view or `'parent'`) |
| `null` | Doesn't align (the default) |

`start: { to: avatar, edge: 'end' }` reads as "my start edge sticks to `avatar`'s end edge", which places it after `avatar`. `edge` can only be an edge in the same direction: for `start` and `end`, write `'start'` or `'end'`; for `top` and `bottom`, write `'top'` or `'bottom'`; for `baseline`, write `'baseline'`, `'top'`, or `'bottom'`.

`layout.margin` is counted in: `start: 'parent'` plus `margin: { start: 16 }` is 16 dp from the container's start edge.

The target of an alignment must be a child of the same `ConstraintLayout`. When it isn't in it, that constraint has no effect and no error is thrown; if the target is added later, it takes effect at the next layout.

### Aligned on both sides: centering and bias

When both edges in one direction are aligned (`start` and `end`, or `top` and `bottom`):

- When the width or height is a concrete dp value or `'wrapContent'`, the view is centered between the two targets. `horizontalBias` and `verticalBias` (0–1, default 0.5) change which side it leans toward: 0 sticks to the start (top) target, 1 sticks to the end (bottom) target.
- When the width or height is `'matchConstraint'`, it fills the space between the two targets. `widthPercent` and `heightPercent` change it to a fraction of the container's width or height; `minWidth`, `maxWidth`, `minHeight`, and `maxHeight` limit its size.
- When the width or height is `'wrapContent'` and the content is larger than the space between the two targets, the view keeps the content's size, is centered, and extends beyond the two targets. Write `constrainedWidth: true` (or `constrainedHeight`) to clamp it between the two targets.

### Chains

When several views align head to tail in one direction (A's `end` to B's `start`, and B's `start` to A's `end`), and the two ends align to the container, they form a chain, and the whole chain divides the space in that direction together. The style is written on the first view of the chain (`horizontalChainStyle`, `verticalChainStyle`):

| Style | Effect |
| --- | --- |
| `'spread'` (default) | The views are spread out evenly |
| `'spreadInside'` | Spread out evenly, with the views at the two ends against the two ends |
| `'packed'` | The views sit together, centered as a whole |

Views in the chain whose width is `'matchConstraint'` divide the space by `horizontalWeight` (for a vertical chain, the height and `verticalWeight`).

### Sizing by ratio

`dimensionRatio` is written as `'width:height'` (`'16:9'`, `'2:1'`), or as a single ratio value (`'0.5'`). When one of the width and height is `'matchConstraint'`, it is computed from the other by the ratio. When both are `'matchConstraint'`, put `'W,'` or `'H,'` in front to say which one is computed: `'H,16:9'` computes the height from the width.

### Placing around a view

`circle: { to, radius, angle }` places the view's center in some direction from the center of `to`: `radius` is the distance (dp), and `angle` is the angle (degrees, 0 pointing straight up, increasing clockwise).

### Others

| Member | Effect |
| --- | --- |
| `goneMargin` | The margin an edge uses instead when the view that edge aligns to has [`visibility`](view/visibility.md) `'gone'` |
| `baselineMargin` | The margin used for baseline alignment |
| `wrapBehaviorInParent` | Whether this view counts when the container is `'wrapContent'` and works out its own size |

## Examples

### Positions that several constraints lay out to

The container is 320 × 160 dp.

```js
const cl = new ConstraintLayout();
cl.layout = { width: 320, height: 160 };

const topLeft = new View();
topLeft.layout = { width: 80, height: 48, margin: { start: 8, top: 8 }, constraints: { start: 'parent', top: 'parent' } };

const center = new View();
center.layout = { width: 80, height: 48, constraints: { start: 'parent', end: 'parent', top: 'parent', bottom: 'parent' } };

const fill = new View();
fill.layout = {
  width: 'matchConstraint',
  height: 16,
  constraints: { start: { to: topLeft, edge: 'end' }, end: 'parent', top: { to: topLeft, edge: 'bottom' } },
};

const biased = new View();
biased.layout = { width: 96, height: 48, constraints: { start: 'parent', end: 'parent', bottom: 'parent', horizontalBias: 0.25 } };

cl.addView(topLeft);
cl.addView(center);
cl.addView(fill);
cl.addView(biased);
```

**Effect**: After `cl` is put into an activity and laid out, the [`frame`](view/frame.md) of each view (x, y, width, height, in dp) is:

| View | frame | Why |
| --- | --- | --- |
| `topLeft` | 8, 8, 80, 48 | Sticks to the container's top-left, plus margin |
| `center` | 120, 56, 80, 48 | All four edges align to the container, so it is centered |
| `fill` | 88, 56, 232, 16 | Starts at `topLeft`'s bottom-right corner, and its width fills to the container's right edge |
| `biased` | 56, 112, 96, 48 | Both left and right align to the container, with bias 0.25; sticks to the bottom edge |

### Two buttons together, centered as a whole

```js
const bar = new ConstraintLayout();
bar.layout = { width: 'matchParent', height: 64 };
const cancel = new TextView();
const ok = new TextView();
cancel.text = 'Cancel';
ok.text = 'OK';
cancel.layout = {
  margin: { end: 8 },
  constraints: {
    start: 'parent',
    end: { to: ok, edge: 'start' },
    top: 'parent',
    bottom: 'parent',
    horizontalChainStyle: 'packed',
  },
};
ok.layout = {
  constraints: { start: { to: cancel, edge: 'end' }, end: 'parent', top: 'parent', bottom: 'parent' },
};
bar.addView(cancel);
bar.addView(ok);
```

**Effect**: After `bar` is put into an activity, "Cancel" and "OK" sit together with 8 dp between them, and the two labels as a whole are centered both horizontally and vertically in this row. The two views refer to each other, so create both first and then write the constraints.

### Height computed by ratio

```js
const card = new ConstraintLayout();
card.layout = { width: 320, height: 160 };
const thumb = new View();
thumb.layout = {
  width: 64,
  height: 'matchConstraint',
  constraints: { start: 'parent', top: 'parent', bottom: 'parent', dimensionRatio: '2:1' },
};
card.addView(thumb);
```

**Effect**: `thumb` is 64 dp wide, and its height computed by 2:1 is 32 dp; its top and bottom both align to the container, so it is vertically centered in the container 160 dp high. After layout, `thumb.frame` is 0, 64, 64, 32.

## Corresponding Android API

| Java (`ConstraintLayout.LayoutParams`) | JS (`layout.constraints`) |
| --- | --- |
| `startToStart = PARENT_ID` | `start: 'parent'` |
| `startToEnd = avatar.getId()` | `start: { to: avatar, edge: 'end' }` |
| `topToTop = avatar.getId()` | `top: avatar` |
| `baselineToBaseline = title.getId()` | `baseline: title` |
| `horizontalBias = 0.25f` | `horizontalBias: 0.25` |
| `horizontalChainStyle = CHAIN_PACKED` | `horizontalChainStyle: 'packed'` |
| `width = MATCH_CONSTRAINT` (0) | `width: 'matchConstraint'` (written on `layout`) |
| `matchConstraintPercentWidth = 0.5f` | `widthPercent: 0.5` |
| `matchConstraintMaxWidth = …` | `maxWidth: …` (dp) |
| `circleConstraint`, `circleRadius`, `circleAngle` | `circle: { to, radius, angle }` |
| `goneTopMargin` and so on | `goneMargin: { top, … }` |

- Constraints take views directly, not ids; no value is `null`, not `UNSET`.

## See also

- [`View`: `layout`](view/layout.md#constraints): all members of `constraints` and the errors for invalid values
- [Laying out with layout containers](../guides/layouts.md)
- [`LinearLayout`](linear-layout.md), [`FrameLayout`](frame-layout.md): the other two containers
