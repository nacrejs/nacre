---
type: reference
native: androidx.constraintlayout.widget.ConstraintLayout.LayoutParams
---

# `ConstraintLayoutParams`

**`ConstraintLayoutParams`** is the layout parameters class for children of [`ConstraintLayout`](constraint-layout.md), defining edge constraints, biases, chains, aspect ratios, circular positioning, and constrained sizing relative to the parent or sibling IDs (generated via [`View.generateViewId()`](view.md#static-methods)).

**Inheritance**: [`LayoutParams`](layout-params.md) → [`MarginLayoutParams`](margin-layout-params.md) → `ConstraintLayoutParams`

## Constructor

```js
new ConstraintLayoutParams(width, height)
new ConstraintLayoutParams(source)
```

- `width`, `height`: `number` in native physical pixels (`px`), `0` (`MATCH_CONSTRAINT`), or `LayoutParams.MATCH_PARENT` / `LayoutParams.WRAP_CONTENT`.
- `source`: existing [`LayoutParams`](layout-params.md) instance.

## Static properties

| Property | Description |
| --- | --- |
| `UNSET` <small>read-only</small> | Sentinel value for an unset constraint (`-1`) |
| `PARENT_ID` <small>read-only</small> | Target ID representing the parent `ConstraintLayout` (`0`) |
| `MATCH_CONSTRAINT` <small>read-only</small> | Dimension value `0`, sizing the view to satisfy its constraints |
| `MATCH_CONSTRAINT_SPREAD` <small>read-only</small> | Default `MATCH_CONSTRAINT` behavior: fill available constraint space |
| `MATCH_CONSTRAINT_WRAP` <small>read-only</small> | Wrap content without exceeding constraint bounds |
| `MATCH_CONSTRAINT_PERCENT` <small>read-only</small> | Size as a percentage of parent dimensions |
| `CHAIN_SPREAD` <small>read-only</small> | Chain style: distribute elements evenly |
| `CHAIN_SPREAD_INSIDE` <small>read-only</small> | Chain style: anchor ends to edges and spread middle items |
| `CHAIN_PACKED` <small>read-only</small> | Chain style: pack items together |
| `HORIZONTAL` <small>read-only</small> | Horizontal orientation constant (`0`) |
| `VERTICAL` <small>read-only</small> | Vertical orientation constant (`1`) |

## Instance properties

Also inherits all properties and methods from [`MarginLayoutParams`](margin-layout-params.md) and [`LayoutParams`](layout-params.md).

Edge and circular constraints (target view ID, `ConstraintLayoutParams.PARENT_ID`, or `ConstraintLayoutParams.UNSET`):

| Property | Description |
| --- | --- |
| `leftToLeft` / `leftToRight` | Constrain left edge to target's left / right edge |
| `rightToLeft` / `rightToRight` | Constrain right edge to target's left / right edge |
| `topToTop` / `topToBottom` | Constrain top edge to target's top / bottom edge |
| `bottomToTop` / `bottomToBottom` | Constrain bottom edge to target's top / bottom edge |
| `startToStart` / `startToEnd` | Constrain start edge to target's start / end edge |
| `endToStart` / `endToEnd` | Constrain end edge to target's start / end edge |
| `baselineToBaseline` | Constrain baseline to target's baseline |
| `circleConstraint` | Target view ID at the center of circular positioning |
| `circleRadius` | Radius from the center target (`px`) |
| `circleAngle` | Angle in degrees (`0` at top, increasing clockwise) |

Bias, ratio, and chains:

| Property | Description |
| --- | --- |
| `horizontalBias` | Horizontal bias (`0`–`1`, default `0.5`) |
| `verticalBias` | Vertical bias (`0`–`1`, default `0.5`) |
| `dimensionRatio` | Aspect ratio string (e.g. `'16:9'`, `'H,16:9'`), or `null` |
| `horizontalWeight` | Horizontal chain weight |
| `verticalWeight` | Vertical chain weight |
| `horizontalChainStyle` | Horizontal chain style (`CHAIN_SPREAD`, `CHAIN_SPREAD_INSIDE`, `CHAIN_PACKED`) |
| `verticalChainStyle` | Vertical chain style |

Constrained sizing and gone margins (`px`):

| Property | Description |
| --- | --- |
| `matchConstraintDefaultWidth` / `matchConstraintDefaultHeight` | Match mode when size is `0` (`MATCH_CONSTRAINT_SPREAD` / `_WRAP` / `_PERCENT`) |
| `matchConstraintMinWidth` / `matchConstraintMaxWidth` | Minimum/maximum width in `MATCH_CONSTRAINT` mode (`px`) |
| `matchConstraintMinHeight` / `matchConstraintMaxHeight` | Minimum/maximum height in `MATCH_CONSTRAINT` mode (`px`) |
| `matchConstraintPercentWidth` / `matchConstraintPercentHeight` | Width/height fraction (`0`–`1`) in percent mode |
| `constrainedWidth` / `constrainedHeight` | Clamp `WRAP_CONTENT` within opposing constraints |
| `goneLeftMargin` / `goneTopMargin` / `goneRightMargin` / `goneBottomMargin` / `goneStartMargin` / `goneEndMargin` | Alternate margins (`px`) used when the constrained target is `'gone'` |

Guideline properties:

| Property | Description |
| --- | --- |
| `orientation` | Orientation (`HORIZONTAL` or `VERTICAL`) |
| `guideBegin` | Guideline offset from start (`px`) |
| `guideEnd` | Guideline offset from end (`px`) |
| `guidePercent` | Guideline percentage (`0`–`1`) |

## Instance methods

| Method | Description |
| --- | --- |
| `validate()` | Validates and normalizes constraint parameters |

## Examples

```js
const idA = View.generateViewId();
viewA.id = idA;

const lpA = new ConstraintLayoutParams(LayoutParams.WRAP_CONTENT, LayoutParams.WRAP_CONTENT);
lpA.topToTop = ConstraintLayoutParams.PARENT_ID;
lpA.startToStart = ConstraintLayoutParams.PARENT_ID;
cl.addView(viewA, lpA);

const lpB = new ConstraintLayoutParams(0, LayoutParams.WRAP_CONTENT);
lpB.topToBottom = idA;
lpB.startToStart = idA;
lpB.endToEnd = ConstraintLayoutParams.PARENT_ID;
lpB.horizontalBias = 0.25;
lpB.dimensionRatio = '16:9';
lpB.validate();
cl.addView(viewB, lpB);
```

## Corresponding Android API

`androidx.constraintlayout.widget.ConstraintLayout.LayoutParams`.

## See also

- [`ConstraintLayout`](constraint-layout.md)
- [`MarginLayoutParams`](margin-layout-params.md)
- [`LayoutParams`](layout-params.md)
- [`View`](view.md)
