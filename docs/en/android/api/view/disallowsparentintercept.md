---
type: reference
native: "android.view.ViewParent#requestDisallowInterceptTouchEvent"
---

# `View`: `disallowsParentIntercept` property

The **`disallowsParentIntercept`** property says whether the parent views above can take the gesture away after it has started.

A scrollable parent view (such as a [`ScrollView`](../scroll-view.md)) that sees a finger moving in its scroll direction takes the gesture away midway and scrolls itself: the child view under the finger receives [`touchcancel`](touchcancel-event.md) and afterward doesn't receive [`touchend`](touchend-event.md). When this property is `true`, at the moment a finger is pressed on this view, it tells every parent view above that this gesture may not be taken away: the child view receives [`touchmove`](touchmove-event.md) and `touchend` as usual, and the parent view doesn't scroll.

## Value

A boolean.

- Readable: yes.
- Writable: yes. It can be written while the view is free.
- Default: `false`.
- It takes effect at the moment a finger is pressed down and governs that one gesture. Changing it during a gesture takes effect from the next press.
- The finger has to be pressed on this view for it to take effect.

### Invalid values

There are no invalid values: the value you write is converted with `Boolean()`. Writing `1` gives `true`, writing `''` or `null` gives `false`, and writing the string `'false'` gives `true`.

## Examples

```js
application.addEventListener('activitycreate', (e) => {
  const scroller = new ScrollView();
  const column = new LinearLayout();
  column.orientation = 'vertical';
  scroller.contentView = column;

  const slider = new TextView();
  slider.text = 'Drag up and down here';
  slider.paddingTop = 40;
  slider.paddingBottom = 40;
  slider.disallowsParentIntercept = true;
  slider.addEventListener('touchmove', (t) => console.log(t.pointers[0].y.toFixed(1)));
  slider.addEventListener('touchend', () => console.log('Released'));
  column.addView(slider);

  for (let i = 0; i < 30; i++) {
    const row = new TextView();
    row.text = 'Row ' + (i + 1);
    row.paddingTop = 12;
    row.paddingBottom = 12;
    column.addView(row);
  }
  e.activity.contentView = scroller;
});
```

**Effect**: Pressing on `slider` and dragging up keeps printing the finger's position in the console, prints `Released` on release, and the list doesn't scroll. Dragging up on any other row scrolls the list as usual. Without `disallowsParentIntercept`, dragging up a short distance on `slider` makes the list start scrolling, and `slider` receives `touchcancel` and no `Released`. On a Pixel 6 (Android 17), swiping up 400 pixels: without it the `ScrollView` scrolled 521 pixels; with it, it didn't scroll.

## Corresponding Android API

`ViewParent.requestDisallowInterceptTouchEvent(true)`. In Java it is the child view calling a method on its parent midway through a gesture, and the system clears it at every press; here it is a state on the child view, and the runtime calls it on its behalf at the moment of every press.

## See also

- [`touchcancel` event](touchcancel-event.md)
- [`ScrollView`](../scroll-view.md)
- [Responding to touch and gestures](../../guides/touch.md#dragging-inside-a-scrollable-container)
