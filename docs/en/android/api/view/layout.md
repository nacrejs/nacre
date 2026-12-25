---
type: reference
native: "android.view.View#setLayoutParams"
---

# `View`: `layout` property

The **`layout`** property describes how the view is placed in its parent: how wide and high it is, its margin, how many shares of the remaining space it takes in a `LinearLayout`, which side it aligns to, and what it aligns with in a `ConstraintLayout`. It is written on the child view and read by the parent.

## Value

The forms for reading and writing differ:

- **Read**: you get an object (called `ViewLayout` in the type definitions) with six fields, `width`, `height`, `margin`, `weight`, `gravity`, and `constraints`, each of which can be read and written individually. Each view has its own, and no matter how many times you read, it is the same object, and what you read and write is the view's current value.
- **Write**: give a plain object containing these six fields, which replaces the whole thing. Fields you leave out go back to their defaults. Writing `null` sends everything back to the defaults. Writing another view's `layout` copies its current value, and afterward the two views change independently.

Other points:

- Readable: yes.
- Writable: yes. It can be written while the view is free.
- To change only a few fields, write them one by one, or use `Object.assign(view.layout, { … })`; fields not mentioned don't change.
- When the view is in an activity, writing the whole `layout` or one of its fields takes effect right away: the system lays out again, and views whose position or size changed dispatch [`layoutchange`](layoutchange-event.md).
- All lengths are in [dp](../units.md). When handed to the system they are converted to pixels by the activity's density; when the density changes the runtime sets them again, the dp numbers you read back don't change, and the laid-out [`frame`](frame.md) is still the same number of dp.
- An activity's [`contentView`](../activity/contentview.md) has no parent, and its `layout` has no effect: it always fills the whole activity.

### Which fields a parent reads

| Field | Default | Read by |
| --- | --- | --- |
| `width`, `height` | `null` | All parents |
| `margin` | `0` on all four sides | All parents |
| `weight` | `0` | [`LinearLayout`](../linear-layout.md) |
| `gravity` | `null` | [`LinearLayout`](../linear-layout.md), [`FrameLayout`](../frame-layout.md) |
| `constraints` | No constraints | [`ConstraintLayout`](../constraint-layout.md) |

Fields a parent doesn't read are kept all the same, with no error. When a view is moved under a parent that does read them, they take effect: `weight` has no effect in a `FrameLayout`, and after the same view is moved into a `LinearLayout` the space is divided by `weight`. Each time a view is put into a parent, it is placed again by the new parent's rules.

### `width` and `height`

Width and height. Values:

| Value | Effect |
| --- | --- |
| A number | Exactly this many dp. 0 or greater, can be fractional |
| `'wrapContent'` | As large as the content: the length of the text, or the size the children lay out to, plus padding |
| `'matchParent'` | As large as the parent's content area (the parent's size minus its padding and the view's own margin) |
| `'matchConstraint'` | Fills the space the constraints leave; only meaningful in a `ConstraintLayout`; under other parents it is treated as `null` |
| `null` | Use the parent's default, see the table below |

| Parent | Width × height when `null` |
| --- | --- |
| A vertical `LinearLayout` | `'matchParent'` × `'wrapContent'` |
| A horizontal `LinearLayout` | `'wrapContent'` × `'wrapContent'` |
| `FrameLayout` | `'matchParent'` × `'matchParent'` |
| `ConstraintLayout` | `'wrapContent'` × `'wrapContent'` |

- After a `LinearLayout`'s [`orientation`](../linear-layout/orientation.md) changes, children whose width and height are `null` switch to the defaults of the new direction.
- A plain [`View`](../view.md) has no content. When its width and height are `'wrapContent'` (including when not written and the parent's default is `'wrapContent'`), it lays out as large as the largest size the parent can give, not 0. Write a plain `View`'s width and height as definite dp values.
- A string of digits is handled as a number: `'24'` gives 24.

### `margin`

Margin: the distance left between the view's four edges and the parent's content area or the neighboring sibling views.

- Write a number: the same on all four sides.
- Write `{ top, bottom, start, end }`: sides not written are 0. Start and end follow the writing direction; in left-to-right languages start is the left; see [Units](../units.md#left-and-right-versus-start-and-end).
- Write `null`: all four sides are 0.
- Each side is in dp, can be fractional, and can be negative.
- What you read back is always a frozen `{ top, bottom, start, end }` with all four sides. When it hasn't been changed, two reads give the same object.
- The object you read back can't be changed: `view.layout.margin.top = 4` throws `TypeError`. To change only one side, write the whole thing back: `view.layout.margin = { ...view.layout.margin, top: 4 }`.

### `weight`

The number of shares of the remaining space it takes in a [`LinearLayout`](../linear-layout.md). A number 0 or greater, default 0.

`LinearLayout` first lays out the children at their own sizes, then divides the remaining space among the children whose `weight` is greater than 0, in proportion to `weight`. To make several children split a whole row in proportion, write their size along the layout direction as `0` and write the proportions as `weight`:

In a horizontal `LinearLayout` 240 dp wide, two children write `width: 0` with `weight` of 1 and 2, and a third writes `width: 48`; they lay out to 64 dp, 128 dp, and 48 dp. The total number of shares can also be set by the parent; see [`weightSum`](../linear-layout/weightsum.md).

### `gravity`

Which side the view sticks to in a [`LinearLayout`](../linear-layout.md) or [`FrameLayout`](../frame-layout.md). An array of strings with at most one name per direction, plus two optional clipping switches; or `null`.

| Direction | Name | Effect |
| --- | --- | --- |
| Horizontal | `'start'` | Sticks to the start side. The left in left-to-right languages |
| Horizontal | `'end'` | Sticks to the end side. The right in left-to-right languages |
| Horizontal | `'centerHorizontal'` | Centered horizontally |
| Horizontal | `'fillHorizontal'` | Stretched to fill horizontally |
| Vertical | `'top'` | Sticks to the top |
| Vertical | `'bottom'` | Sticks to the bottom |
| Vertical | `'centerVertical'` | Centered vertically |
| Vertical | `'fillVertical'` | Stretched to fill vertically |
| Clipping | `'clipHorizontal'` | The part beyond the parent's left and right edges is clipped |
| Clipping | `'clipVertical'` | The part beyond the parent's top and bottom edges is clipped |

- `null` (default): not specified, use the parent's rules. In a `FrameLayout` it sticks to the top and the start side; in a `LinearLayout` it follows its own [`gravity`](../linear-layout/gravity.md).
- `[]`: doesn't align to any side, which is different from `null`.
- What you read back is a frozen copy of the array you wrote, in the same order, never reordered. Changing the original array after writing doesn't change `layout.gravity`.
- In a `FrameLayout` it works in both directions: `['end', 'bottom']` is the bottom-right corner, and `['centerHorizontal', 'centerVertical']` is the exact center.
- In a vertical `LinearLayout` only the horizontal names take effect: for example, `'end'` makes the view stick to the right, and `'bottom'` has no effect. In a horizontal `LinearLayout` only the vertical names take effect: for example, `'bottom'` makes the view stick to the bottom edge, and the horizontal names have no effect.
- Horizontally there are only `'start'` and `'end'`; `'left'` and `'right'` are not accepted, nor is `'center'`, which covers both directions. To center in both directions, write `['centerHorizontal', 'centerVertical']`.

### `constraints`

How the view is placed in a [`ConstraintLayout`](../constraint-layout.md): which of its edges aligns with whom. Write an object in which every member can be left out, and members not written take their defaults; writing `null` means no constraints.

**Edges to align**: five members, `start`, `end`, `top`, `bottom`, and `baseline`, each of which is the target of that edge:

| Written as | Meaning |
| --- | --- |
| `'parent'` | Aligns with the same edge of the parent (this `ConstraintLayout`) |
| A view | Aligns with the same edge of that view |
| `{ to, edge }` | Aligns with the `edge` edge of `to` (a view or `'parent'`). When `edge` is not written it is the same edge |
| `null` | This edge doesn't align (the default) |

What `edge` can be depends on which edge it is:

| Member | `edge` can be |
| --- | --- |
| `start`, `end` | `'start'`, `'end'` |
| `top`, `bottom` | `'top'`, `'bottom'` |
| `baseline` | `'baseline'`, `'top'`, `'bottom'` |

For example, `start: { to: avatar, edge: 'end' }` means "my start edge sticks to `avatar`'s end edge", and `top: avatar` means "my top edge aligns with `avatar`'s top edge". `baseline` aligns the baseline of text and is used between two `TextView`s. `layout.margin` is counted in when aligning: `start: 'parent'` plus `margin: { start: 16 }` puts the view 16 dp from the parent's start edge.

- When both ends of an axis are aligned (`start` and `end` are both written, or `top` and `bottom` are both written), the view is centered between the two targets; use `horizontalBias` and `verticalBias` to change which side it leans toward. When the width or height is `'matchConstraint'`, it fills the space between the two targets.
- The target view has to be in the same `ConstraintLayout` as this view. When it isn't (under another parent, still free, not yet added), that constraint has no effect and throws no error; if the target is later added to this `ConstraintLayout`, it takes effect at the next layout. What you read back is still the view you wrote.
- A target written as the parent itself is the same as writing `'parent'`. A target written as the view itself makes that constraint have no effect.
- A view with no edge aligned in one direction sticks to the parent's start edge (horizontally) or top edge (vertically) in that direction.

**Other members**:

| Member | Values | Default | Effect |
| --- | --- | --- | --- |
| `horizontalBias` | 0–1 | `0.5` | Which side it leans toward when both left and right are aligned: 0 sticks to the start target, 1 sticks to the end target |
| `verticalBias` | 0–1 | `0.5` | Which side it leans toward when both top and bottom are aligned: 0 sticks to the upper target, 1 sticks to the lower target |
| `horizontalChainStyle` | `'spread'`, `'spreadInside'`, `'packed'` | `'spread'` | How the views in a horizontal chain divide the space, see "Chains" below. Only the first view in the chain's is read |
| `verticalChainStyle` | Same as above | `'spread'` | A vertical chain, same as above |
| `horizontalWeight` | A number 0 or greater, or `null` | `null` | When the width is `'matchConstraint'`, the number of shares it takes in a horizontal chain |
| `verticalWeight` | Same as above | `null` | When the height is `'matchConstraint'`, the number of shares it takes in a vertical chain |
| `dimensionRatio` | A string, or `null` | `null` | The ratio of width to height, see "Sizing by ratio" below |
| `constrainedWidth` | Boolean | `false` | When the width is `'wrapContent'`, it still doesn't go beyond the space between the start and end targets |
| `constrainedHeight` | Boolean | `false` | When the height is `'wrapContent'`, it still doesn't go beyond the space between the top and bottom targets |
| `minWidth`, `minHeight` | A number 0 or greater, in dp | `0` | The minimum size when the width or height is `'matchConstraint'` |
| `maxWidth`, `maxHeight` | A number greater than 0, in dp; or `null` | `null` | The maximum size when the width or height is `'matchConstraint'`. `null` means no limit |
| `widthPercent`, `heightPercent` | A number 0 or greater, or `null` | `null` | When the width or height is `'matchConstraint'`, the fraction of the parent's width or height: `0.5` is half. `null` fills the space between the two targets |
| `circle` | `{ to, radius, angle }`, or `null` | `null` | Places the view's center in some direction and at some distance from the center of `to`, see "Placing around a view" below |
| `goneMargin` | `{ top, bottom, start, end, baseline }`, or `null` | All five are `null` | The margin (dp) this edge uses instead when the target view of an edge has [`visibility`](visibility.md) `'gone'`. Each item can be `null`: no change |
| `baselineMargin` | A number, in dp | `0` | The margin used for baseline alignment |
| `wrapBehaviorInParent` | `'included'`, `'horizontalOnly'`, `'verticalOnly'`, `'skipped'` | `'included'` | Whether this view counts when the parent is `'wrapContent'` and works out its own size: counted in both directions, only horizontally, only vertically, or not at all |

**Chains**: when several views align head to tail (A's `end` to B's `start`, and B's `start` to A's `end`) and the two ends align to the parent, they form a chain, and the whole chain divides the space in the parent. The chain's style is written on the first view: `'spread'` spreads the views out evenly, `'spreadInside'` also spreads them evenly but with the views at the two ends against the two ends, and `'packed'` makes the views sit together, centered as a whole. Views in the chain whose width is `'matchConstraint'` divide the space by `horizontalWeight`.

**Sizing by ratio**: `dimensionRatio` is written as `'width:height'` (`'16:9'`, `'2:1'`), or as a single ratio value (`'0.5'` means the width is half the height). When one of the width and height is `'matchConstraint'`, it is computed from the other by the ratio: with width `64`, height `'matchConstraint'`, and ratio `'2:1'`, the height is 32 dp. When both are `'matchConstraint'`, put `'W,'` or `'H,'` in front to say which one is computed: `'H,16:9'` computes the height from the width.

**Placing around a view**: in `circle`, `to` is the view (or `'parent'`) at the center, and must be written; `radius` is the distance, in dp, and 0 when not written; `angle` is the angle, in degrees, with 0 pointing straight up and increasing clockwise, and 0 when not written. `angle: 90` is directly to the right.

Reading back:

- `constraints` reads back as a frozen object with every member filled in, and members not written take their defaults. When it hasn't been changed, two reads give the same object.
- Edge targets written as `{ to, edge }` always read back with `edge`. `circle` and `goneMargin` also read back frozen, with all five items.
- Unrecognized members (a misspelled `lefft`, for example) throw no error and aren't there when read back.
- To change only one item, write the whole thing back: `view.layout.constraints = { ...view.layout.constraints, verticalBias: 0 }`.

### Invalid values

Unrecognized names only print a warning, while wrong types and out-of-range values throw. In both cases the whole assignment has no effect: if several items are written at once and one of them is wrong, none of the items is written.

**Warning, value unchanged** (the console prints a warning that starts with `[Nacre]` and ends with `ignored`):

- Width or height written with an unrecognized name: `[Nacre] width has no value "wrap"; expected one of: wrapContent / matchParent / matchConstraint, ignored`.
- `gravity` written with an unrecognized name: `[Nacre] gravity has no value "left"; expected one of: centerHorizontal / fillHorizontal / start / end / top / bottom / centerVertical / fillVertical / clipHorizontal / clipVertical, ignored`.
- `gravity` written with two names for the same direction: `[Nacre] gravity: "top" and "bottom" are both vertical; give at most one per direction, ignored`.
- An edge target written as a string other than `'parent'`: `[Nacre] constraints.start has no value "parnt"; expected one of: parent, a View, { to, edge }, ignored`.
- `edge` is not one this edge can align to: `[Nacre] constraints.start.edge has no value "top"; expected one of: start / end, ignored`.
- A chain style or `wrapBehaviorInParent` written with an unrecognized name lists all the usable names in the same way.
- `dimensionRatio` is not a ratio: `[Nacre] constraints.dimensionRatio: "wide" is not a ratio such as "2:1", "H,16:9" or "0.5", ignored`.

**`TypeError`, value unchanged**:

- The `layout` written is not an object (and not `null`): for example `layout: expected an object, got 5`. The same for `constraints`: `constraints: expected an object, got 5`.
- A number is not a finite number: `width: expected a finite number, got NaN`; one side of `margin`: `margin.top: expected a finite number, got NaN`. Writing an object for width or height is also this one.
- `gravity` is not an array (writing only `'top'`, for example): `gravity: expected an array of names, got "top"`.
- An edge target written as a number or another object: `constraints.start: expected "parent", a View or { to, edge }, got 5`; `{ to, edge }` missing `to`: `constraints.start.to: expected "parent" or a View, got undefined`.
- `circle` is not an object, or is missing `to`. `goneMargin` is not an object.

**`RangeError`, value unchanged**:

- A negative number written for width, height, `weight`, `minWidth`, and the like, which require 0 or greater: `width: -1 is negative`.
- `horizontalBias` or `verticalBias` is not within 0–1: `constraints.horizontalBias: 1.5 is out of range [0, 1]`.
- `maxWidth` or `maxHeight` is not greater than 0: `constraints.maxWidth: 0 is not greater than 0`.
- `circle.radius` is negative.

Unrecognized keys (`{ widht: 5 }`) throw no error and are treated as not written. Numbers are converted with `Number()` and booleans with `Boolean()`: `weight: '1.5'` gives 1.5, `weight: null` gives 0, and `constrainedWidth: 1` gives `true`.

## Examples

### Writing one field at a time

```js
const title = new TextView();
title.layout.width = 'matchParent';
title.layout.margin = { top: 8, start: 16 };
console.log(title.layout.width, title.layout.margin.top, title.layout.margin.end);
```

**Result**: The console prints `matchParent 8 0`. The `end` that wasn't written is 0.

### Writing the whole thing

```js
const badge = new TextView();
badge.layout = { width: 48, margin: 4 };
badge.layout = { height: 'wrapContent' };
console.log(badge.layout.width, badge.layout.margin.top);
```

**Result**: The console prints `null 0`. The second time, when the whole thing was written, `width` and `margin` weren't written, so they went back to their defaults.

### Splitting a row in proportion

```js
const row = new LinearLayout();
const left = new View();
left.layout = { width: 0, height: 48, weight: 1 };
const right = new View();
right.layout = { width: 0, height: 48, weight: 2 };
row.addView(left);
row.addView(right);
```

**Effect**: When `row` is put into an activity and fills the screen width, `left` takes one third of the width and `right` takes two thirds, both 48 dp high.

### Aligning in a `ConstraintLayout`

```js
const card = new ConstraintLayout();
const avatar = new View();
avatar.layout = {
  width: 48,
  height: 48,
  margin: { start: 16, top: 16 },
  constraints: { start: 'parent', top: 'parent' },
};
const name = new TextView();
name.text = 'Alex';
name.layout = {
  width: 'matchConstraint',
  margin: { start: 12, end: 16 },
  constraints: { start: { to: avatar, edge: 'end' }, end: 'parent', top: avatar },
};
card.addView(avatar);
card.addView(name);
```

**Effect**: After `card` is put into an activity, `avatar` is at the top-left, 16 dp from both edges; `name` is 12 dp to the right of `avatar` and stretches to 16 dp from `card`'s right edge, with its top edge aligned to `avatar`.

## Corresponding Android API

`View.setLayoutParams(ViewGroup.LayoutParams)` and `getLayoutParams()`, along with `LinearLayout.LayoutParams`, `FrameLayout.LayoutParams`, and `ConstraintLayout.LayoutParams`.

- Java creates a different `LayoutParams` for each parent type and has to create it again when the parent changes; here one object writes all the fields, the parent reads the ones it uses, and when the parent changes the runtime sets them again for the new parent.
- `WRAP_CONTENT`, `MATCH_PARENT`, and `MATCH_CONSTRAINT` are written as `'wrapContent'`, `'matchParent'`, and `'matchConstraint'`; width, height, and margin are in dp, not pixels.
- Margin has only start and end, no left and right.
- `ConstraintLayout.LayoutParams`'s `startToStart`, `startToEnd`, `topToBottom`, and so on are merged into the five members `start`, `top`, and so on, which take views directly, not ids; `matchConstraintDefaultWidth` is decided by whether `widthPercent` is written; `circleConstraint`, `circleRadius`, and `circleAngle` are merged into `circle`; `goneTopMargin` and the like are merged into `goneMargin`; `matchConstraintMinWidth` and the like lose the `matchConstraint` prefix. No value is `null`, not `UNSET`.

## See also

- [Laying out with layout containers](../../guides/layouts.md): common ways to write `LinearLayout`, `FrameLayout`, and `ConstraintLayout`
- [`frame`](frame.md): the laid-out position and size
- [`LinearLayout`](../linear-layout.md), [`FrameLayout`](../frame-layout.md), [`ConstraintLayout`](../constraint-layout.md): the parents that read `layout`
- [Enums](../enums.md): the rules for names and what happens when you write something wrong
