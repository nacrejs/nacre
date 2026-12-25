---
type: reference
native: android.widget.FrameLayout
status: partial
---

# `FrameLayout`

**`FrameLayout`** is a container that stacks its children on top of each other: every child starts from the container's top-left corner (inside the padding) and sticks to an edge or is centered according to its own [`layout.gravity`](view/layout.md#gravity). A child added later covers one added earlier.

Use it for the root of an activity, for stacking a button or an overlay on top of content, and for placing a view at the center or in a corner.

**Inheritance**: `EventTarget` → [`View`](view.md) → [`ViewGroup`](view-group.md) → `FrameLayout`

To learn how to use it for stacking views and placing them in corners, see the guide [Laying out with layout containers](../guides/layouts.md); to use it to build dialogs and menus at the top level of an activity, see [Building dialogs and menus from views](../guides/overlays.md).

## Constructor

[`FrameLayout()`](frame-layout/constructor.md)

Creates a free, empty `FrameLayout`.

## Instance properties

It also inherits the properties of [`ViewGroup`](view-group.md) and [`View`](view.md): [`children`](view-group/children.md), [`clipChildren`](view-group/clipchildren.md), [`clipToPadding`](view-group/cliptopadding.md), and `View`'s [`layout`](view/layout.md), the four paddings, [`background`](view/background.md), and so on.

| Property | Description |
| --- | --- |
| [`measureAllChildren`](frame-layout/measureallchildren.md) | Whether children that are `'gone'` count when working out its own size |

## Instance methods

It has no methods of its own. It inherits [`addView()`](view-group/addview.md), [`removeView()`](view-group/removeview.md), and [`removeAllViews()`](view-group/removeallviews.md) from [`ViewGroup`](view-group.md), and the methods of [`View`](view.md).

## Events

It has no events of its own. It inherits the [events](view.md#events) of `View`.

## How children are placed

`FrameLayout` reads these items from a child's [`layout`](view/layout.md):

| Field | Effect |
| --- | --- |
| `width`, `height` | How large the child is. When not written it is `'matchParent'` × `'matchParent'`, filling the container |
| `margin` | How far it is from the edge it sticks to |
| `gravity` | Which side it sticks to. It works in both directions: `['end', 'bottom']` is the bottom-right corner, `['centerHorizontal', 'centerVertical']` is the exact center. When not written it sticks to the top-left (the start side and the top edge) |

`weight` and `constraints` are not read: a `weight` written on a child in a `FrameLayout` has no effect, and only takes effect after the child is moved into a `LinearLayout`.

The children don't affect each other and can overlap. When the `FrameLayout` itself is `'wrapContent'`, it is as large as the largest child (plus margin).

A child added later is drawn on top, and also receives touches first: while the view on top listens for `click`, the view underneath doesn't receive that tap. To change the order, use [`addView()`](view-group/addview.md) to move a view to the front or the back; a view with [`elevation`](view/elevation.md) is drawn above one without.

## Examples

### The root of an activity: content plus a button floating at the bottom right

```js
application.addEventListener('activitycreate', (e) => {
  const activity = e.activity;
  const root = new FrameLayout();

  const content = new LinearLayout();
  content.orientation = 'vertical';

  const add = new View();
  add.layout = { width: 56, height: 56, gravity: ['end', 'bottom'], margin: 16 };
  add.background = new ColorDrawable('#1e88e5');
  add.addEventListener('click', () => {
    console.log('New');
  });

  root.addView(content);
  root.addView(add);
  activity.contentView = root;

  activity.addEventListener('windowinsetschange', () => {
    const insets = activity.windowInsets;
    if (insets === null) return;
    root.paddingTop = insets.systemBars.top;
    root.paddingBottom = insets.systemBars.bottom;
  });
});
```

**Effect**: `content` fills the area between the status bar and the navigation bar, and the blue square is stacked on top of it, 16 dp from the right and 16 dp from the navigation bar. Tapping the square prints "New" to the console.

### Putting a hint at the center of an area

```js
const empty = new FrameLayout();
empty.layout = { width: 'matchParent', height: 200 };
const hint = new TextView();
hint.text = 'No messages yet';
hint.layout = { width: 'wrapContent', height: 'wrapContent', gravity: ['centerHorizontal', 'centerVertical'] };
empty.addView(hint);
```

**Effect**: After `empty` is put into an activity, "No messages yet" is at the exact center of this area 200 dp high.

## Corresponding Android API

| Java | JS |
| --- | --- |
| `new FrameLayout(context)` | `new FrameLayout()` |
| `new FrameLayout.LayoutParams(WRAP_CONTENT, WRAP_CONTENT, Gravity.END \| Gravity.BOTTOM)` | `child.layout = { width: 'wrapContent', height: 'wrapContent', gravity: ['end', 'bottom'] }` |
| `params.gravity = Gravity.CENTER` | `child.layout.gravity = ['centerHorizontal', 'centerVertical']` |
| `fl.setMeasureAllChildren(true)` | `fl.measureAllChildren = true` |

## See also

- [Laying out with layout containers](../guides/layouts.md)
- [Building dialogs and menus from views](../guides/overlays.md)
- [`View`: `layout`](view/layout.md): a child's size, margin, and alignment
- [`LinearLayout`](linear-layout.md), [`ConstraintLayout`](constraint-layout.md): the other two containers
