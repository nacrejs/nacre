---
type: reference
native: android.widget.HorizontalScrollView
status: partial
---

# `HorizontalScrollView`

**`HorizontalScrollView`** represents an area that can scroll horizontally. It holds one content view; when the content is wider than it, the user can swipe left and right to see all of it.

A `HorizontalScrollView` holds only one content view, written to [`contentView`](horizontal-scroll-view/contentview.md); there is no `addView()`. To scroll several views horizontally, put them in a horizontal [`LinearLayout`](linear-layout.md) first and use that `LinearLayout` as the content. The content is a child of the `HorizontalScrollView`: `content.parent` is this `HorizontalScrollView`.

The scroll position is [`scrollX`](view/scrollx.md), inherited from [`View`](view.md), in [dp](units.md). `HorizontalScrollView` limits it to the range of the content: the minimum is 0 and the maximum is how much wider the content is than it. It can only scroll horizontally, and [`scrollY`](view/scrolly.md) is always 0. The user's finger and the methods on this page also change the scroll position, and the [`scroll`](view/scroll-event.md) event is dispatched when it changes.

The properties of `HorizontalScrollView` are [state](native-classes.md#the-four-kinds-of-members): they can be written while the view is free, and what you write is read back as is. `fling()`, `fullScroll()`, `pageScroll()` and `arrowScroll()` are actions, and can be called only after it has been put in an activity. It is created without the system theme's styles; the default value of each property is written on its member page.

For vertical scrolling use [`ScrollView`](scroll-view.md). For very long horizontal lists use [`RecyclerView`](recycler-view.md).

**Inheritance**: `EventTarget` → [`View`](view.md) → `HorizontalScrollView`

## Constructor

[`HorizontalScrollView()`](horizontal-scroll-view/constructor.md)

Creates a free `HorizontalScrollView` with no content.

## Instance properties

Also inherits the properties of [`View`](view.md).

Content:

| Property | Description |
| --- | --- |
| [`contentView`](horizontal-scroll-view/contentview.md) | The one view that scrolls inside |
| [`isFillViewport`](horizontal-scroll-view/isfillviewport.md) | When the content is narrower than the `HorizontalScrollView`, stretches it to the same width |
| [`clipChildren`](horizontal-scroll-view/clipchildren.md) | Whether to clip the part of the content that goes beyond the `HorizontalScrollView` |
| [`clipToPadding`](horizontal-scroll-view/cliptopadding.md) | Whether to clip the part of the content that scrolls into the padding |

Scrolling:

| Property | Description |
| --- | --- |
| [`isSmoothScrollingEnabled`](horizontal-scroll-view/issmoothscrollingenabled.md) | Whether methods such as `fullScroll()` scroll with an animation |
| [`leftEdgeEffectColor`](horizontal-scroll-view/leftedgeeffectcolor.md) | On Android 11, the color of the glow when you pull after scrolling to the far left |
| [`rightEdgeEffectColor`](horizontal-scroll-view/rightedgeeffectcolor.md) | On Android 11, the color of the glow when you pull after scrolling to the far right |

Scrolling-related properties inherited from `View`:

| Property | Description |
| --- | --- |
| [`scrollX`](view/scrollx.md) | The horizontal scroll position, in dp |
| [`overScrollMode`](view/overscrollmode.md) | Whether there is an effect when you pull after scrolling to the end |
| [`isHorizontalScrollBarEnabled`](view/ishorizontalscrollbarenabled.md) | Whether to draw the horizontal scroll bar |
| [`horizontalScrollbarThumbDrawable`](view/horizontalscrollbarthumbdrawable.md) | The thumb of the horizontal scroll bar |
| [`horizontalScrollbarTrackDrawable`](view/horizontalscrollbartrackdrawable.md) | The track of the horizontal scroll bar |
| [`isScrollbarFadingEnabled`](view/isscrollbarfadingenabled.md) | The scroll bar fades out gradually when not scrolling |
| [`scrollIndicators`](view/scrollindicators.md) | Which edges draw a scroll indicator line |
| [`isHorizontalFadingEdgeEnabled`](view/ishorizontalfadingedgeenabled.md) | The content fades out at the left and right edges |
| [`isNestedScrollingEnabled`](view/isnestedscrollingenabled.md) | Whether it takes part in nested scrolling |
| [`touchIntercept`](view-group/touchintercept.md) | Declarative rule to intercept touches from the content view |

## Instance methods

| Method | Description |
| --- | --- |
| [`smoothScrollTo()`](horizontal-scroll-view/smoothscrollto.md) | Scrolls to a position with an animation |
| [`fling()`](horizontal-scroll-view/fling.md) | Flings with an initial velocity and slowly comes to a stop |
| [`fullScroll()`](horizontal-scroll-view/fullscroll.md) | Scrolls to the far left or far right |
| [`pageScroll()`](horizontal-scroll-view/pagescroll.md) | Scrolls left or right by one page |
| [`arrowScroll()`](horizontal-scroll-view/arrowscroll.md) | Scrolls left or right by a small step |

Also inherits the methods of [`View`](view.md), such as [`canScroll()`](view/canscroll.md): whether it can still scroll left or right.

## Events

`HorizontalScrollView` has no events of its own. The one commonly used is inherited from [`View`](view.md):

| Event | When it is dispatched |
| --- | --- |
| [`scroll`](view/scroll-event.md) | The scroll position changed |
| [`touchintercept`](view-group/touchintercept-event.md) | Synchronously before touch reaches the content; call `preventDefault()` to intercept |

## Examples

### A row of tags that scrolls horizontally

```js
application.addEventListener('activitycreate', (e) => {
  const root = new LinearLayout();
  root.orientation = 'vertical';
  root.paddingTop = 120;

  const strip = new HorizontalScrollView();
  const row = new LinearLayout();
  for (let i = 1; i <= 20; i++) {
    const tag = new TextView();
    tag.text = 'Tag ' + i;
    tag.textSize = 18;
    tag.paddingStart = 12;
    tag.paddingEnd = 12;
    row.addView(tag);
  }
  strip.contentView = row;
  root.addView(strip);
  e.activity.contentView = root;
});
```

**Effect**: At the top of the screen is a row of tags, and the part beyond the right edge of the screen can be seen by swiping left and right.

## Corresponding Android API

| Java | JS |
| --- | --- |
| `new HorizontalScrollView(context)` | `new HorizontalScrollView()` |
| `hsv.addView(content)` | `hsv.contentView = content` |
| `hsv.removeAllViews()` | `hsv.contentView = null` |
| `hsv.scrollTo(x, 0)` | `hsv.scrollX = x` |
| `hsv.smoothScrollTo(x, 0)` | `hsv.smoothScrollTo(x)` |
| `hsv.fullScroll(View.FOCUS_RIGHT)` | `hsv.fullScroll('right')` |
| `hsv.setOnScrollChangeListener(...)` | `hsv.addEventListener('scroll', ...)` |

Java's `HorizontalScrollView` is a subclass of `FrameLayout`; JS's `HorizontalScrollView` inherits `View` directly and has only one `contentView`. Lengths are whole pixels in Java and dp in JS. It is created without the system theme's styles.

## See also

- [Making a scrollable activity](../guides/scrolling.md#scrolling-horizontally)
- [`ScrollView`](scroll-view.md): scrolls vertically
- [`View`](view.md): the scroll position, scroll bars and the `scroll` event
