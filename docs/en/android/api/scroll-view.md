---
type: reference
native: android.widget.ScrollView
---

# `ScrollView`

**`ScrollView`** is a vertically scrolling container for a single child view hierarchy. It extends [`FrameLayout`](frame-layout.md); attach the scrollable content (typically a vertical [`LinearLayout`](linear-layout.md)) with `addView()`, and use smooth scrolling, fling, and synchronous [`scroll`](scroll-event.md) events.

For long lists with view recycling, use [`RecyclerView`](recycler-view.md).

**Inheritance**: [`EventTarget`](event-target.md) → [`View`](view.md) → [`ViewGroup`](view-group.md) → [`FrameLayout`](frame-layout.md) → `ScrollView`

See [Building a scrollable page](../guides/scrolling.md) for scrolling patterns.

## Constructor

```js
new ScrollView(activity)
```

- `activity`: [`Activity`](activity.md). Required; omitting it or passing another value throws a `TypeError`.

## Instance properties

Also inherits all properties from [`FrameLayout`](frame-layout.md), [`ViewGroup`](view-group.md), and [`View`](view.md), such as `scrollY`, `overScrollMode`, and `touchIntercept`.

| Property | Description |
| --- | --- |
| `isFillViewport` | Whether the child view is stretched to fill the viewport height when smaller, default `false` |
| `maxScrollAmount` <small>read-only</small> | Maximum scroll step distance in `px` |
| `isSmoothScrollingEnabled` | Whether directional scroll helpers such as `fullScroll()` animate smoothly, default `true` |

## Instance methods

Also inherits all methods from [`FrameLayout`](frame-layout.md), [`ViewGroup`](view-group.md), and [`View`](view.md), such as `addView(child, params)`, `scrollTo(x, y)`, and `scrollBy(dx, dy)`.

| Method | Description |
| --- | --- |
| `smoothScrollTo(x, y)` | Smoothly scrolls to `(x, y)` in `px` |
| `smoothScrollBy(dx, dy)` | Smoothly scrolls by `(dx, dy)` in `px` relative to the current offset |
| `fullScroll(direction)` | Scrolls to the top or bottom using an Android focus direction integer (`33` for up, `130` for down); returns whether scrolling occurred |
| `fling(velocityY)` | Starts a vertical fling with initial velocity `velocityY` (`px`/s) |

## Events

Inherits all events from [`FrameLayout`](frame-layout.md#events) and [`View`](view.md#events), including:

| Event | Event class | When dispatched |
| --- | --- | --- |
| `scroll` | [`ScrollEvent`](scroll-event.md) | Dispatched **synchronously** when the scroll position changes, carrying `scrollX`, `scrollY`, `oldScrollX`, `oldScrollY` (`px`) |

## Examples

```js
application.addEventListener('activitycreate', (e) => {
  const activity = e.activity;
  const sv = new ScrollView(activity);
  sv.isFillViewport = false;

  const column = new LinearLayout(activity);
  column.orientation = 'vertical';
  for (let i = 1; i <= 30; i++) {
    const tv = new TextView(activity);
    tv.text = 'Item ' + i;
    tv.setPadding(32, 24, 32, 24);
    column.addView(tv, new LinearLayoutParams(LayoutParams.MATCH_PARENT, LayoutParams.WRAP_CONTENT));
  }

  sv.addView(column, new FrameLayoutParams(LayoutParams.MATCH_PARENT, LayoutParams.WRAP_CONTENT));
  sv.addEventListener('scroll', (ev) => {
    console.log('scrollY:', ev.scrollY);
  });

  activity.setContentView(sv);
});
```

## Corresponding Android API

`android.widget.ScrollView`.

## See also

- [`HorizontalScrollView`](horizontal-scroll-view.md)
- [`FrameLayout`](frame-layout.md)
- [`ScrollEvent`](scroll-event.md)
- [Building a scrollable page](../guides/scrolling.md)
