---
type: reference
native: android.widget.ScrollView
status: partial
---

# `ScrollView`

**`ScrollView`** represents an area that can scroll vertically. It holds one content view; when the content is taller than the `ScrollView`, the user can swipe up and down to see all of it.

A `ScrollView` holds only one content view, written to [`contentView`](scroll-view/contentview.md); there is no `addView()`. To scroll several views, put them in a vertical [`LinearLayout`](linear-layout.md) first and use that `LinearLayout` as the content. The content is a child of the `ScrollView`: `content.parent` is this `ScrollView`.

The scroll position is [`scrollY`](view/scrolly.md), inherited from [`View`](view.md), in [dp](units.md). `ScrollView` limits it to the range of the content: the minimum is 0 and the maximum is how much taller the content is than the `ScrollView`. The user's finger and the methods on this page also change it, and the [`scroll`](view/scroll-event.md) event is dispatched when it changes.

The properties of `ScrollView` are [state](native-classes.md#the-four-kinds-of-members): they can be written while the view is free, and what you write is read back as is. `fling()`, `fullScroll()`, `pageScroll()` and `arrowScroll()` are actions, and can be called only after the `ScrollView` has been put in an activity. It is created without the system theme's styles; the default value of each property is written on its member page.

For horizontal scrolling use [`HorizontalScrollView`](horizontal-scroll-view.md). For very long lists use [`RecyclerView`](recycler-view.md): it creates only the rows that are visible.

**Inheritance**: `EventTarget` → [`View`](view.md) → `ScrollView`

For how to make a scrollable page with it, see the guide [Making a scrollable activity](../guides/scrolling.md).

## Constructor

[`ScrollView()`](scroll-view/constructor.md)

Creates a free `ScrollView` with no content.

## Instance properties

Also inherits the properties of [`View`](view.md).

Content:

| Property | Description |
| --- | --- |
| [`contentView`](scroll-view/contentview.md) | The one view that scrolls inside |
| [`isFillViewport`](scroll-view/isfillviewport.md) | When the content is shorter than the `ScrollView`, stretches it to the same height |
| [`clipChildren`](scroll-view/clipchildren.md) | Whether to clip the part of the content that goes beyond the `ScrollView` |
| [`clipToPadding`](scroll-view/cliptopadding.md) | Whether to clip the part of the content that scrolls into the padding |

Scrolling:

| Property | Description |
| --- | --- |
| [`isSmoothScrollingEnabled`](scroll-view/issmoothscrollingenabled.md) | Whether methods such as `fullScroll()` scroll with an animation |
| [`topEdgeEffectColor`](scroll-view/topedgeeffectcolor.md) | On Android 11, the color of the glow when you pull after scrolling to the top |
| [`bottomEdgeEffectColor`](scroll-view/bottomedgeeffectcolor.md) | On Android 11, the color of the glow when you pull after scrolling to the bottom |

Scrolling-related properties inherited from `View`:

| Property | Description |
| --- | --- |
| [`scrollY`](view/scrolly.md) | The vertical scroll position, in dp |
| [`overScrollMode`](view/overscrollmode.md) | Whether there is an effect when you pull after scrolling to the end |
| [`isVerticalScrollBarEnabled`](view/isverticalscrollbarenabled.md) | Whether to draw the vertical scroll bar |
| [`verticalScrollbarThumbDrawable`](view/verticalscrollbarthumbdrawable.md) | The thumb of the vertical scroll bar |
| [`verticalScrollbarTrackDrawable`](view/verticalscrollbartrackdrawable.md) | The track of the vertical scroll bar |
| [`isScrollbarFadingEnabled`](view/isscrollbarfadingenabled.md) | The scroll bar fades out gradually when not scrolling |
| [`scrollIndicators`](view/scrollindicators.md) | Which edges draw a scroll indicator line |
| [`isVerticalFadingEdgeEnabled`](view/isverticalfadingedgeenabled.md) | The content fades out at the top and bottom edges |
| [`isNestedScrollingEnabled`](view/isnestedscrollingenabled.md) | Whether it takes part in nested scrolling |
| [`touchIntercept`](view-group/touchintercept.md) | Declarative rule to intercept touches from the content view |

## Instance methods

| Method | Description |
| --- | --- |
| [`smoothScrollTo()`](scroll-view/smoothscrollto.md) | Scrolls to a position with an animation |
| [`fling()`](scroll-view/fling.md) | Flings with an initial velocity and slowly comes to a stop |
| [`fullScroll()`](scroll-view/fullscroll.md) | Scrolls to the very top or bottom |
| [`pageScroll()`](scroll-view/pagescroll.md) | Scrolls up or down by one page |
| [`arrowScroll()`](scroll-view/arrowscroll.md) | Scrolls up or down by a small step |
| [`scrollToDescendant()`](scroll-view/scrolltodescendant.md) | Scrolls so that a view inside the content becomes visible |

Also inherits the methods of [`View`](view.md), such as [`canScroll()`](view/canscroll.md): whether it can still scroll up or down.

## Events

`ScrollView` has no events of its own. The one commonly used is inherited from [`View`](view.md):

| Event | When it is dispatched |
| --- | --- |
| [`scroll`](view/scroll-event.md) | The scroll position changed |
| [`touchintercept`](view-group/touchintercept-event.md) | Synchronously before touch reaches the content; call `preventDefault()` to intercept |

## Touches inside the content

When a view inside the content is listening for touch events ([`touchstart`](view/touchstart-event.md) and so on), and the user presses down on it and then drags up or down, the `ScrollView` takes over the drag midway to scroll: that view receives [`touchcancel`](view/touchcancel-event.md) and no longer receives `touchend`. To have that view handle the drag itself (a draggable slider, for example), set its [`disallowsParentIntercept`](view/disallowsparentintercept.md) to `true`: on every press it tells the outer views not to take over the gesture, the `ScrollView` doesn't scroll, and that view receives `touchend` as usual. See the guide [Responding to touches and gestures](../guides/touch.md).

## Examples

### A page of scrollable text

```js
application.addEventListener('activitycreate', (e) => {
  const scroller = new ScrollView();
  const column = new LinearLayout();
  column.orientation = 'vertical';
  column.paddingStart = 16;
  column.paddingEnd = 16;
  for (let i = 1; i <= 40; i++) {
    const para = new TextView();
    para.text = 'Paragraph ' + i + '. This is text used to make the page taller.';
    para.textSize = 18;
    para.paddingTop = 12;
    column.addView(para);
  }
  scroller.contentView = column;
  e.activity.contentView = scroller;
});
```

**Effect**: The page shows 40 paragraphs of text, and the part beyond the screen can be seen by swiping up and down.

### Back to the top

```js
const scroller = new ScrollView();
const toTop = new TextView();
toTop.text = 'Back to top';
toTop.addEventListener('click', () => {
  scroller.smoothScrollTo(0);
});
```

**Effect**: After `scroller` and `toTop` are both put in an activity, tapping "Back to top" scrolls `scroller` back to the very top with an animation.

## Corresponding Android API

| Java | JS |
| --- | --- |
| `new ScrollView(context)` | `new ScrollView()` |
| `sv.addView(content)` | `sv.contentView = content` |
| `sv.removeAllViews()` | `sv.contentView = null` |
| `sv.scrollTo(0, y)` | `sv.scrollY = y` |
| `sv.smoothScrollTo(0, y)` | `sv.smoothScrollTo(y)` |
| `sv.fullScroll(View.FOCUS_DOWN)` | `sv.fullScroll('down')` |
| `sv.setFillViewport(true)` | `sv.isFillViewport = true` |
| `sv.setOnScrollChangeListener(...)` | `sv.addEventListener('scroll', ...)` |

Java's `ScrollView` is a subclass of `FrameLayout`; JS's `ScrollView` inherits `View` directly and has only one `contentView`. Lengths are whole pixels in Java and dp in JS. It is created without the system theme's styles.

## See also

- [Making a scrollable activity](../guides/scrolling.md)
- [`HorizontalScrollView`](horizontal-scroll-view.md): scrolls horizontally
- [`RecyclerView`](recycler-view.md): very long lists
- [`View`](view.md): the scroll position, scroll bars and the `scroll` event
