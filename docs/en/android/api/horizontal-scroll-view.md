---
type: reference
native: android.widget.HorizontalScrollView
---

# `HorizontalScrollView`

**`HorizontalScrollView`** is a horizontally scrolling container for a single child view hierarchy. It extends [`FrameLayout`](frame-layout.md); attach the scrollable content (typically a horizontal [`LinearLayout`](linear-layout.md)) with `addView()`, and use smooth scrolling, fling, and synchronous [`scroll`](scroll-event.md) events.

**Inheritance**: [`EventTarget`](event-target.md) → [`View`](view.md) → [`ViewGroup`](view-group.md) → [`FrameLayout`](frame-layout.md) → `HorizontalScrollView`

See [Building a scrollable page](../guides/scrolling.md) for horizontal scrolling examples.

## Constructor

```js
new HorizontalScrollView(activity)
```

- `activity`: [`Activity`](activity.md). Required; omitting it or passing another value throws a `TypeError`.

## Instance properties

Also inherits all properties from [`FrameLayout`](frame-layout.md), [`ViewGroup`](view-group.md), and [`View`](view.md), such as `scrollX`, `overScrollMode`, and `touchIntercept`.

| Property | Description |
| --- | --- |
| `isFillViewport` | Whether the child view is stretched to fill the viewport width when narrower, default `false` |
| `maxScrollAmount` <small>read-only</small> | Maximum scroll step distance in `px` |
| `isSmoothScrollingEnabled` | Whether directional scroll helpers such as `fullScroll()` animate smoothly, default `true` |

## Instance methods

Also inherits all methods from [`FrameLayout`](frame-layout.md), [`ViewGroup`](view-group.md), and [`View`](view.md), such as `addView(child, params)`, `scrollTo(x, y)`, and `scrollBy(dx, dy)`.

| Method | Description |
| --- | --- |
| `smoothScrollTo(x, y)` | Smoothly scrolls to `(x, y)` in `px` |
| `smoothScrollBy(dx, dy)` | Smoothly scrolls by `(dx, dy)` in `px` relative to the current offset |
| `fullScroll(direction)` | Scrolls to the left or right end using an Android focus direction integer (`17` for left, `66` for right); returns whether scrolling occurred |
| `fling(velocityX)` | Starts a horizontal fling with initial velocity `velocityX` (`px`/s) |

## Events

Inherits all events from [`FrameLayout`](frame-layout.md#events) and [`View`](view.md#events), including:

| Event | Event class | When dispatched |
| --- | --- | --- |
| `scroll` | [`ScrollEvent`](scroll-event.md) | Dispatched **synchronously** when the scroll position changes, carrying `scrollX`, `scrollY`, `oldScrollX`, `oldScrollY` (`px`) |

## Examples

```js
application.addEventListener('activitycreate', (e) => {
  const activity = e.activity;
  const hsv = new HorizontalScrollView(activity);

  const row = new LinearLayout(activity);
  row.orientation = 'horizontal';
  for (let i = 1; i <= 20; i++) {
    const chip = new TextView(activity);
    chip.text = 'Tag ' + i;
    chip.setPadding(24, 16, 24, 16);
    row.addView(chip, new LinearLayoutParams(LayoutParams.WRAP_CONTENT, LayoutParams.WRAP_CONTENT));
  }

  hsv.addView(row, new FrameLayoutParams(LayoutParams.WRAP_CONTENT, LayoutParams.WRAP_CONTENT));
  activity.setContentView(hsv);
});
```

## Corresponding Android API

`android.widget.HorizontalScrollView`.

## See also

- [`ScrollView`](scroll-view.md)
- [`FrameLayout`](frame-layout.md)
- [`ScrollEvent`](scroll-event.md)
- [Building a scrollable page](../guides/scrolling.md)
