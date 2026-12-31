---
type: reference
native: android.widget.LinearLayout
---

# `LinearLayout`

**`LinearLayout`** arranges its child views sequentially in a single row (`'horizontal'`) or a single column (`'vertical'`). Child dimensions, margins, flex weight (`weight`), and alignment (`gravity`) are configured via [`LinearLayoutParams`](linear-layout-params.md).

**Inheritance**: [`EventTarget`](event-target.md) → [`View`](view.md) → [`ViewGroup`](view-group.md) → `LinearLayout`

See [Arranging views with layout containers](../guides/layouts.md) for linear layout and weight distribution patterns.

## Constructor

```js
new LinearLayout(activity)
```

- `activity`: [`Activity`](activity.md). Required; omitting it or passing another value throws a `TypeError`.

## Instance properties

Also inherits all properties from [`ViewGroup`](view-group.md) and [`View`](view.md), such as `childCount`, `clipChildren`, and `layoutParams`.

| Property | Description |
| --- | --- |
| `orientation` | Arrangement direction: `'horizontal'` (default) or `'vertical'`; writing an invalid string warns and leaves the value unchanged |
| `gravity` | Container gravity bitmask controlling how children are aligned within this layout; see [`Gravity`](gravity.md) |

## Instance methods

Inherits all methods from [`ViewGroup`](view-group.md) and [`View`](view.md), such as `addView(child, params)`, `removeView()`, and `getChildAt()`.

## Events

Inherits all events from [`ViewGroup`](view-group.md#events) and [`View`](view.md#events).

## Examples

```js
application.addEventListener('activitycreate', (e) => {
  const activity = e.activity;
  const row = new LinearLayout(activity);
  row.orientation = 'horizontal';
  row.setPadding(32, 24, 32, 24);

  const label = new TextView(activity);
  label.text = 'Title';
  const labelLp = new LinearLayoutParams(0, LayoutParams.WRAP_CONTENT, 1);
  labelLp.gravity = Gravity.CENTER_VERTICAL;

  const badge = new View(activity);
  badge.background = new ColorDrawable(0xff1e88e5 | 0);
  const badgeLp = new LinearLayoutParams(48, 48);
  badgeLp.gravity = Gravity.CENTER_VERTICAL;

  row.addView(label, labelLp);
  row.addView(badge, badgeLp);
  activity.setContentView(row);
});
```

## Corresponding Android API

`android.widget.LinearLayout`.

## See also

- [`LinearLayoutParams`](linear-layout-params.md)
- [`Gravity`](gravity.md)
- [`ViewGroup`](view-group.md)
- [Arranging views with layout containers](../guides/layouts.md)
