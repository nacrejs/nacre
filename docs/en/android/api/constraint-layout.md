---
type: reference
native: androidx.constraintlayout.widget.ConstraintLayout
---

# `ConstraintLayout`

**`ConstraintLayout`** is the AndroidX constraint-based container. Child views use [`ConstraintLayoutParams`](constraint-layout-params.md) to define edge-to-edge constraints, biases, chains, aspect ratios, and circular positioning relative to the parent or sibling views in a flat hierarchy.

When referencing sibling views in constraints, assign each referenced view a unique integer `id` from [`View.generateViewId()`](view.md#static-methods).

**Inheritance**: [`EventTarget`](event-target.md) → [`View`](view.md) → [`ViewGroup`](view-group.md) → `ConstraintLayout`

See [Arranging views with layout containers](../guides/layouts.md) for constraint layout examples.

## Constructor

```js
new ConstraintLayout(activity)
```

- `activity`: [`Activity`](activity.md). Required; omitting it or passing another value throws a `TypeError`.

## Instance properties

Also inherits all properties from [`ViewGroup`](view-group.md) and [`View`](view.md).

| Property | Description |
| --- | --- |
| `minWidth` | Minimum width (`px`) |
| `minHeight` | Minimum height (`px`) |
| `maxWidth` | Maximum width (`px`) |
| `maxHeight` | Maximum height (`px`) |
| `optimizationLevel` | Bitmask integer controlling ConstraintLayout solver optimizations |

## Instance methods

Also inherits all methods from [`ViewGroup`](view-group.md) and [`View`](view.md).

| Method | Description |
| --- | --- |
| `getViewById(id)` | Looks up a child view by integer `id`, returning the [`View`](view.md) (concrete subclass) or `null` |

## Events

Inherits all events from [`ViewGroup`](view-group.md#events) and [`View`](view.md#events).

## Examples

```js
application.addEventListener('activitycreate', (e) => {
  const activity = e.activity;
  const cl = new ConstraintLayout(activity);
  cl.minHeight = 200;

  const idA = View.generateViewId();
  const anchor = new TextView(activity);
  anchor.id = idA;
  anchor.text = 'Anchor';
  const lpA = new ConstraintLayoutParams(LayoutParams.WRAP_CONTENT, LayoutParams.WRAP_CONTENT);
  lpA.topToTop = ConstraintLayoutParams.PARENT_ID;
  lpA.startToStart = ConstraintLayoutParams.PARENT_ID;
  cl.addView(anchor, lpA);

  const follower = new TextView(activity);
  follower.text = 'Follower';
  const lpB = new ConstraintLayoutParams(0, LayoutParams.WRAP_CONTENT);
  lpB.topToBottom = idA;
  lpB.startToStart = idA;
  lpB.endToEnd = ConstraintLayoutParams.PARENT_ID;
  lpB.horizontalBias = 0.25;
  lpB.validate();
  cl.addView(follower, lpB);

  activity.setContentView(cl);
});
```

## Corresponding Android API

`androidx.constraintlayout.widget.ConstraintLayout`.

## See also

- [`ConstraintLayoutParams`](constraint-layout-params.md)
- [`View`](view.md)
- [`ViewGroup`](view-group.md)
- [Arranging views with layout containers](../guides/layouts.md)
