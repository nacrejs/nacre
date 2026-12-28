---
type: reference
native: android.view.ViewGroup
---

# `ViewGroup`

**`ViewGroup`** is the abstract base class for container views that hold child views. It provides child-tree operations (`addView`, `removeView`, `getChildAt`), clipping controls, and touch interception.

`ViewGroup` cannot be constructed directly with `new`. Instantiate concrete subclasses such as [`LinearLayout`](linear-layout.md), [`FrameLayout`](frame-layout.md), [`ConstraintLayout`](constraint-layout.md), [`ScrollView`](scroll-view.md), [`HorizontalScrollView`](horizontal-scroll-view.md), or [`RecyclerView`](recycler-view.md).

**Inheritance**: [`EventTarget`](event-target.md) → [`View`](view.md) → `ViewGroup`

See [Arranging views with layout containers](../guides/layouts.md) for layout usage.

## Constructor

Not directly constructable. Calling `new ViewGroup()` throws a `TypeError`.

## Instance properties

Inherits all properties from [`View`](view.md), such as `layoutParams`, `visibility`, and `alpha`.

| Property | Description |
| --- | --- |
| `childCount` <small>read-only</small> | Number of direct child views |
| `clipChildren` | Whether children are clipped to their bounds when drawing |
| `clipToPadding` | Whether children are clipped to the container's padding area |
| `touchIntercept` | Touch interception mode: `'none'`, `'always'`, `'vertical'`, `'horizontal'`, or `'drag'` |

## Instance methods

Inherits all methods from [`View`](view.md).

| Method | Description |
| --- | --- |
| `addView(child)` | Appends a child view |
| `addView(child, index)` | Inserts a child view at `index` |
| `addView(child, params)` | Appends a child view with the given [`LayoutParams`](layout-params.md) |
| `addView(child, index, params)` | Inserts a child view at `index` with the given [`LayoutParams`](layout-params.md) |
| `getChildAt(index)` | Returns the child [`View`](view.md) at `index` |
| `removeView(view)` | Removes the given child view |
| `removeAllViews()` | Removes all child views |

## Events

Inherits all events from [`View`](view.md#events) and adds:

| Event | Event class | When dispatched |
| --- | --- | --- |
| `touchintercept` | [`TouchInterceptEvent`](touch-intercept-event.md) | Dispatched **synchronously** before a touch reaches child views; call `event.preventDefault()` to intercept |

## Examples

```js
application.addEventListener('activitycreate', (e) => {
  const activity = e.activity;
  const root = new LinearLayout(activity);
  root.orientation = 'vertical';
  root.clipChildren = false;

  const first = new TextView(activity);
  first.text = 'First';
  const second = new TextView(activity);
  second.text = 'Second';

  root.addView(second);
  root.addView(first, 0);
  console.log(root.childCount, root.getChildAt(0) === first);

  activity.setContentView(root);
});
```

## Corresponding Android API

`android.view.ViewGroup`.

## See also

- [`View`](view.md)
- [`LinearLayout`](linear-layout.md)
- [`FrameLayout`](frame-layout.md)
- [`ConstraintLayout`](constraint-layout.md)
- [`LayoutParams`](layout-params.md)
- [`TouchInterceptEvent`](touch-intercept-event.md)
