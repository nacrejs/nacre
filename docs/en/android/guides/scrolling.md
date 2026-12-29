# Building a scrollable page

This guide covers [`ScrollView`](../api/scroll-view.md) and [`HorizontalScrollView`](../api/horizontal-scroll-view.md): adding scrollable content with `addView()`, listening to synchronous [`ScrollEvent`](../api/scroll-event.md) updates, programmatic and smooth scrolling, overscroll and nested scrolling controls, and preventing parent touch interception.

Both scroll containers inherit from [`FrameLayout`](../api/frame-layout.md) and take a single child view via `addView()` (typically a [`LinearLayout`](../api/linear-layout.md)). All scroll coordinates and velocities are in **native physical pixels (`px`)**.

## Recommended practices

- **Add a single layout container child via `addView()`.** Put multiple items inside a vertical `LinearLayout` and add that `LinearLayout` to `ScrollView`.
- **Use [`RecyclerView`](../api/recycler-view.md) for long or dynamic lists.** `ScrollView` inflates all children up front, whereas `RecyclerView` recycles item views; see [Building a list](lists.md).
- **Apply system-bar insets to content padding (or set `clipToPadding = false`).** This keeps the top and bottom content clear of status and navigation bars.
- **Call `view.requestDisallowInterceptTouchEvent(true)`** inside `touchstart` when a child widget needs exclusive drag handling.

## A first example

Starting from a blank app: 50 paragraphs inside a vertical `ScrollView`, padded by system-bar insets.

```js
application.addEventListener('activitycreate', (e) => {
  const activity = e.activity;
  const toPx = (v) => Math.round(v * activity.density);

  const scroller = new ScrollView(activity);
  const column = new LinearLayout(activity);
  column.orientation = 'vertical';
  column.setPadding(toPx(16), 0, toPx(16), 0);

  for (let i = 1; i <= 50; i++) {
    const para = new TextView(activity);
    para.text = 'Paragraph ' + i + '. Sample scrollable text content.';
    para.setTextSize(0, toPx(18));
    para.setPadding(0, toPx(12), 0, 0);
    column.addView(para, new LinearLayoutParams(LayoutParams.MATCH_PARENT, LayoutParams.WRAP_CONTENT));
  }

  scroller.addView(column, new FrameLayoutParams(LayoutParams.MATCH_PARENT, LayoutParams.WRAP_CONTENT));

  scroller.addEventListener('insetschange', (ev) => {
    const bars = ev.insets.getInsets(WindowInsetsType.systemBars());
    column.setPadding(toPx(16), bars.top, toPx(16), bars.bottom + toPx(12));
  });

  activity.setContentView(scroller);
});
```

**Effect**

- Displays 50 paragraphs with top/bottom clearance for system bars while allowing scrolled text to pass underneath.

## Observing scroll position

`ScrollView` and `HorizontalScrollView` dispatch [`scroll`](../api/scroll-event.md) **synchronously** whenever the scroll position changes, carrying `scrollX`, `scrollY`, `oldScrollX`, and `oldScrollY` (`px`):

```js
scroller.addEventListener('scroll', (e) => {
  console.log('scrollY:', e.scrollY, 'delta:', e.scrollY - e.oldScrollY);
});
```

- Fires for user drags, flings, and programmatic calls such as `scrollTo()` or `smoothScrollTo()`.

## Scrolling from code

Jump immediately (no animation) with `scrollTo(x, y)`, `scrollBy(dx, dy)`, or by assigning `scrollY` / `scrollX`:

```js
scroller.scrollTo(0, 240);
scroller.scrollBy(0, 120);
scroller.scrollY = 0;
```

Animated and directional helpers:

| Method | Behavior |
| --- | --- |
| `smoothScrollTo(x, y)` | Smoothly animates to `(x, y)` (`px`) |
| `smoothScrollBy(dx, dy)` | Smoothly animates by `(dx, dy)` (`px`) |
| `fullScroll(direction)` | Scrolls to top (`33`) or bottom (`130`) |
| `fling(velocityY)` | Starts a fling with initial velocity (`px`/s) |

Setting `isSmoothScrollingEnabled = false` makes `fullScroll()` jump immediately.

## Horizontal scrolling

Use [`HorizontalScrollView`](../api/horizontal-scroll-view.md) wrapping a horizontal `LinearLayout`:

```js
const hsv = new HorizontalScrollView(activity);
const tags = new LinearLayout(activity);
tags.orientation = 'horizontal';

for (let i = 1; i <= 20; i++) {
  const tag = new TextView(activity);
  tag.text = 'Tag ' + i;
  tag.setPadding(24, 16, 24, 16);
  tags.addView(tag, new LinearLayoutParams(LayoutParams.WRAP_CONTENT, LayoutParams.WRAP_CONTENT));
}

hsv.addView(tags, new FrameLayoutParams(LayoutParams.WRAP_CONTENT, LayoutParams.WRAP_CONTENT));
hsv.smoothScrollTo(300, 0);
```

- On `HorizontalScrollView`, `fling(velocityX)` and `fullScroll(17 / 66)` operate horizontally.

## Stretching short content to fill the viewport

By default, content shorter than the viewport stays at its measured height. Set `isFillViewport = true` to stretch it to fill the viewport:

```js
column.background = new ColorDrawable(0xfff4f5fa | 0);
scroller.isFillViewport = true;
```

## Overscroll and nested scrolling

Control edge overscroll feedback and nested scrolling behavior:

```js
scroller.overScrollMode = 'never';
scroller.isNestedScrollingEnabled = true;
```

- `overScrollMode` accepts `'always'`, `'ifContentScrolls'`, or `'never'`.
- `isNestedScrollingEnabled` controls participation in nested scrolling with ancestor containers.

## Handling child drags without interception

If a child view needs exclusive drag gestures, call `requestDisallowInterceptTouchEvent(true)` inside `touchstart`:

```js
knob.addEventListener('touchstart', () => {
  knob.requestDisallowInterceptTouchEvent(true);
});
```

You can also customize container interception via `touchIntercept` (`'none'`, `'always'`, `'vertical'`, `'horizontal'`, `'drag'`) or the synchronous `touchintercept` event.

## See also

- [`ScrollView`](../api/scroll-view.md)
- [`HorizontalScrollView`](../api/horizontal-scroll-view.md)
- [`ScrollEvent`](../api/scroll-event.md)
- [`RecyclerView`](../api/recycler-view.md)
