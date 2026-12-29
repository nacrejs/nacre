---
type: reference
native: android.widget.FrameLayout
---

# `FrameLayout`

**`FrameLayout`** stacks its child views on top of one another, drawing later children above earlier ones. Each child can position itself within the container using `gravity` and margins on [`FrameLayoutParams`](frame-layout-params.md).

**Inheritance**: [`EventTarget`](event-target.md) → [`View`](view.md) → [`ViewGroup`](view-group.md) → `FrameLayout`

See [Arranging views with layout containers](../guides/layouts.md) for overlay and corner positioning patterns.

## Constructor

```js
new FrameLayout(activity)
```

- `activity`: [`Activity`](activity.md). Required; omitting it or passing another value throws a `TypeError`.

## Instance properties

Also inherits all properties from [`ViewGroup`](view-group.md) and [`View`](view.md), such as `childCount`, `touchIntercept`, and `layoutParams`.

| Property | Description |
| --- | --- |
| `measureAllChildren` | Whether children with `visibility === 'gone'` are included when measuring the container, default `false` |

## Instance methods

Inherits all methods from [`ViewGroup`](view-group.md) and [`View`](view.md), such as `addView(child, params)`, `removeView()`, and `getChildAt()`.

## Events

Inherits all events from [`ViewGroup`](view-group.md#events) and [`View`](view.md#events), including `touchintercept`.

## Examples

```js
application.addEventListener('activitycreate', (e) => {
  const activity = e.activity;
  const root = new FrameLayout(activity);

  const backdrop = new View(activity);
  backdrop.background = new ColorDrawable(0xfff5f5f5 | 0);
  root.addView(backdrop, new FrameLayoutParams(LayoutParams.MATCH_PARENT, LayoutParams.MATCH_PARENT));

  const badge = new TextView(activity);
  badge.text = 'Corner';
  const badgeLp = new FrameLayoutParams(
    LayoutParams.WRAP_CONTENT,
    LayoutParams.WRAP_CONTENT,
    Gravity.BOTTOM | Gravity.END,
  );
  badgeLp.setMargins(24, 24, 24, 24);
  root.addView(badge, badgeLp);

  activity.setContentView(root);
});
```

## Corresponding Android API

`android.widget.FrameLayout`.

## See also

- [`FrameLayoutParams`](frame-layout-params.md)
- [`Gravity`](gravity.md)
- [`ScrollView`](scroll-view.md)
- [`HorizontalScrollView`](horizontal-scroll-view.md)
- [Arranging views with layout containers](../guides/layouts.md)
