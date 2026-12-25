---
type: reference
native: android.widget.LinearLayout
status: partial
---

# `LinearLayout`

**`LinearLayout`** is a container that lays its children out in a single row or column: one after another, in the order of [`children`](view-group/children.md). Whether it is a row or a column is set by [`orientation`](linear-layout/orientation.md); the default is a row.

Use it for the "one after another" arrangement: list items, forms, toolbars, the sections of a page from top to bottom. To stack views on top of each other, use [`FrameLayout`](frame-layout.md); to place them by alignment relationships, use [`ConstraintLayout`](constraint-layout.md).

**Inheritance**: `EventTarget` → [`View`](view.md) → [`ViewGroup`](view-group.md) → `LinearLayout`

To learn how to use it for a row, a column, and proportional splitting, see the guide [Laying out with layout containers](../guides/layouts.md).

## Constructor

[`LinearLayout()`](linear-layout/constructor.md)

Creates a free, empty `LinearLayout`, laid out as a row.

## Instance properties

It also inherits the properties of [`ViewGroup`](view-group.md) and [`View`](view.md): [`children`](view-group/children.md), [`clipChildren`](view-group/clipchildren.md), [`clipToPadding`](view-group/cliptopadding.md), and `View`'s [`layout`](view/layout.md), the four paddings, [`background`](view/background.md), and so on.

| Property | Description |
| --- | --- |
| [`orientation`](linear-layout/orientation.md) | Whether it is a row (`'horizontal'`) or a column (`'vertical'`) |
| [`gravity`](linear-layout/gravity.md) | Which side the children stick to as a whole |
| [`weightSum`](linear-layout/weightsum.md) | The total number of weight shares; `null` means the children's `weight` values added up |
| [`isBaselineAligned`](linear-layout/isbaselinealigned.md) | In a row, align several pieces of text by their baselines |
| [`isMeasureWithLargestChildEnabled`](linear-layout/ismeasurewithlargestchildenabled.md) | Children with weight are all sized by the largest one |

## Instance methods

It has no methods of its own. It inherits [`addView()`](view-group/addview.md), [`removeView()`](view-group/removeview.md), and [`removeAllViews()`](view-group/removeallviews.md) from [`ViewGroup`](view-group.md), and the methods of [`View`](view.md).

## Events

It has no events of its own. It inherits the [events](view.md#events) of `View`.

## How children are placed

`LinearLayout` reads these items from a child's [`layout`](view/layout.md):

| Field | Effect |
| --- | --- |
| `width`, `height` | How large the child is. When not written: in a row it is `'wrapContent'` × `'wrapContent'`, in a column `'matchParent'` × `'wrapContent'` |
| `margin` | How far it is from the neighboring children and from the container's edge |
| `weight` | The number of shares in which the remaining space along the layout direction is divided |
| `gravity` | Which side the child sticks to in the other direction. In a column only the horizontal names take effect, in a row only the vertical ones |

`constraints` is not read.

The steps of layout: first the children are laid out one after another at their own sizes; if there is remaining space along the layout direction, it is divided among the children whose `weight` is greater than 0, in proportion to `weight`. To split space among several children in proportion, write their size along the layout direction as `0` and write the proportions as `weight`. Measured: in a row 240 dp wide, two children with `width: 0` and `weight` of 1 and 2, plus one with `width: 48`, come out at 64, 128, and 48 dp.

When there isn't enough space along the layout direction, the children that come later are squeezed smaller or pushed outside the container.

## Examples

### A row of a settings page

```js
const row = new LinearLayout();
row.gravity = ['start', 'centerVertical'];
row.layout = { width: 'matchParent', height: 56 };
row.paddingStart = 16;
row.paddingEnd = 16;

const icon = new View();
icon.layout = { width: 24, height: 24, margin: { end: 16 } };
icon.background = new ColorDrawable('#90a4ae');

const title = new TextView();
title.text = 'Notifications';
title.layout = { width: 0, height: 'wrapContent', weight: 1 };

const value = new TextView();
value.text = 'On';
value.textColor = '#757575';

row.addView(icon);
row.addView(title);
row.addView(value);
```

**Effect**: After `row` is put into an activity, it is an entry 56 dp high: on the left a gray square of 24 × 24 dp, then "Notifications" filling the width that remains in the middle, and "On" against the right edge. All three are vertically centered in the row.

### A page from top to bottom

```js
application.addEventListener('activitycreate', (e) => {
  const activity = e.activity;
  const page = new LinearLayout();
  page.orientation = 'vertical';
  page.paddingStart = 16;
  page.paddingEnd = 16;

  const heading = new TextView();
  heading.text = 'Sign in';
  heading.textSize = 24;

  const body = new View();
  body.layout = { width: 'matchParent', height: 0, weight: 1 };

  const footer = new TextView();
  footer.text = 'By continuing you agree to the terms of service';

  page.addView(heading);
  page.addView(body);
  page.addView(footer);
  activity.contentView = page;

  activity.addEventListener('windowinsetschange', () => {
    const insets = activity.windowInsets;
    if (insets === null) return;
    page.paddingTop = insets.systemBars.top;
    page.paddingBottom = insets.systemBars.bottom;
  });
});
```

**Effect**: "Sign in" is below the status bar, "By continuing you agree to the terms of service" sits right above the navigation bar, and `body` fills the height that remains in the middle.

## Corresponding Android API

| Java | JS |
| --- | --- |
| `new LinearLayout(context)` | `new LinearLayout()` |
| `ll.setOrientation(LinearLayout.VERTICAL)` | `ll.orientation = 'vertical'` |
| `ll.setGravity(Gravity.END \| Gravity.CENTER_VERTICAL)` | `ll.gravity = ['end', 'centerVertical']` |
| `ll.setWeightSum(4f)` | `ll.weightSum = 4` |
| `new LinearLayout.LayoutParams(0, WRAP_CONTENT, 1f)` | `child.layout = { width: 0, height: 'wrapContent', weight: 1 }` |
| `params.gravity = Gravity.CENTER_VERTICAL` | `child.layout.gravity = ['centerVertical']` |

- How a child is placed is no longer the `LinearLayout.LayoutParams` class; it is written on the child's [`layout`](view/layout.md).

## See also

- [Laying out with layout containers](../guides/layouts.md)
- [`View`: `layout`](view/layout.md): a child's size, margin, weight, and alignment
- [`FrameLayout`](frame-layout.md), [`ConstraintLayout`](constraint-layout.md): the other two containers
