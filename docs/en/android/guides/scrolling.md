# Making a scrollable activity

This page covers how to use [`ScrollView`](../api/scroll-view.md) to make an activity whose content is taller than the screen and scrolls up and down: putting in content, making room for the system bars, knowing where it has scrolled to and whether it reached the bottom, scrolling from code, scrolling horizontally, and scroll bars, fading edges, and the effect at the ends.

`ScrollView` holds only one content view. When the content is taller than the `ScrollView`, the user can swipe up and down to see all of it; the scroll position is [`scrollY`](../api/view/scrolly.md), in [dp](../api/units.md).

## Recommended practices

- **Put the views you want to scroll in a vertical `LinearLayout`, then write it to `contentView`.** `ScrollView` has no `addView()`, only a single [`contentView`](../api/scroll-view/contentview.md).
- **For a very long list with an unknown number of rows, use [`RecyclerView`](../api/recycler-view.md).** `ScrollView` builds all the content at once; `RecyclerView` builds only the rows that can be seen. See [Making a list](lists.md).
- **Add the system bar insets to the content's padding.** `ScrollView` fills the whole window; the first and last rows of the content aren't covered by the status bar or the navigation bar, and the content passes under the system bars while scrolling.
- **To tell whether it has reached an end, use [`canScroll()`](../api/view/canscroll.md).** Don't compare `scrollY` with the content's height yourself.
- **The scroll position can be written before the view is put in an activity.** The `scrollY` you write takes effect after layout.

## A first example

Starting from an empty app: a page of 50 paragraphs of text, starting below the status bar, with the last paragraph stopping above the navigation bar, and the content in between passing under the status bar while scrolling.

```js
application.addEventListener('activitycreate', (e) => {
  const activity = e.activity;

  const scroller = new ScrollView();
  const column = new LinearLayout();
  column.orientation = 'vertical';
  column.paddingStart = 16;
  column.paddingEnd = 16;
  for (let i = 1; i <= 50; i++) {
    const para = new TextView();
    para.text = 'Paragraph ' + i + '. This is a piece of text that makes the page taller.';
    para.textSize = 18;
    para.paddingTop = 12;
    column.addView(para);
  }
  scroller.contentView = column;
  activity.contentView = scroller;

  // Add the insets to the content's padding: the first paragraph is below the status bar, the last above the navigation bar
  activity.addEventListener('windowinsetschange', () => {
    const insets = activity.windowInsets;
    if (insets === null) return;
    column.paddingTop = insets.systemBars.top;
    column.paddingBottom = insets.systemBars.bottom + 12;
  });
});
```

**Effect**

- The activity shows 50 paragraphs of text, and paragraph 1 is below the status bar.
- Swiping up and down shows all of it; when scrolling up, the text passes under the status bar.
- When scrolled all the way down, paragraph 50 stops above the navigation bar.

Insets (window insets) are the widths along the window's four edges that the status bar, the navigation bar and other system elements occupy; see [Avoiding the system bars and the notch](window-insets.md).

To try one of the sections below on its own, write these lines first, then follow them with that section's code:

```js
const scroller = new ScrollView();
const column = new LinearLayout();
column.orientation = 'vertical';
scroller.contentView = column;
for (let i = 1; i <= 50; i++) {
  const row = new TextView();
  row.text = 'Row ' + i;
  row.textSize = 20;
  column.addView(row);
}
```

`scroller` has to be put in an activity to scroll, for example by writing `e.activity.contentView = scroller` in `activitycreate`.

## Knowing where it has scrolled to

When the scroll position changes, `ScrollView` dispatches a [`scroll`](../api/view/scroll-event.md) event. The event carries no position; read `scrollY` in the listener:

```js
scroller.addEventListener('scroll', () => {
  console.log('Scrolled to', scroller.scrollY, 'dp');
});
```

**Effect**: While the user swipes up and down, the console keeps printing the current scroll position.

- It is dispatched no matter who changed the position: the user's finger, code writing `scrollY`, or a scroll with an animation. A scroll with an animation dispatches many times along the way.
- It is dispatched a little later, not on the spot in the line that writes `scrollY`.
- It isn't dispatched when the position hasn't changed.

## Knowing it reached the bottom

When [`canScroll('down')`](../api/view/canscroll.md) is `false`, it has scrolled all the way to the bottom. Check in the `scroll` listener:

```js
let loading = false;
scroller.addEventListener('scroll', () => {
  if (loading || scroller.canScroll('down') !== false) return;
  loading = true;
  const more = new TextView();
  more.text = 'More content';
  more.textSize = 20;
  column.addView(more);
  loading = false;
});
```

**Effect**: When the user scrolls to the very bottom, a "More content" line appears at the end of the content, and they can keep scrolling down.

The directions of `canScroll()` are `'up'`, `'down'`, `'left'`, and `'right'`. When scrolled to the very top, `canScroll('up')` is `false`. While `scroller` is free, `canScroll()` is `null`.

## Scrolling to a position from code

Write `scrollY` to scroll there on the spot, with no animation:

```js
scroller.scrollY = 0;
```

**Effect**: `scroller` goes back to the very top right away.

For an animation, use [`smoothScrollTo()`](../api/scroll-view/smoothscrollto.md):

```js
scroller.smoothScrollTo(600);
```

**Effect**: `scroller` scrolls to the 600 dp position with an animation. After it gets there, reading `scrollY` gives exactly 600.

A position outside the content's range is limited: a negative number gives 0, and a very large number stops at the very bottom.

There are also a few methods that scroll by direction, which you can only call when `scroller` is in an activity:

| Method | What it does |
| --- | --- |
| [`fullScroll('up')`](../api/scroll-view/fullscroll.md), `fullScroll('down')` | Scrolls to the very top, the very bottom |
| [`pageScroll('up')`](../api/scroll-view/pagescroll.md), `pageScroll('down')` | Scrolls up, down by one page |
| [`arrowScroll('up')`](../api/scroll-view/arrowscroll.md), `arrowScroll('down')` | Scrolls up, down by a small step |
| [`fling(velocityY)`](../api/scroll-view/fling.md) | Throws it with an initial velocity (dp/second) and lets it slow to a stop |

The first three animate by default; set [`isSmoothScrollingEnabled`](../api/scroll-view/issmoothscrollingenabled.md) to `false` and they arrive on the spot.

```js
const toTop = new TextView();
toTop.text = 'Back to top';
toTop.addEventListener('click', () => {
  scroller.fullScroll('up');
});
```

**Effect**: After both `scroller` and `toTop` are put in an activity, tapping "Back to top" scrolls `scroller` to the very top with an animation.

## Scrolling a view onto the screen

[`scrollToDescendant()`](../api/scroll-view/scrolltodescendant.md) scrolls until a view in the content is revealed:

```js
const target = column.children[39];
if (target !== undefined) scroller.scrollToDescendant(target);
```

**Effect**: `scroller` scrolls to the position where row 40 is revealed.

It can also be called before `scroller` is put in an activity: it is recorded first, and the scroll happens after it is put in an activity and laid out. If `scrollY` is written before then, the `scrollY` you wrote wins.

## Taking it off and putting it back

When you take a `ScrollView` off the activity (for example, to switch to another screen of content), the scroll position at that moment stays in `scrollY`. When you put it back in an activity, it scrolls back to this position after layout:

```js
application.addEventListener('activitycreate', (e) => {
  const activity = e.activity;
  activity.contentView = scroller;

  const other = new TextView();
  other.text = 'Another screen';
  // After the user has scrolled for a while, switch to another screen
  setTimeout(() => {
    activity.contentView = other;
    console.log('Position when taken off:', scroller.scrollY);
    // Switch back: return to the position it was at
    setTimeout(() => { activity.contentView = scroller; }, 2000);
  }, 5000);
});
```

**Effect**: After 5 seconds it switches to "Another screen" and the console prints the scroll position when it was taken off; 2 seconds later it switches back, and `scroller` stops at the position it was at.

## Scrolling horizontally

To scroll horizontally, use [`HorizontalScrollView`](../api/horizontal-scroll-view.md), and put the content in a horizontal `LinearLayout` (a `LinearLayout` is horizontal by default). The scroll position is [`scrollX`](../api/view/scrollx.md):

```js
const strip = new HorizontalScrollView();
const tags = new LinearLayout();
for (let i = 1; i <= 20; i++) {
  const tag = new TextView();
  tag.text = 'Tag ' + i;
  tag.textSize = 18;
  tag.paddingStart = 12;
  tag.paddingEnd = 12;
  tags.addView(tag);
}
strip.contentView = tags;
column.addView(strip, { index: 0 });
```

**Effect**: There is a row of tags at the very top of `scroller`, and swiping left and right shows all of them; swiping up and down still scrolls the whole page as usual.

`HorizontalScrollView`'s methods are the same as `ScrollView`'s, with the directions changed to `'left'` and `'right'`: `smoothScrollTo(x)`, `fullScroll('right')`, `fling(velocityX)`.

## Filling the screen when the content is short

When the content is shorter than the `ScrollView`, by default the content is only as tall as it is, and the space below is left empty. To make the content's background fill to the bottom, set [`isFillViewport`](../api/scroll-view/isfillviewport.md) to `true`:

```js
column.background = new ColorDrawable('#f4f5fa');
scroller.isFillViewport = true;
```

**Effect**: When the content is only a few rows, `column` is also stretched to the same height as `scroller`, and the background color fills to the bottom; when the content is taller than `scroller`, it scrolls as usual.

## Letting the content scroll under the system bars

The first example adds the insets to the content's padding, so the content naturally passes under the system bars when it scrolls. You can also add the insets to the `ScrollView`'s own padding; then you have to set [`clipToPadding`](../api/scroll-view/cliptopadding.md) to `false`, or the content is cut off when it scrolls into the padding:

```js
scroller.clipToPadding = false;
scroller.paddingTop = 48;
scroller.paddingBottom = 24;
```

**Effect**: The content starts 48 dp from the top; when scrolling up, the content is drawn all the way to the top edge of `scroller` and isn't cut off at 48 dp.

Read the actual numbers from the activity's `windowInsets`, as in the first example.

## Showing a scroll bar

`ScrollView` doesn't draw a scroll bar by default. To show one, turn on [`isVerticalScrollBarEnabled`](../api/view/isverticalscrollbarenabled.md), then give the thumb a [`Drawable`](../api/drawable.md): a view has no thumb by default, so turning it on alone shows nothing.

```js
scroller.isVerticalScrollBarEnabled = true;
const thumb = new GradientDrawable();
thumb.color = '#33333380';
thumb.cornerRadius = 2;
scroller.verticalScrollbarThumbDrawable = thumb;
scroller.scrollBarSize = 4;
// Fades away when not scrolling
scroller.isScrollbarFadingEnabled = true;
```

**Effect**: While scrolling, a semi-transparent rounded thumb 4 dp wide appears on the right; 300 milliseconds after scrolling stops it starts to fade, and after 250 milliseconds it disappears.

You can also set the track ([`verticalScrollbarTrackDrawable`](../api/view/verticalscrollbartrackdrawable.md)), whether it is on the left or the right ([`verticalScrollbarPosition`](../api/view/verticalscrollbarposition.md)), and whether it is drawn inside or outside the padding ([`scrollBarStyle`](../api/view/scrollbarstyle.md)).

## Fading the content at the edges

[`isVerticalFadingEdgeEnabled`](../api/view/isverticalfadingedgeenabled.md) makes the content fade gradually at the top and bottom edges, hinting that there is more content that way; the length of the fade is [`fadingEdgeLength`](../api/view/fadingedgelength.md):

```js
scroller.isVerticalFadingEdgeEnabled = true;
scroller.fadingEdgeLength = 32;
```

**Effect**: When it can still scroll down, the content fades gradually within 32 dp at the bottom edge; after it has scrolled past the top, the top edge does the same.

Another kind of hint is [`scrollIndicators`](../api/view/scrollindicators.md): a thin line drawn on the edge toward which it can still scroll.

## Removing the effect at the ends

After scrolling to the top or bottom, pulling further has an end effect by default: from Android 12 the content is stretched and springs back on release; on Android 11 a glow lights up along the edge. To remove the effect, set [`overScrollMode`](../api/view/overscrollmode.md) to `'never'`:

```js
scroller.overScrollMode = 'never';
```

**Effect**: After scrolling to the end, pulling further doesn't move the content.

The color of that glow on Android 11 is set with [`topEdgeEffectColor`](../api/scroll-view/topedgeeffectcolor.md) and [`bottomEdgeEffectColor`](../api/scroll-view/bottomedgeeffectcolor.md).

## A view in the content handling the drag itself

When a view in the content listens to touch events ([`touchstart`](../api/view/touchstart-event.md) and so on) and the user drags up or down on it, `ScrollView` takes over the drag partway to scroll: that view receives [`touchcancel`](../api/view/touchcancel-event.md) and doesn't receive `touchend`.

To make that view handle the drag itself (for example, a draggable slider), set its [`disallowsParentIntercept`](../api/view/disallowsparentintercept.md) to `true`:

```js
const knob = new TextView();
knob.text = 'Drag here';
knob.paddingTop = 40;
knob.paddingBottom = 40;
knob.disallowsParentIntercept = true;
knob.addEventListener('touchmove', (e) => {
  const finger = e.pointers[0];
  if (finger !== undefined) console.log('Dragged to', finger.y);
});
column.addView(knob, { index: 0 });
```

**Effect**: While dragging on `knob`, `ScrollView` doesn't scroll, `knob` keeps receiving `touchmove`, and it receives `touchend` on release.

## See also

- [`ScrollView`](../api/scroll-view.md), [`HorizontalScrollView`](../api/horizontal-scroll-view.md): all the properties and methods
- [`View`](../api/view.md): `scrollX`, `scrollY`, scroll bars, the `scroll` event
- [Avoiding the system bars and the notch](window-insets.md): window insets
- [Making a list](lists.md): use `RecyclerView` for a very long list
- [Responding to touch and gestures](touch.md): touch events and gestures
